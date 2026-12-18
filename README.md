# Bunny Blog

**简体中文** | [English](README.en.md) | [日本語](README.ja.md)

**在线预览：** <https://yuiii-owo.github.io/bunny-blog/>（GitHub Pages）

> 一个本地优先的 Markdown 博客与写作工作台，用 WebGL 粒子把首页、文章阅读和写作舞台串起来。

**WebGL 粒子引擎 · 5 种语言 · 粒子阅读 · 本地写作工作台 · 静态站构建**

![Bunny Blog 首页：二进制粒子立方体](docs/screenshots/home.png)

以下截图、动图与视频均由本仓库实际运行页面采集。

## 效果预览

### 首页：可交互的粒子图形

首页右侧不是静态图片，而是由 WebGL 粒子实时组成的图形。点击图形区域会触发一圈粒子涟漪，并切换到下一种图形。

| 字节阵列 | 三叶结 |
| --- | --- |
| ![字节阵列](docs/screenshots/home.png) | ![三叶结](docs/screenshots/shape-knot.png) |
| 芯片 | 图片采样 |
| ![芯片](docs/screenshots/shape-chip.png) | ![图片采样](docs/screenshots/shape-image.png) |

### 点击切换图形

从字节阵列到三叶结、芯片、图片采样，整页文字与图形一起重组：

![点击切换粒子图形：字节阵列 → 三叶结 → 芯片 → 图片采样](docs/media/particle-morph.gif)

高画质视频：[particle-morph.mp4](docs/media/particle-morph.mp4)

### Shift + 鼠标：粒子放大镜

按住 `Shift` 并移动鼠标，光标附近会形成一枚圆形放大镜，把二进制粒子放大成可读的 `0` / `1`：

![按住 Shift 并移动鼠标，放大镜跟随光标放大二进制粒子](docs/media/particle-lens.gif)

高画质视频：[particle-lens.mp4](docs/media/particle-lens.mp4)

### 粒子阅读与专注阅读

文章默认以粒子排版呈现，正文、章节、代码文字与插图都参与粒子重组；点击插图可查看原图。右下角“专注阅读”会暂停动画、隐藏背景粒子，切换为可选中文字的清晰排版。

| 粒子阅读 | 专注阅读 |
| --- | --- |
| ![粒子阅读](docs/screenshots/reading.png) | ![专注阅读](docs/screenshots/reading-focus.png) |

### 文章列表与写作工作台

| 文章列表 | 写作工作台 |
| --- | --- |
| ![文章列表](docs/screenshots/notes.png) | ![写作工作台](docs/screenshots/studio.png) |

## 交互一览

- **切换粒子图形**：点击首页图形区域，触发涟漪并切换到下一种图形。
- **粒子放大镜**：按住 `Shift` 并移动鼠标，放大光标附近的粒子。
- **点击涟漪**：在粒子场中点击，产生向外扩散的粒子波。
- **阅读翻页**：文章内使用滚轮、`←` / `→`、`PageUp` / `PageDown` 或触摸上下滑动翻页。
- **专注阅读**：文章右下角开关，暂停粒子动画并显示可选中文字与原图。
- **插图放大**：点击文章插图查看原图。
- **搜索与语言**：文章页支持标题、摘要、标签搜索；读者端支持简体中文、繁體中文、English、日本語、한국어。
- **写作工作台**：文章管理、站点设置、粒子图形编辑、实时预览、保存并构建静态站。

## 前端与粒子引擎

- `src/reader/particles.js` 是博客的 WebGL 粒子引擎源码，负责粒子渲染、形状采样、形变、涟漪、指针交互与放大镜。
- `scripts/bunny.js` 在构建时把粒子引擎打包为 `public/particles.js`：用 IIFE 隔离作用域，只向浏览器暴露 `globalThis.BunnyParticles`，避免与 `src/reader/field.js` 的顶层解构重名。
- `src/reader/field.js` 初始化粒子场；`src/reader/layout.js` 把文字、图形和控件排版成粒子目标；`src/reader/blog.js` 负责路由、滚动、翻页与交互；`src/reader/reading.js` 负责粒子阅读、插图与专注阅读；`src/reader/locale.js` 负责多语言界面。
- `src/admin/` 是本地写作工作台；`config/` 保存站点设置、译文与界面词条；`content/` 保存原文与插图；`assets/fonts/` 保存字体与许可证。
- 粒子图形支持字节阵列、三叶结、芯片、图片/SVG 采样、文字、参数曲线以及 OBJ/GLB 模型（详见工作台“粒子图形”）。
- 无前端框架，浏览器直接加载原生脚本；构建器只依赖 `marked`、`sanitize-html` 与 `three`。
- 仓库只保留博客运行所需文件：粒子引擎源码只保留 `src/reader/particles.js` 一份，不再包含独立包目录、demo、包清单或 tgz 产物。

## 快速开始

环境：Node.js 22 或 24。

```bash
npm ci
npm start
```

- 读者首页：<http://127.0.0.1:8870/>
- 写作工作台：<http://127.0.0.1:8870/admin/>

更换端口（PowerShell）：

```powershell
$env:PORT=8880
npm start
```

Windows 也可双击 `Bunny-Blog.cmd`。保留终端窗口，按 `Ctrl+C` 停止；若 8870 已被 Bunny Blog 占用，直接打开已有的工作台。

### 构建与测试

```bash
npm run build   # 生成 public/（45 个文件）与根目录 posts.js
npm test        # 运行 10 项测试
```

`public/` 与 `posts.js` 是构建产物，已在 `.gitignore` 中忽略；部署静态站时只同步 `public/` 的内容（含 `posts/`、字体与许可证）。工作台只监听 `127.0.0.1`，没有在线登录功能，不要转发到公网。

## 项目结构

```text
bunny-blog/
├─ README.md / README.en.md / README.ja.md
├─ package.json / package-lock.json / .gitignore / Bunny-Blog.cmd
├─ scripts/
│  └─ bunny.js               # 本地服务、构建器、粒子引擎打包
├─ src/
│  ├─ reader/
│  │  ├─ index.html
│  │  ├─ blog.js / field.js / layout.js / locale.js / reading.js
│  │  └─ particles.js        # 粒子引擎源码（构建为 public/particles.js）
│  └─ admin/
│     ├─ admin.html / admin.js / admin.css
│     ├─ admin-language.js / editor.js / stage.html
├─ config/
│  ├─ site.json              # 站点设置、主题、粒子图形
│  ├─ translations.json      # 文章多语言译文
│  └─ locales.json           # 界面词条
├─ content/                  # Markdown 原文与 media 插图
├─ assets/fonts/             # 字体与许可证
├─ tests/
│  └─ bunny.test.js
├─ docs/
│  ├─ screenshots/           # README 截图
│  └─ media/                 # README 动图与 MP4
├─ public/                   # 构建产物（git 忽略）
└─ posts.js                  # 构建产物（git 忽略）
```

## 写作与内容

- 在“文章管理”中新建文章，默认保存为草稿；点击“切换为发布”并保存后才会进入前台。
- 原文在 `content/`，插图在 `content/media/`；站点配置与粒子图形在 `config/site.json`，译文在 `config/translations.json`，界面词条在 `config/locales.json`。
- 后台每次保存前会把旧版本写入 `.history/`，该目录已在 `.gitignore` 中忽略，不会进入公开仓库。公开仓库前请确认 `content/` 与 `config/translations.json` 中没有草稿或私有内容。
- 也可以用命令行新建草稿：

```bash
npm run new -- my-first-post 第一篇笔记
```

`content/my-first-post.md` 的头部是两条独立的 `---` 之间的 JSON 元数据，后面是 Markdown：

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

`summary` 与 `minutes` 可留空。手动新增文件时还要把标识写入 `config/site.json` 的 `ids` 数组；构建器只读取登记的文件。`npm run build` 根据磁盘内容生成 `public/`，根目录 `posts.js` 也是构建产物，不要直接编辑。发布前在站点设置中填写包含子目录的正式网址（例如 `https://example.com/blog/`），用于生成 `feed.xml` 与 `sitemap.xml` 的绝对地址。

### 多语言

读者端支持简体中文、繁體中文、English、日本語、한국어。语言优先级为网址中的 `?lang=zh-CN` / `?lang=zh-TW` / `?lang=en` / `?lang=ja` / `?lang=ko`、右上角语言选择、浏览器首选语言，无法匹配时显示简体中文。

后台侧栏的语言选择只改变工作台界面；站点设置与文章编辑页顶部另有内容语言选择，可分别填写导航、栏目、简介、文章标题、分类、摘要与 Markdown。原文为草稿时整篇不发布；尚未发布译文的语言会显示原文。简中原文在 `content/`，文章译文在 `config/translations.json`，界面词条在 `config/locales.json`。

## 字体许可证

- `assets/fonts/barlowcondensed-OFL.txt`
- `assets/fonts/zcoolxiaowei-OFL.txt`
