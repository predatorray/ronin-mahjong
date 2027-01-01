<div align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img src="docs/logo.webp" alt="Ronin Mahjong" height="160"></a>
  <h1>浪人麻雀 Ronin Mahjong</h1>
  <h3><em>ブラウザで遊べる、公平・サーバーレス・P2P のリーチ麻雀</em></h3>
</div>

<p align="center">
  <i>ブラウザ同士が WebRTC で直接つながり、牌山は四家全員でシャッフルします。<br>ホストを含め、見えてはいけない牌を覗いたり選んだりすることは誰にもできません。</i>
</p>

<p align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img alt="今すぐ遊ぶ" src="https://img.shields.io/badge/play-online-c8242b"></a>
  <a href="https://zetaplusae.itch.io/ronin-mahjong"><img alt="itch.io で遊ぶ" src="https://img.shields.io/badge/play-itch.io-fa5c5c?logo=itchdotio&logoColor=white"></a>
  <a href="https://github.com/predatorray/ronin-mahjong/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/predatorray/ronin-mahjong/ci.yml?branch=main&label=CI"></a>
  <a href="https://github.com/predatorray/ronin-mahjong/actions/workflows/deploy.yml"><img alt="Deploy" src="https://img.shields.io/github/actions/workflow/status/predatorray/ronin-mahjong/deploy.yml?branch=main&label=deploy"></a>
  <a href="#ライセンス"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">简体中文</a> | <b>日本語</b>
</p>

<h3 align="center"><a href="https://www.predatorray.me/ronin-mahjong/">▶ 今すぐ遊ぶ</a> &nbsp;·&nbsp; <a href="https://zetaplusae.itch.io/ronin-mahjong">itch.io で遊ぶ</a></h3>

---

<p align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img src="docs/screenshots/home.webp" alt="メインメニュー"></a>
</p>

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/table.webp" alt="対局の卓"><br><sub>対局の卓</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/cut-in.webp" alt="リーチのカットイン"><br><sub>リーチのカットイン</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/result.webp" alt="和了の結果"><br><sub>和了の結果</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/online.webp" alt="空席に QR コードが出るルーム"><br><sub>空席に QR コードが出るルーム</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/profile.webp" alt="キャラクター選択"><br><sub>キャラクター選択</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/calculator.webp" alt="実際の卓でも使える点数計算"><br><sub>実際の卓でも使える点数計算</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/home-phone.webp" alt="スマートフォンのメインメニュー" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/solo-phone.webp" alt="スマートフォンの新規対局" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/table-phone.webp" alt="スマートフォンの卓" width="250">
</p>

## 特長

* **誰とでも遊べる**：4人での対戦はもちろん、人間、ルールベースのボット（初級／中級／上級）、AI エージェントを自由に組み合わせられます。
* **ゲームサーバーなし**：プレイヤー同士が直接通信します。使うサーバーは PeerJS のシグナリングサーバーと、任意の TURN サーバーだけです。
* **配る人がいない**：牌山のシャッフルと配牌は、全員が参加する暗号処理で行います。各局の終了時には監査も行います。
* **一般的なオンラインルール**（天鳳／雀魂準拠）：赤ドラ、喰いタン、ダブロン、槓ドラ、裏ドラ、途中流局、流し満貫、包（パオ）、フリテン、西入など。詳しくは [docs/RULES.md](docs/RULES.md)（英語）をご覧ください。
* **オリジナルのアニメ調キャラクター8人**：表情が変わる立ち絵に加え、リーチ、ポン、チー、カン、ロン、ツモ、勝利、敗北のそれぞれに専用の日本語ボイスがあります。大きな発声ではカットインも入ります。選んだキャラクターはメインメニューで出迎え、クリックにも応えてくれます。
* **[点数計算](https://www.predatorray.me/ronin-mahjong/ja/calculator/)**：実際の卓で遊ぶときは、和了した手牌を入力すると、役、翻、符と各自の支払い点数が分かります。
* **続きから遊べる**：ボットとの対局は途中で離れても、あとから再開できます。ブラウザを閉じても大丈夫です。オンライン対局でも、メインメニューに戻ってからルームに復帰できます。
* **マウス、タッチ、キーボードに対応**：ウィンドウの大きさは自由で、スマートフォンは縦でも横でも遊べます。
* **スマートフォンに追加できる**：アプリストアを使わず、ブラウザからホーム画面に追加できます。アプリのように開き、ボットとの対局はオフラインでも遊べます。手順はスマートフォンのメインメニュー右上のボタンで確認できます。追加しなくても、これまでどおりブラウザで遊べます。
* **和風の BGM**：対局中に流れます。5曲から選べ、オフにもできます（設定 → サウンド）。
* **定番デザインの麻雀牌**：白と黒の2種類から選べます（設定 → ゲーム）。
* **English・简体中文・繁體中文・日本語に対応**：ブラウザの言語に合わせて表示され、ホーム画面や設定で変更できます。役、満貫などの名称、キャラクター名、セリフも翻訳済みです。

## 遊び方

**[www.predatorray.me/ronin-mahjong](https://www.predatorray.me/ronin-mahjong/)** または **[itch.io](https://zetaplusae.itch.io/ronin-mahjong)** を開いて、次のどれかを選びます。

* **ボットと対局**：3人のボットと同じ卓につきます。対局の長さとボットの強さを選んで開始します。
* **ルームを作成**：ルームコード、招待リンク、QR コードを発行します。友だちはどれを使っても参加できます。ホストはワンクリックで空席をボットで埋められます。
* **ルームに参加**：コードを入力するか、招待リンクを貼り付けるか、ホストの画面の QR コードを読み取ります。

名前やキャラクターは、メインメニューの名札をクリックすると変更できます。ルームでは、ホストが席をクリックして友だち、ボット、AI エージェントを割り当てます。**ルール**では持ち時間とオプションルールを設定でき、それぞれに短い説明が付いています。

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/solo.webp" alt="ボット戦の対局前の席とルール"><br><sub>ボット戦の対局前の席とルール</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/join.webp" alt="コード、リンク、QR コードで参加"><br><sub>コード、リンク、QR コードで参加</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/seat-ai.webp" alt="席に AI エージェントを割り当てる"><br><sub>席に AI エージェントを割り当てる</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/rules.webp" alt="持ち時間とオプションルール"><br><sub>持ち時間とオプションルール</sub></td>
  </tr>
</table>

### 卓での操作

* **打牌**：牌をクリックするか、上にスワイプします。タッチ画面では1回目のタップで牌が持ち上がり、2回目で捨てます。この動作は「設定 → ゲーム」で変更できます。キーボードでは矢印キーで牌を選び、Enter で捨てます。
* **待ち牌の表示**：テンパイしているとき、または指している牌を捨てるとテンパイするときは、待ち牌と残り枚数が表示されます。
* **自動和了**は和了できるときに必ず和了し、**鳴きなし**はポン、チー、カンを見送ります。どちらも手牌のそばにあり、局が終わると自動でオフになります。
* **接続が切れたプレイヤー**：対局はその人を待ちます。ホストは立ち絵の下の**切断中**をクリックして、ボットに交代させることができます。その人の鍵がないと続けられないため、進行中の局は流局になります。

### AI エージェント

AI エージェントは、ブラウザ内蔵の `LanguageModel`（Chrome Prompt API、無料、端末上で動作）か、自分の API キーを使って OpenAI または Anthropic で動かせます。内蔵モデルは初回のみ大きなダウンロードが必要です。進行状況はゲーム内に表示され、準備ができるまではボットが代わりに打ちます。

### 設定

歯車アイコンから、牌の種類とラベル、1クリックでの打牌、ボットの速さ、BGM、キャラクターボイス、効果音、振動、自前の PeerJS サーバーと TURN サーバー、AI の API キーとモデルを設定できます。キーはブラウザ内にのみ保存され、*自分の* AI 席がプロバイダーを呼び出すときだけ使われます。

## しくみ

* **通信**：[dandelion-mesh](https://github.com/predatorray/dandelion-mesh) が WebRTC（PeerJS トランスポート）でブラウザ同士をつなぎ、Raft による全順序配信と暗号化された個別メッセージを提供します。
* **公平な配牌**：[mental-poker-toolkit](https://github.com/predatorray/mental-poker-toolkit) の SRA 暗号に、鍵のコミットメントと局終了時の監査を組み合わせて不正を検出します。ボットと AI の席はホストのブラウザで動くため、原理的にはホストがその手牌を読み取れます。プロトコルの詳細と既知の制限は [docs/PROTOCOL.md](docs/PROTOCOL.md)（英語）をご覧ください。

## 開発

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

`npm test` は単体テスト、シナリオテスト、シミュレーションテスト（Vitest）を実行します。`npx playwright test` は E2E テストを実行し、Vite とポート 9000 のローカル PeerJS サーバーを自動で起動します。それ以外のマルチプレイをローカルで試すときは、シグナリングサーバーを起動してください。

```bash
npm run peer-server
```

続いて「設定 → ネットワーク」で PeerJS ホストを `localhost`、ポートを `9000` にし、TLS をオフにします。

### ディレクトリ構成

| パス | 内容 |
|------|------|
| `src/engine` | 純粋なルール処理：牌、向聴数、面子分解、役、符、点数 |
| `src/game` | 決定的な対局 reducer、合法手、精算 |
| `src/protocol` | SRA による公平な配牌の基本処理 |
| `src/net` | `GameBus`：プロセス内の `LocalHub`、WebRTC の `MeshBus`、分割転送 |
| `src/session` | `GameClient`（ピアごとのランタイム）、意思決定、UI が使う `GameSession` |
| `src/bots`、`src/ai` | ルールベースのボット、LLM エージェントとプロバイダー |
| `src/ui` | React + MUI の画面、遠近感のある卓、キャラクターの立ち絵、ボイス、効果音、BGM |
| `site` | ゲーム以外のページ：各言語のトップページ、点数計算、ガイド、サイトマップと、それらを書き出す Vite プラグイン |
| `src/i18n` | 英語、中国語（簡体字・繁体字）、日本語のテキスト |
| `src/assets/tiles` | 牌の画像 |
| `src/test-support` | 積み込み済みの牌山、スクリプト化した打ち手、ヘッドレスシミュレーション |
| `e2e` | Playwright テスト（固定牌山のシナリオ、卓の操作、点数計算、4ブラウザ対戦、AI、再読み込み） |

### デプロイ

`main` にプッシュすると `.github/workflows/deploy.yml` が動き、テストとビルドのあと `dist/` を [GitHub Pages](https://www.predatorray.me/ronin-mahjong/) に公開します。フォークした場合は、リポジトリの設定で Pages を有効にし、ソースを **GitHub Actions** にしてください。ハッシュルーティングと相対パスを使っているため、どのサブパスでも動作します。検索エンジン向けのページにはサイトの完全な URL が入るため、フォークでは `vite.config.ts` の `SITE_URL` を自分の URL に変更してください。CI（`ci.yml`）では型チェック、カバレッジ付きの単体テスト、Playwright テストを実行します。

同じプッシュで `.github/workflows/itch.yml` も動き、[itch.io](https://zetaplusae.itch.io/ronin-mahjong) 用の `ronin-mahjong-itch.zip` を作ります。実行ページの **Artifacts** からダウンロードし、itch.io のゲーム編集ページで、ブラウザで遊ぶファイルとしてアップロードしてください。ビルドには `npm run build:itch` を使い、ほかのページと Service Worker を除いたゲーム本体だけが入ります。itch.io 内のページには固定の URL がないため、招待リンクとガイドのボタンは `SITE_URL` を指します。

## クレジット

牌の画像は [FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles)（パブリックドメイン、CC0）のものです。キャラクターの絵とボイスは AI で生成しました。詳しくは [tools/character-art](tools/character-art/README.md)（英語）をご覧ください。

BGM もすべてパブリックドメイン（CC0）です。

* [Hot Springs Town](https://opengameart.org/content/hot-springs-town)（Kistol）
* [Asianoriental1](https://opengameart.org/content/asianoriental1)（Tozan）
* [Oriental flute](https://freesound.org/s/553217/)（t-man95）
* [Self Discipline](https://opengameart.org/content/self-discipline)（Tsorthan Grove）
* [Tokyo - Festival Drums and Flute](https://freesound.org/s/315888/)（manuke）

## ライセンス

MIT
