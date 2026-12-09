const translations = {
 "NB3 Image Gallery":"NB3 图像展厅","Image studio":"图像工作台","Sample gallery":"示例展厅",
 "Editable SVG":"可编辑 SVG","3D Layers":"视差分层","Cutouts & transparency":"抠图与透明素材","Masked edit":"蒙版编辑","4K upscale":"4K 放大",
 "Edit text inside":"编辑文件中的文字","Loading SVG text elements…":"正在读取 SVG 文字…",
 "Explode 3D Layers":"展开或合拢图层","Hide Foregrounds (Show Clean BG)":"隐藏或显示前景",
 "Switch Background (Dark / Light / Gradient)":"切换底色（深色、浅色、渐变）","Red-Box Object Cutout":"红框选取物件","Input (red box)":"输入图与红框","Extracted object":"透明抠图",
 "True Transparent + Follow-Up Edit":"透明素材与连续编辑","Turn 1: Brass":"第一轮：黄铜","Turn 2: Copper (same shape)":"第二轮：铜绿，保留轮廓",
 "Show Mask Box Overlay":"显示或隐藏蒙版","Before (Blue Mug)":"查看原图","After (Terracotta Mug)":"查看编辑结果",
 "Original":"原图","Edited":"编辑后","Edit Inside White, Lock Everything Black":"白色区域可编辑，黑色区域保留",
 "Mask input":"输入蒙版","White = edit, Black = locked":"白色可改，黑色保留","Change map":"像素差异图","Brighter pixels changed more":"越亮的像素变化越大",
 "Source sample: 91.55% of unmasked pixels differed by at most 2 channel levels.":"原仓库示例：蒙版外 91.55% 的像素，各通道差值均不超过 2。",
 "1024×1024 → 4096×4096 (16× pixels)":"1024×1024 → 4096×4096（像素数增加至 16 倍）","Image-only input":"仅输入图片",
 "Original 1K":"原始 1K","Upscaled 4K":"放大至 4K","Hover either image: both zoom 4× into the exact same spot":"将鼠标移到任一图片，两侧同步放大同一位置四倍。",
 "Layer 0":"背景层","Layer 1":"图层一","Layer 2":"图层二","Layer 3":"图层三","After edit":"编辑后","Before edit":"原图",
 "Bottle marked on a shelf":"货架上用红框标记的瓶子","Isolated bottle on transparency":"透明背景上的瓶子抠图",
 "Brass compass":"黄铜指南针","Compass with a verdigris finish":"带铜绿色锈迹的指南针",
 "Mask overlay":"蒙版叠加","Binary mask":"黑白蒙版","Pixel diff":"像素差异","Original 1K desk":"原始 1K 桌面","Upscaled 4K desk":"放大的 4K 桌面"
};
const bindings=[];
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
let node;
while(node=walker.nextNode()){
 const key=node.textContent.trim();
 if(Object.hasOwn(translations,key))bindings.push([node,node.textContent,key]);
}
const imgLabels=[...document.querySelectorAll("img[alt]")].map(img=>[img,img.alt]);
let galleryLang=localStorage.getItem("nb3.lang")==="en"?"en":"zh";
function applyLanguage(){
 const zh=galleryLang==="zh";
 document.documentElement.lang=zh?"zh-CN":"en";
 document.title="NB3-Studio · "+(zh?"示例展厅":"Sample gallery");
 for(const [node,original,key] of bindings)node.textContent=zh?original.replace(key,translations[key]):original;
 for(const [img,en] of imgLabels)img.alt=zh?(translations[en]||en):en;
 for(const label of document.querySelectorAll("[data-svg-text]"))label.textContent=(zh?"文字 ":"Text ")+label.dataset.svgText;
 const fields=document.getElementById("svgFields");
 if(fields.dataset.loadFailed)fields.textContent=zh?"示例 SVG 加载失败，请刷新页面重试。":"Could not load the sample SVG. Refresh the page to try again.";
 document.getElementById("galleryLang").textContent=zh?"English":"中文";
 document.getElementById("compareSlider").ariaLabel=zh?"原图和编辑结果比较":"Compare original and edited images";
}
document.getElementById("galleryLang").onclick=()=>{
 galleryLang=galleryLang==="en"?"zh":"en";localStorage.setItem("nb3.lang",galleryLang);applyLanguage();
};
applyLanguage();
