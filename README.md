# NB3-Studio

**中文** | [English](README.en.md)

一个通过 Google 官方 API 运行 Nano Banana 3 的本地图像工作台。

## 启动

Windows 双击 `Start.cmd`。需要 Python 3.10 或更新版本，首次启动会在缺少依赖时安装 Pillow 和 requests。打开页面后点「示例展厅」可直接操作随项目附带的五组素材。右上角切换中文和 English。

## 使用工作台

工作台可选择操作、修改提示词、上传 PNG、JPEG 或 WebP。留空使用该任务的内置原图。红框抠图需要干净原图和同一张图的红框标记版。蒙版编辑使用与原图同尺寸的黑白图，白色表示编辑。放大操作只传原图。拆层任务的预设提示词针对京都海报，换图后请改写各层内容。

## Google API 密钥

在「Google 官方 API · Nano Banana 3」中输入 Google API Key。八项任务均通过 Google Gemini Interactions API 调用 Nano Banana 3。点击「生成结果」会将提示词及所选图片发送给 Google，费用计入对应账户。密钥以明文保存在项目根目录的 `.env`，变量名为 `GEMINI_API_KEY`。可直接编辑该文件，也可在网页的密码框输入或清空。网页修改会自动写入文件，打开的页面约每两秒读取一次文件变化。

## 生成结果

生成结果在 `results/日期-时间-随机编号/`，可从每张缩略图下载。图片尺寸来自返回文件。生成的 SVG 可在预览下逐项改字并下载修改稿。拆层结果可展开或单显背景，蒙版编辑与放大结果可与输入图滑动对比。每次生成独立保存，示例展厅始终展示内置样例。要连续编辑可将刚保存的结果作为下一次的原图。

## 工作原理

1. 本地 Python 服务将提示词、Base64 编码的参考图与任务参数打包，发送至 Google 的 `/v1beta/interactions`。
2. 后端只读取最终图片或 SVG，保存后回传文件地址、实际宽高和耗时。
3. 展厅读取已有素材。浏览器修改 SVG 文字、用 CSS 在深度方向错开透明图层、用滑块对比原图和编辑图、同步放大同一位置。

[原版项目](https://github.com/navinreddy20/nb3-demo) · [Gemini 图像文档](https://ai.google.dev/gemini-api/docs/image-generation)
