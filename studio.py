"""NB3 image studio. Local UI for the Google Gemini Interactions API."""
import argparse
import base64
import io
import json
import mimetypes
import os
import re
import tempfile
import time
import uuid
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from urllib.parse import urlsplit
from xml.etree import ElementTree

import requests
from PIL import Image, UnidentifiedImageError

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
RESULTS = ROOT / "results"
TASKS = {"generate", "edit", "transparent", "cutout", "mask", "layers", "svg", "upscale"}
API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MODEL = "gemini-nano-banana-3"
SOURCES = {"edit": "compass.png", "cutout": "shelf_clean.png", "mask": "desk.png",
           "layers": "kyoto_poster.png", "upscale": "desk.png"}
EXTRAS = {"cutout": "shelf_marked.png", "mask": "desk_mask.png"}
MAX_BODY = 160 * 1024 * 1024
ENV_FILE = ROOT / ".env"
ENV_LOCK = Lock()
KEY_LINE = re.compile(r"^([ \t]*(?:export[ \t]+)?GEMINI_API_KEY[ \t]*=[ \t]*)([^\r\n]*)", re.M)


def read_env():
    try:
        return ENV_FILE.read_bytes().decode("utf-8")
    except FileNotFoundError:
        return ""


def parse_env_key(text):
    matches = list(KEY_LINE.finditer(text.removeprefix("\ufeff")))
    if not matches:
        return ""
    value = matches[-1][2].strip()
    if value.startswith(("'", '"')):
        return value[1:].partition(value[0])[0]
    return re.split(r"(?:^|\s+)#", value, maxsplit=1)[0].strip()


def sync_env(values):
    """Read the current value, or apply an edit based on the last value the page saw."""
    with ENV_LOCK:
        original = read_env()
        current = parse_env_key(original)
        if not values:
            return {"key": current}
        if set(values) != {"previous", "key"}:
            raise Problem("settings")
        key = values["key"].strip()
        if key and not re.fullmatch(r"[A-Za-z0-9._~+/=-]+", key):
            raise Problem("key")
        if key == current:
            return {"key": current}
        if current != values["previous"]:
            return {"key": current, "conflict": True}
        bom = "\ufeff" if original.startswith("\ufeff") else ""
        text = original.removeprefix("\ufeff")
        if KEY_LINE.search(text):
            def replace(match):
                comment = re.search(r"(?:^|[ \t]+)#.*$", match[2])
                suffix = " " + comment[0].lstrip() if comment else ""
                return match[1] + key + suffix
            text = KEY_LINE.sub(replace, text)
        else:
            newline = "\r\n" if "\r\n" in text else "\n"
            if text and not text.endswith("\n"):
                text += newline
            text += "GEMINI_API_KEY=" + key + newline
        temp = tempfile.NamedTemporaryFile(dir=ENV_FILE.parent, prefix=".env.", suffix=".tmp", delete=False)
        pending = Path(temp.name)
        try:
            with temp:
                temp.write((bom + text).encode("utf-8"))
            # Keep unrelated edits made by a text editor while preparing the write.
            latest = read_env()
            if latest != original:
                return {"key": parse_env_key(latest), "conflict": True}
            os.replace(pending, ENV_FILE)
        finally:
            pending.unlink(missing_ok=True)
        return {"key": key}


class Problem(Exception):
    def __init__(self, code, detail=""):
        self.code, self.detail = code, detail


def photo(data):
    try:
        with Image.open(io.BytesIO(data)) as img:
            if img.format not in {"PNG", "JPEG", "WEBP"}:
                raise Problem("image")
            img.verify()
            return Image.MIME[img.format], img.size
    except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError):
        raise Problem("image") from None


def input_image(payload, field, fallback):
    value = payload.get(field)
    if value:
        try:
            data = base64.b64decode(value, validate=True)
        except ValueError:
            raise Problem("image") from None
    elif fallback:
        data = (WEB / "output" / fallback).read_bytes()
    else:
        raise Problem("extra")
    mime, size = photo(data)
    return mime, data, size


def normalized_mask(source, mask):
    if source[2] != mask[2]:
        raise Problem("maskSize")
    with Image.open(io.BytesIO(mask[1])) as img:
        binary = img.convert("L").point(lambda v: 255 if v >= 128 else 0)
    stream = io.BytesIO()
    binary.save(stream, "PNG")
    return "image/png", stream.getvalue(), binary.size


def image_block(pic, role=None):
    item = {"type": "image", "mime_type": pic[0], "data": base64.b64encode(pic[1]).decode()}
    if role:
        item["annotations"] = [{"type": "image_metadata", "reference_type": role}]
    return item


def interaction_body(task, prompt, pictures, size):
    blocks = [image_block(p, role) for p, role in pictures]
    if task != "upscale":
        blocks.append({"type": "text", "text": prompt})
    body = {"model": MODEL, "input": blocks,
            "response_modalities": ["image"] if task == "upscale" else ["text", "image"]}
    fmt = {"type": "image", "image_size": size}
    if task == "svg":
        fmt["aspect_ratio"] = "3:4"
    else:
        fmt["mime_type"] = "image/png"
    if task in {"cutout", "transparent"}:
        fmt["background"] = "transparent"
    if task in {"svg", "upscale"}:
        body["generation_config"] = {"image_config": {"task": "svg_layering" if task == "svg" else "upscale"}}
    if task in {"cutout", "layers"}:
        body["generation_config"] = {"thinking_level": "high"}
    body["response_format"] = fmt
    return body


def output_items(reply):
    items = [item for step in reply.get("steps", []) if step.get("type") == "model_output"
             for item in step.get("content", [])]
    for item in items or reply.get("outputs", []):
        if item.get("type") == "image" and item.get("data"):
            yield item.get("mime_type", ""), base64.b64decode(item["data"], validate=True)


def save_run(reply, task):
    RESULTS.mkdir(exist_ok=True)
    run = time.strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:10]
    files = []
    with tempfile.TemporaryDirectory(dir=RESULTS) as staging:
        folder = Path(staging) / "files"
        folder.mkdir()
        for index, (mime, data) in enumerate(output_items(reply)):
            if mime == "image/svg+xml":
                try:
                    root = ElementTree.fromstring(data)
                except ElementTree.ParseError:
                    raise Problem("output") from None
                if root.tag.rsplit("}", 1)[-1] != "svg":
                    raise Problem("output")
                ext, size = "svg", None
            else:
                mime, size = photo(data)
                ext = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}[mime]
            name = f"{task}-{index+1}.{ext}"
            (folder / name).write_bytes(data)
            files.append({"url": f"/results/{run}/{name}", "name": name, "size": size})
        if not files:
            raise Problem("empty")
        folder.rename(RESULTS / run)
    warning = ""
    if task == "layers" and len(files) != 4:
        warning = "layerCount"
    if task == "svg" and not any(f["name"].endswith(".svg") for f in files):
        warning = "missingSvg"
    return {"files": files, "folder": str(RESULTS / run), "warning": warning}


def run_job(cfg):
    if cfg.keys() - {"protocol", "task", "prompt", "size", "source", "extra", "key"}:
        raise Problem("officialOnly")
    if cfg.get("protocol", "gemini") != "gemini":
        raise Problem("officialOnly")
    task = cfg.get("task")
    if task not in TASKS:
        raise Problem("unsupported")
    key = (cfg["key"] if "key" in cfg else parse_env_key(read_env())).strip()
    if not key or not key.isascii() or any(c.isspace() for c in key):
        raise Problem("key")
    headers = {"x-goog-api-key": key, "Api-Revision": "2026-05-20"}
    prompt = cfg.get("prompt", "").strip()
    if not prompt and task != "upscale":
        raise Problem("settings")
    size = cfg.get("size", "")
    if size not in {"1K", "2K", "4K", "8K"} or (task == "upscale" and size == "1K"):
        raise Problem("settings")
    pictures = []
    if task in SOURCES:
        source = input_image(cfg, "source", SOURCES[task])
        pictures.append((source, "base_image" if task == "mask" else None))
        if task in EXTRAS:
            extra = input_image(cfg, "extra", None if cfg.get("source") else EXTRAS[task])
            if task == "mask":
                extra = normalized_mask(source, extra)
            pictures.append((extra, "mask" if task == "mask" else None))
    body = interaction_body(task, prompt, pictures, size)
    start = time.monotonic()
    with requests.post(API_URL, headers=headers, json=body, timeout=(20, 360), allow_redirects=False) as resp:
        if not 200 <= resp.status_code < 300:
            detail = str(resp.status_code)
            try:
                message = resp.json()["error"]["message"]
                if isinstance(message, str):
                    detail += " · " + message.replace(key, "***")[:350]
            except (KeyError, TypeError, ValueError):
                pass
            raise Problem("upstream", detail)
        try:
            reply = resp.json()
            result = save_run(reply, task)
        except (ValueError, KeyError, TypeError, AttributeError):
            raise Problem("output") from None
    result["seconds"] = round(time.monotonic() - start, 1)
    return result


class Handler(BaseHTTPRequestHandler):
    def log_request(self, code="-", size="-"):
        if getattr(self, "path", None) != "/api/key":
            super().log_request(code, size)

    def send_json(self, status, obj):
        data = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def local_host(self):
        return self.headers.get("Host") in {f"127.0.0.1:{self.server.server_port}", f"localhost:{self.server.server_port}"}

    def do_POST(self):
        if not self.local_host() or self.path not in {"/api/run", "/api/key"}:
            return self.send_error(403)
        origin = self.headers.get("Origin")
        if origin and origin != "http://" + self.headers["Host"]:
            return self.send_error(403)
        if self.headers.get("X-Studio") != "1" or self.headers.get_content_type() != "application/json":
            return self.send_error(415)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            limit = 8192 if self.path == "/api/key" else MAX_BODY
            if not 0 < length <= limit:
                raise Problem("length")
            values = json.loads(self.rfile.read(length))
            if not isinstance(values, dict) or any(not isinstance(v, str) for v in values.values()):
                raise Problem("settings")
            result = sync_env(values) if self.path == "/api/key" else run_job(values)
        except Problem as err:
            return self.send_json(400, {"error": err.code, "detail": err.detail})
        except requests.RequestException:
            return self.send_json(502, {"error": "network"})
        except (ValueError, UnicodeError):
            return self.send_json(400, {"error": "settings"})
        except OSError:
            return self.send_json(500, {"error": "storage"})
        self.send_json(200, result)

    def do_GET(self):
        if not self.local_host():
            return self.send_error(403)
        path = urlsplit(self.path).path
        if path == "/api/status":
            return self.send_json(200, {"app": "nb3-bilingual-google-4"})
        if path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        if path in {"/", "/index.html", "/studio.js", "/style.css", "/showcase.html", "/gallery.js"}:
            file = WEB / (path.strip("/") or "index.html")
        elif re.fullmatch(r"/(output|parallax)/[\w-]+\.(png|svg|jpg)", path):
            file = WEB / path.lstrip("/")
        elif re.fullmatch(r"/results/[\d]{8}-[\d]{6}-[0-9a-f]{10}/[a-z]+-\d+\.(png|jpg|svg|webp)", path):
            file = ROOT / path.lstrip("/")
        else:
            return self.send_error(404)
        if not file.is_file():
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(str(file))[0] or "application/octet-stream")
        self.send_header("X-Content-Type-Options", "nosniff")
        if file.suffix == ".svg":
            self.send_header("Content-Security-Policy", "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'")
        self.send_header("Content-Length", str(file.stat().st_size))
        self.end_headers()
        try:
            with file.open("rb") as stream:
                while chunk := stream.read(256 * 1024):
                    self.wfile.write(chunk)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass


class StudioServer(ThreadingHTTPServer):
    # On Windows the default permits two studio processes to serve the same port.
    allow_reuse_address = False


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="启动本地图像工作台 / Start the local NB3-Studio server.")
    parser.add_argument("--port", type=int, default=8765,
                        help="本地端口，默认 8765 / Local port (default 8765)")
    parser.add_argument("--open", action="store_true",
                        help="在浏览器打开工作台 / Open the studio in your browser")
    args = parser.parse_args()
    try:
        server = StudioServer(("127.0.0.1", args.port), Handler)
    except OSError:
        try:
            endpoint_url = f"http://127.0.0.1:{args.port}"
            existing = requests.get(endpoint_url + "/api/status", timeout=2).json()
        except (requests.RequestException, ValueError):
            existing = {}
        if existing.get("app") == "nb3-bilingual-google-4":
            if args.open:
                webbrowser.open(endpoint_url)
            raise SystemExit(0)
        server = StudioServer(("127.0.0.1", 0), Handler)
    url = f"http://127.0.0.1:{server.server_port}"
    print(url, flush=True)
    if args.open:
        webbrowser.open(url)
    with server:
        server.serve_forever()

