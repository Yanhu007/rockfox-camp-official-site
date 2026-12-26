# Rockfox Camp 官网

这是 [Rockfox Camp](https://github.com/Yanhu007/rockfox-camp) 的独立官网仓库。这里维护产品介绍和安装入口；产品代码、接入手册和安装包由产品仓库维护。

## 本地预览

从仓库根目录启动静态文件服务器，无需安装前端依赖：

```sh
python -m http.server 4173 --bind 127.0.0.1
```

访问 [本地首页](http://127.0.0.1:4173/)。

## 发布与维护

站点无需构建。可在 GitHub Pages 选择 **Deploy from a branch**，以 `main` 的 `/(root)` 为发布来源。站内资源使用相对路径，也可部署到子路径。

官网通过 [正式 CDN](https://cdn.rockfoxai.com/apps/camp/production/latest.json) 获取当前版本和版本目录中的 `release.json`，链接到 `.exe` 或 `.dmg` 原件，不固定版本，也不回退到 GitHub Releases。支持跨源读取这两份 JSON；暂停发布时不显示下载链接。能识别系统和芯片时推荐对应安装包，否则保留手动选择，不猜测架构。调整产品文案或平台说明前，先核对产品仓库的接入手册和发行包。

营火标志 `assets/camp.svg` 来自产品仓库的 [Camp 品牌素材](https://github.com/Yanhu007/rockfox-camp/tree/main/docs/brand)，许可见 `assets/LICENSE`。
