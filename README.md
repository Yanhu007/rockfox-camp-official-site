# Rockfox Camp 官网

这是 [Rockfox Camp](https://github.com/Yanhu007/rockfox-camp) 的独立官网仓库。这里维护中英文产品介绍、接入指南和安装入口；产品代码、技术文档和安装包由产品仓库维护。

## 本地预览

从仓库根目录启动静态文件服务器，无需安装前端依赖：

```sh
python -m http.server 4173 --bind 127.0.0.1
```

访问[英文首页](http://127.0.0.1:4173/)或[中文首页](http://127.0.0.1:4173/zh/)。本地静态服务器只按路径展示页面，不执行 Cloudflare 的地区判断。更新内容时同步维护 `index.html`、`guide/index.html` 及 `zh/` 下的对应页面；下载按钮和状态提示由 `downloads.js` 根据页面语言显示。

## 语言选择

正式站的首页和接入指南由 Worker 读取 `request.cf.country`。未手动选择时，仅 `CN` 默认跳转到对应的简体中文页，其他地区或地区未知时显示英文。直接访问 `/products/camp/zh/` 或 `/products/camp/zh/guide/` 始终优先显示中文，不会改写已保存的偏好。

页头切换通过 `?lang=en` 或 `?lang=zh` 明确指定语言，优先于路径、已保存的偏好和地区。选择保存在仅限 `/products/camp` 的 `camp_lang` Cookie 中，有效期一年；自动判断不写 Cookie，也不需要把 IP 发给第三方。地区跳转使用不可缓存的 `302`，与静态资源和路径规范化分开。运行 `node --test test/worker.test.mjs` 可在本地模拟不同地区和语言选择。

## 发布与维护

`main` 每次收到新提交（包括合并 PR）时，[发布工作流](.github/workflows/release.yml) 会把官网部署到 Cloudflare Workers，并从正式地址回读[首页](https://www.rockfoxai.com/products/camp)和[接入指南](https://www.rockfoxai.com/products/camp/guide/)及静态资源。站点无需构建，发布只复制官网文件。首页和接入指南的入口会保留查询参数，并规范为带尾斜杠的路径，以便相对资源路径正常加载。

首次部署前需要配置：

1. 在 Cloudflare 的 `rockfoxai.com` DNS 中确认 `www` 已存在并启用代理。保留已有源站；如果 `www` 没有源站且只为此 Worker 使用，添加指向 `100::` 的代理 `AAAA` 记录。不要修改 `cdn.rockfoxai.com`。
2. 在 Cloudflare 创建官网专用 API Token，授予该账户 **Workers Scripts: Edit**，以及 `rockfoxai.com` 区域的 **Zone: Read**、**Workers Routes: Edit**。将令牌保存到官网专用 Infisical 项目的 `prod` 根目录，密钥名为 `CLOUDFLARE_API_TOKEN`。不创建 GitHub Secret，不复用产品 CDN 的 R2 凭据。
3. 复用 Rockfox 产品共享的 `rockfox-production` 机器身份，授予其官网项目 **Viewer** 权限，不新建身份。OIDC 绑定保留已有产品的发布条件，额外允许官网不可变 Subject `repo:Yanhu007@4241170/rockfox-camp-official-site@1512071203:environment:production-site` 和 `workflow_ref=Yanhu007/rockfox-camp-official-site/.github/workflows/release.yml@refs/heads/main`。官网通过 GitHub 托管运行器的 `push` 事件发布，沿用共享身份的 `actor_id=4241170` 和 Audience `https://github.com/Yanhu007`。共享身份的权限覆盖其关联项目，官网脚本只请求官网项目的部署令牌。
4. 在 GitHub 创建 `production-site` 环境并限定部署分支为 `main`。在该环境的 **Variables** 配置 `INFISICAL_SITE_PROJECT_ID`（官网项目）和 `INFISICAL_SITE_IDENTITY_ID`（共享身份）；仅当项目位于欧洲区时配置 `INFISICAL_REGION=eu`。这些变量只保存标识，不含令牌。

官网通过 [正式 CDN](https://cdn.rockfoxai.com/apps/camp/production/latest.json) 获取当前版本和版本目录中的 `release.json`，链接到 `.exe` 或 `.dmg` 原件，不固定版本，也不回退到 GitHub Releases。支持跨源读取这两份 JSON；暂停发布时不显示下载链接。能识别系统和芯片时推荐对应安装包，否则保留手动选择，不猜测架构。调整产品文案或平台说明前，先核对产品仓库的接入手册和发行包。

## 内容与素材

首页的服务商、桌面应用和 CLI 直接链接到同语言指南中的对应锚点。两种语言应使用相同的锚点。兼容性和安装方式以正式版的[客户端目录](https://github.com/Yanhu007/rockfox-camp/blob/v0.1.11/clientRegistry.mjs)、[安装判定](https://github.com/Yanhu007/rockfox-camp/blob/v0.1.11/clientManager.mjs)和[部署手册](https://github.com/Yanhu007/rockfox-camp/blob/v0.1.11/docs/deployment.md)为准。更新时同时核对服务商授权、客户端模型要求及平台差异。

`assets/picker-*.webp` 是用 v0.1.11 的「添加客户端」面板和 Windows 客户端目录离线渲染的预览图，未连接用户账号或检测本机安装。中文页使用原始界面，英文页使用翻译界面文案后渲染的 `*-en.webp`，仅供官网展示。更新时请同时维护两种语言的桌面和 CLI 预览。

营火标志 `assets/camp.svg` 来自产品仓库的 [Camp 品牌素材](https://github.com/Yanhu007/rockfox-camp/tree/main/docs/brand)。服务商和客户端图标取自 `@lobehub/icons-static-svg` 1.107.0，许可见 `assets/LICENSE`。新增静态资源时同步更新 `scripts/stage-site.mjs` 的发布清单。
