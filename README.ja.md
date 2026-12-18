# Bunny Blog

[简体中文](README.md) | [English](README.en.md) | **日本語**

**オンラインプレビュー：** <https://yuiii-owo.github.io/bunny-blog/>（GitHub Pages）

> ローカルファーストの Markdown ブログと執筆スタジオ。WebGL パーティクルでホーム、記事閲覧、執筆ステージをつなぎます。

**WebGL パーティクルエンジン · 5 言語 · パーティクルリーディング · ローカル執筆スタジオ · 静的サイトビルド**

![Bunny Blog ホーム：バイナリパーティクルの立方体](docs/screenshots/home.png)

以下のスクリーンショット、GIF、動画はすべて本リポジトリを実際にローカル実行して取得しました。

## プレビュー

### ホーム：操作できるパーティクル図形

ホーム右側の図形は静止画ではなく、WebGL パーティクルでリアルタイムに構成されています。図形領域をクリックするとパーティクルの波紋が広がり、次の図形へ切り替わります。

| バイト配列 | 三葉結び目 |
| --- | --- |
| ![バイト配列](docs/screenshots/home.png) | ![三葉結び目](docs/screenshots/shape-knot.png) |
| シリコンチップ | 画像サンプリング |
| ![シリコンチップ](docs/screenshots/shape-chip.png) | ![画像サンプリング](docs/screenshots/shape-image.png) |

### クリックで図形を切り替え

バイト配列から三葉結び目、シリコンチップ、画像サンプリングへ。ページ全体の文字と図形が一緒に再構成されます：

![クリックでパーティクル図形を切り替え：バイト配列 → 三葉結び目 → チップ → 画像サンプリング](docs/media/particle-morph.gif)

高画質動画：[particle-morph.mp4](docs/media/particle-morph.mp4)

### Shift + マウス：パーティクル拡大鏡

`Shift` を押しながらマウスを動かすと、カーソル付近に円形の拡大鏡が現れ、バイナリパーティクルが読める `0` / `1` に拡大されます：

![Shift を押しながらマウスを動かすと、拡大鏡がカーソルに追従してバイナリパーティクルを拡大](docs/media/particle-lens.gif)

高画質動画：[particle-lens.mp4](docs/media/particle-lens.mp4)

### パーティクルリーディングと集中リーディング

記事は既定でパーティクル組版として表示され、本文、見出し、コード文字、挿絵がすべてパーティクルの変形に参加します。挿絵をクリックすると元画像を表示できます。右下の「集中リーディング」はアニメーションを一時停止し、背景パーティクルを隠して、テキストを選択できる明瞭な組版に切り替えます。

| パーティクルリーディング | 集中リーディング |
| --- | --- |
| ![パーティクルリーディング](docs/screenshots/reading.png) | ![集中リーディング](docs/screenshots/reading-focus.png) |

### 記事一覧と執筆スタジオ

| 記事一覧 | 執筆スタジオ |
| --- | --- |
| ![記事一覧](docs/screenshots/notes.png) | ![執筆スタジオ](docs/screenshots/studio.png) |

## 操作一覧

- **パーティクル図形の切り替え**：ホームの図形領域をクリックすると波紋が発生し、次の図形へ切り替わります。
- **パーティクル拡大鏡**：`Shift` を押しながらマウスを動かすと、カーソル付近のパーティクルを拡大します。
- **クリック波紋**：パーティクル場をクリックすると、外側へ広がるパーティクルの波が発生します。
- **ページ送り**：記事内でマウスホイール、`←` / `→`、`PageUp` / `PageDown`、または上下のタッチスワイプでページをめくれます。
- **集中リーディング**：記事右下のスイッチでパーティクルのアニメーションを一時停止し、選択可能なテキストと元画像を表示します。
- **挿絵の拡大**：記事の挿絵をクリックすると元画像を表示します。
- **検索と言語**：記事ページはタイトル、要約、タグの検索に対応。読者向け UI は簡体字中国語、繁体字中国語、English、日本語、한국어に対応します。
- **執筆スタジオ**：記事管理、サイト設定、パーティクル図形の編集、ライブプレビュー、保存、静的サイトのビルド。

## フロントエンドとパーティクルエンジン

- `src/reader/particles.js` はブログの WebGL パーティクルエンジンのソースです。パーティクルの描画、図形サンプリング、モーフィング、波紋、ポインタ操作、拡大鏡を担当します。
- `scripts/bunny.js` はビルド時にパーティクルエンジンを `public/particles.js` へバンドルします。IIFE でスコープを隔離し、`globalThis.BunnyParticles` だけを公開することで、`src/reader/field.js` のトップレベル分割代入との名前衝突を避けます。
- `src/reader/field.js` はパーティクル場を初期化し、`src/reader/layout.js` は文字・図形・コントロールをパーティクルの目標としてレイアウトし、`src/reader/blog.js` はルーティング、スクロール、ページ送り、操作を担当します。`src/reader/reading.js` はパーティクルリーディング、挿絵、集中リーディングを、`src/reader/locale.js` は多言語 UI を担当します。
- `src/admin/` はローカル執筆スタジオ、`config/` はサイト設定・翻訳・UI 文言、`content/` は原文と挿絵、`assets/fonts/` はフォントとライセンスを保存します。
- パーティクル図形はバイト配列、三葉結び目、シリコンチップ、画像/SVG サンプリング、文字、パラメトリック曲線、OBJ/GLB モデルに対応します（スタジオの「パーティクル図形」を参照）。
- フロントエンドフレームワークは不使用で、ブラウザがネイティブスクリプトを直接読み込みます。ビルダーの依存は `marked`、`sanitize-html`、`three` のみです。
- リポジトリにはブログの実行に必要なファイルだけを残しています。パーティクルエンジンのソースは `src/reader/particles.js` の 1 か所のみで、独立パッケージのディレクトリ、デモ、パッケージマニフェスト、tgz 成果物は含みません。

## クイックスタート

環境：Node.js 22 または 24。

```bash
npm ci
npm start
```

- 読者向けホーム：<http://127.0.0.1:8870/>
- 執筆スタジオ：<http://127.0.0.1:8870/admin/>

ポートを変更する場合（PowerShell）：

```powershell
$env:PORT=8880
npm start
```

Windows では `Bunny-Blog.cmd` をダブルクリックしても起動できます。ターミナルウィンドウを開いたままにし、`Ctrl+C` で停止します。8870 がすでに Bunny Blog に使われている場合は、既存のスタジオを直接開いてください。

### ビルドとテスト

```bash
npm run build   # public/（45 ファイル）とルートの posts.js を生成
npm test        # 10 件のテストを実行
```

`public/` と `posts.js` はビルド成果物で、`.gitignore` により無視されます。静的サイトをデプロイする際は `public/` の内容（`posts/`、フォント、ライセンスを含む）だけを同期してください。スタジオは `127.0.0.1` のみで待ち受け、オンラインログイン機能はありません。公衆インターネットへ転送しないでください。

## プロジェクト構成

```text
bunny-blog/
├─ README.md / README.en.md / README.ja.md
├─ package.json / package-lock.json / .gitignore / Bunny-Blog.cmd
├─ scripts/
│  └─ bunny.js               # ローカルサーバー、ビルダー、パーティクルエンジンのバンドル
├─ src/
│  ├─ reader/
│  │  ├─ index.html
│  │  ├─ blog.js / field.js / layout.js / locale.js / reading.js
│  │  └─ particles.js        # パーティクルエンジンのソース（public/particles.js にビルド）
│  └─ admin/
│     ├─ admin.html / admin.js / admin.css
│     ├─ admin-language.js / editor.js / stage.html
├─ config/
│  ├─ site.json              # サイト設定、テーマ、パーティクル図形
│  ├─ translations.json      # 記事の多言語翻訳
│  └─ locales.json           # UI 文言
├─ content/                  # Markdown 原文と media 挿絵
├─ assets/fonts/             # フォントとライセンス
├─ tests/
│  └─ bunny.test.js
├─ docs/
│  ├─ screenshots/           # README 用スクリーンショット
│  └─ media/                 # README 用 GIF と MP4
├─ public/                   # ビルド成果物（git 無視）
└─ posts.js                  # ビルド成果物（git 無視）
```

## 執筆とコンテンツ

- 「記事管理」で記事を新規作成すると、既定では下書きとして保存されます。「公開に切り替え」をクリックして保存すると、初めて公開サイトに表示されます。
- 原文は `content/`、挿絵は `content/media/`、サイト設定とパーティクル図形は `config/site.json`、翻訳は `config/translations.json`、UI 文言は `config/locales.json` にあります。
- スタジオは保存のたびに旧バージョンを `.history/` へ書き込みます。このディレクトリは `.gitignore` で無視され、公開リポジトリには入りません。公開前に `content/` と `config/translations.json` に下書きや非公開コンテンツがないことを確認してください。
- コマンドラインから下書きを作成することもできます：

```bash
npm run new -- my-first-post 第一篇笔记
```

`content/my-first-post.md` の先頭は、独立した 2 本の `---` に挟まれた JSON メタデータで、その後に Markdown が続きます：

```markdown
---
{
  "title": "第一篇笔记",
  "date": "2026-12-18",
  "tag": "随笔",
  "summary": "",
  "draft": true
}
---

## 开篇

这里是正文。
```

`summary` と `minutes` は空のままで構いません。手動でファイルを追加する場合は、識別子を `config/site.json` の `ids` 配列にも追加してください。ビルダーは登録済みのファイルだけを読み込みます。`npm run build` はディスク上の内容から `public/` を生成し、ルートの `posts.js` もビルド成果物なので直接編集しないでください。公開前に、サイト設定でサブディレクトリを含む正式な URL（例：`https://example.com/blog/`）を設定してください。`feed.xml` と `sitemap.xml` の絶対 URL の生成に使われます。

### 多言語

読者向け UI は簡体字中国語、繁体字中国語、English、日本語、한국어に対応します。言語の優先順位は、URL の `?lang=zh-CN` / `?lang=zh-TW` / `?lang=en` / `?lang=ja` / `?lang=ko`、右上の言語選択、ブラウザの優先言語の順で、一致しない場合は簡体字中国語を表示します。

スタジオのサイドバーの言語選択はスタジオ UI だけを変更します。サイト設定と記事編集ページの上部には別のコンテンツ言語選択があり、ナビゲーション、セクション、紹介文、記事タイトル、カテゴリ、要約、Markdown を言語ごとに記入できます。原文が下書きの場合は記事全体が非公開になり、翻訳が未公開の言語では原文が表示されます。簡体字中国語の原文は `content/`、記事の翻訳は `config/translations.json`、UI 文言は `config/locales.json` にあります。

## フォントライセンス

- `assets/fonts/barlowcondensed-OFL.txt`
- `assets/fonts/zcoolxiaowei-OFL.txt`
