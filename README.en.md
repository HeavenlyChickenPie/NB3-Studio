# NB3-Studio

[中文](README.md) | **English**

A local image studio for Nano Banana 3 that uses the official Google API.

## Getting started

On Windows, double-click `Start.cmd`. Python 3.10+ is required. The launcher installs missing dependencies. Open **Gallery** for the five bundled interactive demos or switch the interface language in the upper right.

## Using the studio

In **Image studio**, choose an operation and edit the prompt. Upload a PNG, JPEG or WebP image, or leave the input empty to use the sample. Cutouts require a clean image and its marked reference. Masked edits require a same-size mask with white editable areas. Native upscale takes only the image. Update the layer descriptions when replacing the Kyoto poster.

## Google API key

Enter your Google API key under **Google API · Nano Banana 3**. All eight tasks use Nano Banana 3 through the official Google Gemini Interactions API. Each run sends the prompt and selected images to Google and may incur charges. The key is stored as plain text in the project’s `.env` file under `GEMINI_API_KEY`. Editing or clearing the masked field updates the file automatically. The open page also checks the file about every two seconds.

## Outputs

Outputs are saved to a unique folder under `results/`. Click an output to download it. Edit returned SVG text and download the revision, spread returned layers, or use the slider to compare masked edits and upscales with their source. To make a follow-up edit, use a saved result as the next source image.

## How it works

1. The local Python server sends the prompt, base64-encoded reference images and task settings to Google’s `/v1beta/interactions` endpoint.
2. The server saves final image outputs and returns local URLs, measured raster dimensions and elapsed time.
3. The gallery edits SVG text nodes, offsets registered image layers in CSS, and compares existing files with sliders and synchronized zoom.

[Original project](https://github.com/navinreddy20/nb3-demo) · [Gemini image guide](https://ai.google.dev/gemini-api/docs/image-generation)
