# Bunny Blog

[简体中文](README.md) | **English** | [日本語](README.ja.md)

**Live preview:** <https://yuiii-owo.github.io/bunny-blog/> (GitHub Pages)

> A local-first Markdown blog and writing studio that ties the homepage, article reading, and writing stage together with WebGL particles.

**WebGL particle engine · 5 languages · Particle reading · Local writing studio · Static site build**

![Bunny Blog homepage: a binary particle cube](docs/screenshots/home.png)

All screenshots, GIFs, and videos below were captured from this repository running locally.

## Preview

### Homepage: interactive particle shapes

The shape on the right side of the homepage is not a static image. It is built in real time from WebGL particles. Clicking the shape triggers a particle ripple and switches to the next shape.

| Byte array | Trefoil knot |
| --- | --- |
| ![Byte array](docs/screenshots/home.png) | ![Trefoil knot](docs/screenshots/shape-knot.png) |
| Silicon chip | Image sampling |
| ![Silicon chip](docs/screenshots/shape-chip.png) | ![Image sampling](docs/screenshots/shape-image.png) |

### Click to switch shapes

From the byte array to the trefoil knot, silicon chip, and sampled image, the whole page of text and shapes reassembles together:

![Click to switch particle shapes: byte array → trefoil knot → chip → sampled image](docs/media/particle-morph.gif)

High-quality video: [particle-morph.mp4](docs/media/particle-morph.mp4)

### Shift + mouse: particle magnifier

Hold `Shift` and move the mouse to form a circular magnifier around the cursor, enlarging binary particles into readable `0` / `1` glyphs:

![Hold Shift and move the mouse; the magnifier follows the cursor and enlarges binary particles](docs/media/particle-lens.gif)

High-quality video: [particle-lens.mp4](docs/media/particle-lens.mp4)

### Particle reading and focus reading

Articles are rendered as particle typography by default: body text, sections, code text, and illustrations all take part in the particle morph. Click an illustration to view the original image. The “Focus reading” switch at the bottom right pauses animation, hides background particles, and switches to crisp, selectable text.

| Particle reading | Focus reading |
| --- | --- |
| ![Particle reading](docs/screenshots/reading.png) | ![Focus reading](docs/screenshots/reading-focus.png) |

### Article list and writing studio

| Article list | Writing studio |
| --- | --- |
| ![Article list](docs/screenshots/notes.png) | ![Writing studio](docs/screenshots/studio.png) |

## Interactions

- **Switch particle shapes**: click the shape area on the homepage to trigger a ripple and switch to the next shape.
- **Particle magnifier**: hold `Shift` and move the mouse to magnify particles near the cursor.
- **Click ripple**: click inside the particle field to emit an outward-spreading particle wave.
- **Page turning**: use the mouse wheel, `←` / `→`, `PageUp` / `PageDown`, or a vertical touch swipe inside an article.
- **Focus reading**: the switch at the bottom right of an article pauses particle animation and shows selectable text and original images.
- **Enlarge illustrations**: click an article illustration to view the original image.
- **Search and languages**: article pages support title, summary, and tag search; the reader supports Simplified Chinese, Traditional Chinese, English, Japanese, and Korean.
- **Writing studio**: article management, site settings, particle shape editing, live preview, save, and static site build.

## Frontend and particle engine

- `src/reader/particles.js` is the blog's WebGL particle engine source. It handles particle rendering, shape sampling, morphing, ripples, pointer interaction, and the magnifier.
- At build time, `scripts/bunny.js` bundles the particle engine into `public/particles.js`: an IIFE isolates its scope and exposes only `globalThis.BunnyParticles`, avoiding top-level destructuring name clashes with `src/reader/field.js`.
- `src/reader/field.js` initializes the particle field; `src/reader/layout.js` lays out text, shapes, and controls as particle targets; `src/reader/blog.js` handles routing, scrolling, page turning, and interaction; `src/reader/reading.js` handles particle reading, illustrations, and focus reading; `src/reader/locale.js` handles the multilingual interface.
- `src/admin/` is the local writing studio; `config/` stores site settings, translations, and interface strings; `content/` stores source articles and illustrations; `assets/fonts/` stores fonts and licenses.
- Particle shapes support byte arrays, trefoil knots, silicon chips, image/SVG sampling, text, parametric curves, and OBJ/GLB models (see “Particle shapes” in the studio).
- No frontend framework: the browser loads native scripts directly. The builder only depends on `marked`, `sanitize-html`, and `three`.
- The repository keeps only files required to run the blog: the particle engine source exists once at `src/reader/particles.js`; there is no standalone package directory, demo, package manifest, or tgz artifact.

## Quick start

Requirements: Node.js 22 or 24.

```bash
npm ci
npm start
```

- Reader homepage: <http://127.0.0.1:8870/>
- Writing studio: <http://127.0.0.1:8870/admin/>

Change the port (PowerShell):

```powershell
$env:PORT=8880
npm start
```

On Windows you can also double-click `Bunny-Blog.cmd`. Keep the terminal window open and press `Ctrl+C` to stop. If port 8870 is already occupied by Bunny Blog, open the existing studio directly.

### Build and test

```bash
npm run build   # generates public/ (45 files) and root posts.js
npm test        # runs 10 tests
```

`public/` and `posts.js` are build artifacts and are ignored by `.gitignore`. When deploying the static site, sync only the contents of `public/` (including `posts/`, fonts, and licenses). The studio listens only on `127.0.0.1` and has no online login; do not expose it to the public internet.

## Project structure

```text
bunny-blog/
├─ README.md / README.en.md / README.ja.md
├─ package.json / package-lock.json / .gitignore / Bunny-Blog.cmd
├─ scripts/
│  └─ bunny.js               # local server, builder, particle engine bundling
├─ src/
│  ├─ reader/
│  │  ├─ index.html
│  │  ├─ blog.js / field.js / layout.js / locale.js / reading.js
│  │  └─ particles.js        # particle engine source (built into public/particles.js)
│  └─ admin/
│     ├─ admin.html / admin.js / admin.css
│     ├─ admin-language.js / editor.js / stage.html
├─ config/
│  ├─ site.json              # site settings, theme, particle shapes
│  ├─ translations.json      # multilingual article translations
│  └─ locales.json           # interface strings
├─ content/                  # Markdown articles and media illustrations
├─ assets/fonts/             # fonts and licenses
├─ tests/
│  └─ bunny.test.js
├─ docs/
│  ├─ screenshots/           # README screenshots
│  └─ media/                 # README GIFs and MP4s
├─ public/                   # build output (git-ignored)
└─ posts.js                  # build output (git-ignored)
```

## Writing and content

- Create an article in “Article management”; it is saved as a draft by default. It enters the public site only after you click “Switch to published” and save.
- Source articles live in `content/`, illustrations in `content/media/`; site settings and particle shapes live in `config/site.json`, translations in `config/translations.json`, and interface strings in `config/locales.json`.
- Before each save, the studio writes the previous version to `.history/`, which is ignored by `.gitignore` and never enters the public repository. Before making the repository public, confirm that `content/` and `config/translations.json` contain no drafts or private content.
- You can also create a draft from the command line:

```bash
npm run new -- my-first-post 第一篇笔记
```

The header of `content/my-first-post.md` is JSON metadata between two standalone `---` lines, followed by Markdown:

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

`summary` and `minutes` may be left empty. When adding a file manually, also add its identifier to the `ids` array in `config/site.json`; the builder reads only registered files. `npm run build` generates `public/` from the files on disk, and root `posts.js` is also a build artifact—do not edit it directly. Before publishing, set the full site URL including any subdirectory (for example `https://example.com/blog/`) in site settings; it is used to generate absolute URLs in `feed.xml` and `sitemap.xml`.

### Multilingual support

The reader supports Simplified Chinese, Traditional Chinese, English, Japanese, and Korean. Language priority is the URL parameter `?lang=zh-CN` / `?lang=zh-TW` / `?lang=en` / `?lang=ja` / `?lang=ko`, then the language selector at the top right, then the browser's preferred language; if nothing matches, Simplified Chinese is shown.

The language selector in the studio sidebar changes only the studio interface. Site settings and the top of the article editor have a separate content-language selector for navigation, sections, introduction, article title, category, summary, and Markdown. If the source article is a draft, the whole article is unpublished; languages without a published translation fall back to the source article. Simplified Chinese source articles live in `content/`, article translations in `config/translations.json`, and interface strings in `config/locales.json`.

## Font licenses

- `assets/fonts/barlowcondensed-OFL.txt`
- `assets/fonts/zcoolxiaowei-OFL.txt`
