<div align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img src="docs/logo.webp" alt="Ronin Mahjong" height="160"></a>
  <h1>浪人麻雀 Ronin Mahjong</h1>
  <h3><em>公平、无服务器、点对点的日本立直麻将，打开浏览器就能玩</em></h3>
</div>

<p align="center">
  <i>浏览器之间通过 WebRTC 直连，牌山由四家共同洗牌，<br>包括房主在内，谁都无法偷看或挑选不该看到的牌。</i>
</p>

<p align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img alt="立即开玩" src="https://img.shields.io/badge/play-online-c8242b"></a>
  <a href="https://zetaplusae.itch.io/ronin-mahjong"><img alt="在 itch.io 上玩" src="https://img.shields.io/badge/play-itch.io-fa5c5c?logo=itchdotio&logoColor=white"></a>
  <a href="https://github.com/predatorray/ronin-mahjong/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/predatorray/ronin-mahjong/ci.yml?branch=main&label=CI"></a>
  <a href="https://github.com/predatorray/ronin-mahjong/actions/workflows/deploy.yml"><img alt="Deploy" src="https://img.shields.io/github/actions/workflow/status/predatorray/ronin-mahjong/deploy.yml?branch=main&label=deploy"></a>
  <a href="#许可证"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="README.md">English</a> | <b>简体中文</b> | <a href="README.ja.md">日本語</a>
</p>

<h3 align="center"><a href="https://www.predatorray.me/ronin-mahjong/">▶ 立即开玩</a> &nbsp;·&nbsp; <a href="https://zetaplusae.itch.io/ronin-mahjong">在 itch.io 上玩</a></h3>

---

<p align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img src="docs/screenshots/home.webp" alt="主菜单"></a>
</p>

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/table.webp" alt="牌桌"><br><sub>牌桌</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/cut-in.webp" alt="立直特写"><br><sub>立直特写</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/result.webp" alt="和牌结算"><br><sub>和牌结算</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/online.webp" alt="空位上显示二维码的房间"><br><sub>空位上显示二维码的房间</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/profile.webp" alt="选择角色"><br><sub>选择角色</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/calculator.webp" alt="线下打牌可用的点数计算器"><br><sub>线下打牌可用的点数计算器</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/home-phone.webp" alt="手机版主菜单（日语界面）" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/solo-phone.webp" alt="手机版新对局" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/table-phone.webp" alt="手机版牌桌" width="250">
</p>

## 特色

* **想和谁玩都行**：可以四人联机，也可以让真人、规则机器人（简单／普通／困难）和 AI 代理任意混搭。
* **没有游戏服务器**：玩家之间直接通信，只需要一个 PeerJS 信令服务器，以及可选的 TURN 服务器。
* **没有发牌人**：洗牌和发牌都经过加密，由所有玩家共同完成，每局结束后还会进行审计。
* **主流线上规则**（天凤／雀魂风格）：赤宝牌、食断、一炮双响、杠宝牌、里宝牌、途中流局、流局满贯、包牌、振听、西入等。详见 [docs/RULES.md](docs/RULES.md)（英文）。
* **八位原创动漫风格角色**：每位角色都有会变换表情的立绘，立直、碰、吃、杠、荣和、自摸、获胜和落败时都有专属日语语音，重要的宣言还会播放特写动画。你选择的角色会在主菜单迎接你，点击还会回应。
* **[点数计算器](https://www.predatorray.me/ronin-mahjong/zh-hans/calculator/)**：线下打牌时，输入和了的牌，即可看到役种、番数、符数以及各家应支付的点数。
* **对局会等你回来**：与机器人的对局可以随时离开，之后再继续，关闭浏览器也不受影响。联机对局中也可以先回主菜单，再返回房间。
* **鼠标、触屏和键盘都能玩**：窗口大小不限，手机横屏、竖屏均可。
* **可以安装到手机**：直接从浏览器安装，无需应用商店。像应用一样打开，离线时也能与机器人对局。在手机上点击主菜单右上角的按钮即可查看步骤；不安装也能照常在浏览器中玩。
* **日式背景音乐**：对局中播放，可在五首曲子里选择，也可以关闭（设置 → 声音）。
* **经典立直麻将牌面**：有象牙白和黑色两种（设置 → 游戏）。
* **支持 English、简体中文、繁體中文和日本語**：默认跟随浏览器语言，可在主界面或设置中切换。役种、满贯等级、角色名和台词均已翻译。

## 怎么玩

打开 **[www.predatorray.me/ronin-mahjong](https://www.predatorray.me/ronin-mahjong/)**，或前往 **[itch.io](https://zetaplusae.itch.io/ronin-mahjong)**，然后任选一项：

* **与机器人对局**：和三位机器人同桌。选好对局长度和机器人强度即可开始。
* **创建房间**：生成房间号、邀请链接和二维码，好友用其中任意一个就能加入。房主可以一键用机器人补满空位。
* **加入房间**：输入房间号、粘贴邀请链接，或扫描房主屏幕上的二维码。

点击主菜单上的名牌，可以更换名字或角色。在房间里，房主点击座位即可安排好友、机器人或 AI 代理入座。**规则**里可以设置思考时间和各项可选规则，每项都附有简短说明。

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/solo.webp" alt="与机器人对局前的座位和规则"><br><sub>与机器人对局前的座位和规则</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/join.webp" alt="用房间号、链接或二维码加入"><br><sub>用房间号、链接或二维码加入</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/seat-ai.webp" alt="为座位安排 AI 代理"><br><sub>为座位安排 AI 代理</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/rules.webp" alt="思考时间与可选规则"><br><sub>思考时间与可选规则</sub></td>
  </tr>
</table>

### 牌桌操作

* **出牌**：点击一张牌，或将它向上滑动。在触屏上，第一次点按会抬起牌，第二次才打出，可在“设置 → 游戏”中更改。用键盘时，按方向键选牌，按回车键打出。
* **听牌提示**：听牌时，或打出所指的牌后会听牌时，牌桌上会显示待牌及其剩余张数。
* **自动和牌**会替你和下每一次能和的牌，**不鸣牌**会跳过碰、吃、杠。两个开关都在手牌旁边，每局结束后自动关闭。
* **玩家离线**：有人掉线时，对局会等待。房主可以点击其头像下方的**已断线**，让机器人接手。由于缺少该玩家的密钥，当前这一局会作废。

### AI 代理

AI 代理可以使用浏览器内置的 `LanguageModel`（Chrome Prompt API，免费且在本机运行），也可以用你自己的 API 密钥调用 OpenAI 或 Anthropic。内置模型只需下载一次，但文件较大；游戏会显示下载进度，模型就绪前由机器人代打。

### 设置

点击齿轮图标，可以调整牌面样式和标签、单击出牌、机器人速度、音乐、角色语音、音效和振动，也可以填写自己的 PeerJS 和 TURN 服务器，以及 AI 的 API 密钥和模型。密钥只保存在你的浏览器中，仅在*你的* AI 座位调用服务商时使用。

## 工作原理

* **网络**：[dandelion-mesh](https://github.com/predatorray/dandelion-mesh) 通过 WebRTC（以 PeerJS 传输）连接各个浏览器，并提供 Raft 全序广播和加密私信。
* **公平发牌**：[mental-poker-toolkit](https://github.com/predatorray/mental-poker-toolkit) 提供 SRA 加密，再配合密钥承诺和局末审计来发现作弊。机器人和 AI 座位在房主的浏览器中运行，因此理论上房主可以读取它们的手牌。协议细节和已知限制见 [docs/PROTOCOL.md](docs/PROTOCOL.md)（英文）。

## 开发

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npx playwright test
```

`npm test` 运行单元、场景和模拟测试（Vitest）。`npx playwright test` 运行端到端测试，会自动启动 Vite 和端口 9000 上的本地 PeerJS 服务器。如果要在本地做其他联机测试，请先启动信令服务器：

```bash
npm run peer-server
```

然后在“设置 → 网络”中将 PeerJS 主机设为 `localhost`，端口设为 `9000`，并关闭 TLS。

### 项目结构

| 路径 | 内容 |
|------|------|
| `src/engine` | 纯规则逻辑：牌、向听数、拆牌、役种、符、点数 |
| `src/game` | 确定性的对局 reducer、合法操作、结算 |
| `src/protocol` | SRA 公平发牌的基础算法 |
| `src/net` | `GameBus`：进程内的 `LocalHub`、WebRTC 的 `MeshBus`、分块传输 |
| `src/session` | `GameClient`（每个节点的运行时）、决策器、供 UI 使用的 `GameSession` |
| `src/bots`、`src/ai` | 规则机器人；LLM 代理及其服务商 |
| `src/ui` | React + MUI 界面、透视效果的牌桌、角色立绘、语音、音效和音乐 |
| `site` | 游戏之外的页面：各语言首页、点数计算器、指南、站点地图，以及生成它们的 Vite 插件 |
| `src/i18n` | 英文、简体中文、繁体中文和日文文本 |
| `src/assets/tiles` | 牌面素材 |
| `src/test-support` | 预设牌山、脚本化决策器、无界面模拟 |
| `e2e` | Playwright 测试（预设牌山场景、牌桌操作、点数计算器、四浏览器联机、AI、刷新） |

### 部署

推送到 `main` 会触发 `.github/workflows/deploy.yml`，依次测试、构建，并将 `dist/` 发布到 [GitHub Pages](https://www.predatorray.me/ronin-mahjong/)。如果是 fork 的仓库，请先在仓库设置中启用 Pages，并将来源设为 **GitHub Actions**。构建产物使用 hash 路由和相对资源路径，因此可以部署在任意子路径下。供搜索引擎读取的页面包含网站的完整地址，fork 后请把 `vite.config.ts` 里的 `SITE_URL` 改成自己的地址。CI（`ci.yml`）会运行类型检查、带覆盖率的单元测试和 Playwright 测试。

同一次推送还会触发 `.github/workflows/itch.yml`，生成用于 [itch.io](https://zetaplusae.itch.io/ronin-mahjong) 的 `ronin-mahjong-itch.zip`。在该次运行页面的 **Artifacts** 中下载，然后在 itch.io 的游戏编辑页面上传，并设为在浏览器中运行。它由 `npm run build:itch` 构建，只包含游戏本身，不含其他页面和 Service Worker。游戏在 itch.io 内没有固定的网址，因此邀请链接和指南按钮会指向 `SITE_URL`。

## 致谢

牌面素材来自 [FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles)（公有领域，CC0）。角色立绘和语音由 AI 生成，详见 [tools/character-art](tools/character-art/README.md)（英文）。

背景音乐同样属于公有领域（CC0）：

* [Hot Springs Town](https://opengameart.org/content/hot-springs-town)（Kistol）
* [Asianoriental1](https://opengameart.org/content/asianoriental1)（Tozan）
* [Oriental flute](https://freesound.org/s/553217/)（t-man95）
* [Self Discipline](https://opengameart.org/content/self-discipline)（Tsorthan Grove）
* [Tokyo - Festival Drums and Flute](https://freesound.org/s/315888/)（manuke）

## 许可证

MIT
