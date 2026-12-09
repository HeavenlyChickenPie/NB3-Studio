const $ = id => document.getElementById(id);
let lang = localStorage.getItem("nb3.lang") === "en" ? "en" : "zh";
const words = {
 choose:["选择文件","Choose file"],noFile:["未选择文件","No file chosen"],saveSvg:["下载修改后的 SVG","Download edited SVG"],
 spread:["展开或合拢图层","Spread or stack layers"],foreground:["隐藏或显示前景","Toggle foregrounds"],
 compare:["对比原图与结果","Compare source and output"],textNode:["文字","Text"],
 studio:["图像工作台","Image studio"],gallery:["示例展厅","Gallery"],offline:["浏览离线示例","Explore demos"],
 taskTitle:["图像任务","Image task"],task:["操作","Operation"],prompt:["提示词","Prompt"],size:["输出尺寸","Output size"],
 source:["原图","Source image"],mask:["黑白蒙版","Black and white mask"],marked:["红框标记图","Marked reference"],
 sample:["留空使用示例","Leave empty to use the sample"],pair:["使用自己的原图时，请同时上传对应参考图。","For a custom source, add its matching reference."],
 white:["白色区域可编辑，黑色区域保留。","White areas are editable. Black areas are protected."],
 connection:["Google 官方 API · Nano Banana 3","Google API · Nano Banana 3"],
 keyLabel:["Google API 密钥","Google API key"],
 run:["生成结果","Run task"],running:["正在请求模型…","Waiting for the model…"],
 keyFile:["与项目 .env 自动同步","Syncs with the project .env file"],
 keySaved:["密钥已与 .env 同步","Key synced with .env"],
 keySaving:["正在保存到 .env…","Saving to .env…"],
 keyConflict:[".env 已在别处修改，已载入最新密钥。","The .env file changed elsewhere. The latest key is loaded."],
 keySyncError:["密钥同步失败，请检查 .env 的读写权限及本地服务。","Key sync failed. Check the .env file permissions and local server."],
 results:["本次输出","Run outputs"],
 done:["已保存","Saved"],sec:["秒","s"],sampleLabel:["内置示例","Bundled sample"],upload:["上传的原图","Uploaded source"],
 resultLabel:["本次生成","Generated output"],download:["下载","Download"],input:["输入","Input"],saved:["保存位置","Saved to"],
 officialOnly:["当前版本仅支持 Google 官方接口，请刷新页面后重试。","This version uses the official Google API. Refresh the page and try again."],
 key:["请输入 Google API 密钥。","Enter your Google API key."],
 unsupported:["无效的图像操作。","Unknown image operation."],
 settings:["请检查提示词和输出尺寸。","Check the prompt and output size."],
 image:["无法读取图片。请使用 PNG、JPEG 或 WebP。","Use a readable PNG, JPEG or WebP image."],
 extra:["请同时上传与原图配套的蒙版或标记图。","Upload the matching mask or marked reference."],
 maskSize:["蒙版和原图的像素尺寸必须一致。","The mask and source must have the same pixel dimensions."],
 length:["图片数据超出单次上传限制。","The upload exceeds the request size limit."],
 empty:["接口已响应，但没有返回最终图片。","The API responded without a final image."],
 output:["无法解析返回的图片。","The returned image could not be decoded."],
 network:["连接失败或超时，请检查网络后重试。","Connection failed or timed out. Check your connection and try again."],
 upstream:["Google 接口返回错误","Google API returned an error"],
 storage:["写入失败，请检查结果目录权限和剩余空间。","Could not save the output. Check free space and permissions."],
 layerCount:["接口返回的图片数量与请求的四层不符。","The API returned a different number of images than the four layers requested."],
 missingSvg:["接口只返回了位图，未收到可编辑 SVG。","The API returned raster output only. No editable SVG was received."],
 fileRead:["本地文件读取失败。","Could not read the local file."],server:["本地服务未返回有效结果。","The local server did not return a valid response."]
};
const tasks = {
 layers:{label:["海报拆层","Layer decomposition"],prompt:["把海报拆成四张与原画布同尺寸、原位置对齐的图层。第一张补全干净背景，其余三张分别只保留鸟居、猫和石灯笼、标题文字，背景透明。","Split the poster into four registered full-canvas layers. Inpaint a clean background, then isolate the gate, cat with lantern, and title on separate transparent layers. Preserve the original positions and scale."],preview:"kyoto_poster.png",source:true},
 svg:{label:["可编辑 SVG","Editable SVG"],prompt:["设计一张瑞士风格的开发者大会海报，主标题为「开发者大会」，采用电蓝、珊瑚红和米白配色，保留可编辑的文字与图层。","Design a Swiss-style developer conference poster titled DEV SUMMIT. Use electric blue, coral and cream. Keep the type and groups editable."],preview:"poster_preview.png"},
 cutout:{label:["红框抠图","Marked-object cutout"],prompt:["从第一张原图中提取第二张红框标记的物件。保留原位置、比例和透明背景，去掉红框和其他物件。","Extract from the clean first image only the object marked in red in the second. Preserve its position and scale on transparency. Exclude the red box and neighboring objects."],preview:"shelf_marked.png",source:true,extra:"marked"},
 mask:{label:["蒙版局部编辑","Masked edit"],prompt:["把白色蒙版内的蓝杯子换成有刻叶纹的陶土杯，匹配桌面的光照。保留黑色区域的细节。","Replace the blue mug in the white mask with a terracotta mug with a carved leaf motif. Match the lighting and retain detail in black areas."],preview:"desk.png",source:true,extra:"mask"},
 transparent:{label:["透明素材","Transparent asset"],prompt:["一枚黄铜蒸汽朋克指南针图标，轮廓清晰，透明背景，无外发光和投影。","A brass steampunk compass icon with a crisp silhouette on transparency, with no outer glow or drop shadow."],preview:"compass.png"},
 edit:{label:["图像编辑","Image edit"],prompt:["把黄铜改为带铜绿的风化金属，保持指南针的形状和透明轮廓。","Change brass to weathered verdigris copper while preserving the compass silhouette and transparency."],preview:"compass.png",source:true},
 upscale:{label:["原图放大","Native upscale"],prompt:["",""],preview:"desk.png",source:true},
 generate:{label:["文本生图","Text to image"],prompt:["画一张京都旅行海报，夕阳、鸟居和石灯笼，使用复古丝网印刷的质感。","Create a vintage screen-printed Kyoto travel poster with a torii gate, a stone lantern and a warm sunset."],preview:"kyoto_poster.png"}
};
const tr = pair => pair[lang === "zh" ? 0 : 1];
const t = name => tr(words[name]);
const draft = {};
let stateTask = "layers", previewUrl = "", result = null, status = null, busy = false;
function options(id, list, active){
 const el = $(id);
 el.replaceChildren(...list.map(([value,text]) => new Option(text,value)));
 el.value = list.some(([key]) => key === active) ? active : list[0][0];
}
function currentPrompt(){
 const value=$("prompt").value;
 if (tasks[stateTask].prompt.includes(value)) delete draft[stateTask];
 else draft[stateTask]=value;
}
function render(){
 document.documentElement.lang=lang==="zh"?"zh-CN":"en";
 document.title="NB3-Studio · "+t("studio");
 document.querySelectorAll("[data-t]").forEach(el=>el.textContent=t(el.dataset.t));
 $("language").textContent=lang==="zh"?"English":"中文";
 options("task",Object.keys(tasks).map(k=>[k,tr(tasks[k].label)]),stateTask);
 stateTask=$("task").value;
 const entry=tasks[stateTask];
 $("promptField").hidden=stateTask==="upscale";
 $("prompt").value=draft[stateTask]??tr(entry.prompt);
 $("sourceField").hidden=!entry.source;
 $("extraField").hidden=!entry.extra;
 $("sourceHint").textContent=t("sample");
 $("extraLabel").textContent=entry.extra?t(entry.extra):"";
 $("extraHint").textContent=entry.extra==="mask"?t("white")+" "+t("pair"):t("pair");
 const sizes=stateTask==="upscale"?["4K","2K","8K"]:["2K","1K","4K","8K"];
 options("size",sizes.map(v=>[v,v]),$("size").value);
 $("run").textContent=t(busy?"running":"run");
 showResult(); showPreview(); showStatus(); fileLabels();
}
function clearInputs(){
 $("source").value=""; $("extra").value="";
 if(previewUrl) URL.revokeObjectURL(previewUrl);
 previewUrl=""; result=null; status=null;
}
function fileLabels(){
 for(const id of ["source","extra"])$(id+"Name").textContent=$(id).files[0]?.name||t("noFile");
}
let viewerRun = "", editedSvgUrl = "";
function syncInteractive(){
 const group=result?.folder||"";
 if(viewerRun===group){
  document.querySelectorAll("#textFields label span").forEach((el,i)=>el.textContent=t("textNode")+" "+(i+1));
  return;
 }
 viewerRun=group;
 if(editedSvgUrl) URL.revokeObjectURL(editedSvgUrl);
 editedSvgUrl="";
 $("interactive").hidden=true;
 for(const id of ["vectorControls","layerControls","compareControls"])$(id).hidden=true;
 $("textFields").replaceChildren();
 $("frame").querySelector(".liveStack, .liveCompare")?.remove();
 $("preview").hidden=false;
 if(!result)return;
 const display=id=>{$("interactive").hidden=false;$(id).hidden=false;};
 if(stateTask==="svg"){
  const f=result.files.find(f=>f.name.endsWith(".svg"));
  if(!f)return;
  fetch(f.url).then(r=>r.text()).then(text=>{
   if(viewerRun!==group)return;
   const doc=new DOMParser().parseFromString(text,"image/svg+xml");
   const fields=[];
   for(const node of doc.getElementsByTagNameNS("*","text")){
    const spans=[...node.getElementsByTagNameNS("*","tspan")].filter(el=>el.children.length===0);
    for(const leaf of spans.length?spans:[node]){
     if(!leaf.textContent.trim())continue;
     const label=document.createElement("label"),name=document.createElement("span"),input=document.createElement("input");
     input.value=leaf.textContent;name.textContent=t("textNode")+" "+(fields.length+1);label.append(name,input);fields.push(label);
     input.oninput=()=>{
      leaf.textContent=input.value;
      if(editedSvgUrl)URL.revokeObjectURL(editedSvgUrl);
      editedSvgUrl=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)],{type:"image/svg+xml"}));
      $("preview").src=editedSvgUrl;$("saveSvg").href=editedSvgUrl;
     };
    }
   }
   if(fields.length){$("textFields").append(...fields);$("saveSvg").href=f.url;display("vectorControls");}
  }).catch(()=>{});
 }
 if(stateTask==="layers" && result.files.length>1){
  const stack=document.createElement("div");stack.className="liveStack";
  const dims=result.files[0].size;
  if(dims)stack.style.aspectRatio=dims[0]+"/"+dims[1];
  for(const [i,f] of result.files.entries()){
   const pic=new Image();pic.src=f.url;pic.alt=f.name;pic.style.setProperty("--i",i);stack.append(pic);
  }
  $("frame").append(stack);$("preview").hidden=true;display("layerControls");
  for(const [id,cls,reverse] of [["spread","spread",false],["foreground","hideFg",true]]){
   $(id).setAttribute("aria-pressed",String(reverse));
   $(id).onclick=()=>{const on=stack.classList.toggle(cls);$(id).setAttribute("aria-pressed",String(reverse?!on:on));};
  }
 }
 if(stateTask==="upscale" || stateTask==="mask"){
  const wrap=document.createElement("div");wrap.className="liveCompare";
  const dims=result.files[0].size;
  if(dims)wrap.style.aspectRatio=dims[0]+"/"+dims[1];
  const after=new Image(),before=new Image(),line=document.createElement("i");
  after.src=result.files[0].url;before.src=previewUrl||"/output/"+tasks[stateTask].preview;
  before.className="before";wrap.append(after,before,line);$("frame").append(wrap);$("preview").hidden=true;
  $("splitAt").value=50;$("splitAt").oninput=()=>wrap.style.setProperty("--pos",$("splitAt").value+"%");
  display("compareControls");
 }
}


function showPreview(){
 syncInteractive();
 const latest=result?.files[0];
 const img=$("preview"), sample=tasks[stateTask];
 const url=latest?.url||previewUrl||"/output/"+sample.preview;
 $("previewLabel").textContent=t(latest?"resultLabel":previewUrl?"upload":"sampleLabel");
 $("previewTitle").textContent=tr(sample.label);
 img.alt=tr(sample.label);
 if(!editedSvgUrl && img.getAttribute("src")!==url){$("dimensions").textContent=""; img.src=url;}
}
$("preview").onload=()=>{const img=$("preview");$("dimensions").textContent=img.naturalWidth+" × "+img.naturalHeight;};
function showStatus(){
 const el=$("status");el.className=status?.bad?"bad":"good";
 if(!status){el.textContent="";return;}
 el.textContent=t(status.code)+(status.detail?" · "+status.detail:"");
 if(result && status.code==="done"){
  el.textContent+=" · "+result.seconds+" "+t("sec");
  if(result.warning) el.textContent+="\n"+t(result.warning);
 }
}
function showResult(){
 $("results").hidden=!result;
 $("files").replaceChildren();
 if(!result)return;
 for(const f of result.files){
  const a=document.createElement("a"),pic=new Image(),label=document.createElement("span");
  a.href=f.url;a.download=f.name;pic.src=f.url;pic.alt=f.name;
  label.textContent=t("download")+" "+f.name+(f.size?" · "+f.size.join(" × "):"");
  a.append(pic,label);$("files").append(a);
 }
 $("folder").textContent=t("saved")+" · "+result.folder;
}
function fileData(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result.split(",")[1]);
  reader.onerror=()=>reject(new Error("fileRead"));reader.readAsDataURL(file);
 });
}
const keyField=$("key");
keyField.addEventListener("invalid",event=>{
 event.preventDefault();status={code:"key",bad:true};showStatus();keyField.focus();
});
let lastSavedKey=null, keyDirty=false, keyRequest=null;

function keyMessage(code){
 const hint=$("keySync");
 if(hint.dataset.t===code && hint.textContent===t(code))return;
 hint.dataset.t=code;
 hint.textContent=t(code);
}

// Serialize polling and edits so an older response cannot erase newer typing.
async function exchangeKey(){
 do{
  const writing=keyDirty;
  const typed=keyField.value;
  const body=writing?{previous:lastSavedKey,key:typed}:{};
  const response=await fetch("/api/key",{
   method:"POST",headers:{"Content-Type":"application/json","X-Studio":"1"},
   body:JSON.stringify(body),cache:"no-store",keepalive:writing
  });
  const reply=await response.json();
  if(!response.ok){
   keyMessage(reply.error==="key"?"key":"keySyncError");
   return false;
  }
  lastSavedKey=reply.key;
  keyField.readOnly=false;
  if(writing && keyField.value===typed)keyDirty=false;
  if(!keyDirty){
   if(keyField.value!==reply.key)keyField.value=reply.key;
   keyMessage(reply.conflict?"keyConflict":reply.key?"keySaved":"keyFile");
   return !reply.conflict;
  }
 }while(keyDirty);
}
function syncKey(){
 if(!keyRequest){
  keyRequest=exchangeKey().catch(()=>{keyMessage("keySyncError");return false;})
   .finally(()=>{keyRequest=null;});
 }
 return keyRequest;
}
keyField.addEventListener("input",()=>{
 keyDirty=true;
 keyMessage("keySaving");
 syncKey();
});
window.addEventListener("focus",syncKey);
document.addEventListener("visibilitychange",()=>{if(!document.hidden || keyDirty)syncKey();});
setInterval(()=>{if(!document.hidden)syncKey();},2000);
$("language").onclick=()=>{currentPrompt();lang=lang==="zh"?"en":"zh";localStorage.setItem("nb3.lang",lang);render();};
$("task").onchange=()=>{currentPrompt();clearInputs();stateTask=$("task").value;$("size").value="";render();};
$("extra").onchange=fileLabels;
$("source").onchange=()=>{
 if(previewUrl)URL.revokeObjectURL(previewUrl);
 previewUrl=$("source").files[0]?URL.createObjectURL($("source").files[0]):"";
 result=null;status=null;fileLabels();showResult();showPreview();showStatus();
};
$("form").onsubmit=async e=>{
 e.preventDefault(); if(busy)return;
 const data={};for(const id of ["task","size","prompt"])data[id]=$(id).value;
 const source=$("source").files[0],extra=$("extra").files[0],entry=tasks[data.task];
 if(entry.extra && source && !extra){status={code:"extra",bad:true};showStatus();return;}
 busy=true;result=null;status={code:"running"};showResult();showPreview();showStatus();
 $("controls").disabled=true;$("run").textContent=t("running");
 try{
  if(!await syncKey()){status=null;return;}
  if(!keyField.value){status={code:"key",bad:true};return;}
  if(entry.source && source)data.source=await fileData(source);
  if(entry.extra && extra)data.extra=await fileData(extra);
  const res=await fetch("/api/run",{method:"POST",headers:{"Content-Type":"application/json","X-Studio":"1"},body:JSON.stringify(data)});
  const reply=await res.json();
  if(!res.ok){const code=reply.error;status={code:words[code]?code:"server",bad:true,detail:reply.detail};}
  else{result=reply;status={code:"done"};}
 }catch(err){status={code:err.message==="fileRead"?"fileRead":"server",bad:true};}
 finally{busy=false;$("controls").disabled=false;$("run").textContent=t("run");showResult();showPreview();showStatus();}
};
localStorage.removeItem("nb3.protocol");
localStorage.removeItem("nb3.gemini");
localStorage.removeItem("nb3.openai");
render();
syncKey();
