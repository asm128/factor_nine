# Website index command

From the website folder:

```powershell
.\tools\build\x64\Release\website-index.exe .
```

The optional argument is the website folder. With no argument, the current folder is used. The command regenerates `website-index.js` and `website-bodies.js`; it does not change the original documents.

The initial index contains document metadata and illustration paths. Article titles come from LLC's existing JSON reader. The full word-to-document search index and original Markdown/JSON bodies remain in `website-bodies.js`, which the browser loads once at the first nonempty search or article open. The existing information-window load path serves both; category-only filtering and the collapsed document list use metadata alone. The existing article renderer and cached text getters consume the bodies, which stay undecoded until opened. The documentation and gallery open their existing standalone HTML in an iframe without loading this deferred content. Their images and planetary textures load concurrently from the original GitHub repository assets. WebGL image uploads use anonymous CORS, including when the page itself is opened as a local file. The initial HTML contains texture URLs rather than image bytes.

The command calls LLC's existing `pathList`, `pathNodePath`, path-content `getWordDict`, Base64 and file I/O facilities. The browser filter retains the Obelisco consumer's union of matching word postings, followed by category filtering. No server is required.

To build, set `LLCSourceDir` to an existing LLC source directory containing `llc_index_path.h`, then build `website_index.slnx` / `website_index` in Release x64 through the workspace's established `operations/tools/build.bat` interface. The project references those source files without copying or modifying LLC. Build products are under `tools/build/`.

The existing `article.js` uses plain browser JavaScript to display the site's Markdown and JSON articles. The standalone gallery retains its existing list of image links and lazy thumbnails; it loads when its viewport opens. No third-party browser library or package manager is required.

GitHub Pages publishes this already-built static site using the root .nojekyll marker, preserving the original document paths without Jekyll processing. See https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site .

The homepage's `scene-files.js` contains the original GLSL and planetary JSON text. It creates the existing `data-llc-file` records and fills their `LLCBytes` cache, which `llc.fileToMemory` already reads. The shader/configuration bytes and relative resource paths are preserved. Regenerate it after changing a shader or `ssiege/llc_solar_system.json`:

```powershell
.\tools\Update-Local-File-Resources.ps1 -Pages index.html
```

The generator defaults to its repository folder. Other selected fixture pages retain their standalone embedded resources; the homepage retains its existing external texture URLs.

After changing initial HTML, JavaScript or CSS, refresh the existing local-file source snapshot:

```powershell
.\tools\Update-Homepage-Source-Size.ps1
```

This existing updater measures the homepage and its directly referenced scripts/styles, including separate HTML, JavaScript and CSS totals. It checks that writing the snapshot leaves the measured size stable; if the numeric field grows, run it again. Optional `-Output` saves the measured file/hash manifest. Hosted measurements use the browser's actual decoded sizes; the benchmark type comparisons require complete encoded body sizes. The WebGL scene row reports the existing main-frame interval/FPS, including simulation and submission, separately from DOM construction. Target values are not medians; missing source/scene references stay explicit.
