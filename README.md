# StripESM

Convert ES modules into plain JavaScript — no build step, no server needed.

StripESM takes a ZIP containing an ES module project and outputs either:
- A Project ZIP with per-file IIFE wrappers (feed into Binder for final merge)
- A Single standalone HTML ready to open on iPhone Safari via the Files app

## WHAT STRIPESM DOES

Input: ZIP with script type=module + import/export
Output: Plain script tags — NO modules

Input: Multiple JS files importing each other
Output: IIFE-wrapped files registered on a global namespace

Input: CSS with @import and url()
Output: Merged/rewritten CSS placed in css/ folder as plain stylesheet

Input: HTML entry point
Output: Rewritten HTML referencing js/ and css/ paths

## OUTPUT FILE STRUCTURE (ZIP MODE)

stripesm-project.zip
├── index.html              (rewritten, references js/ and css/)
├── js/
│   ├── main.js             (entry point, IIFE, imports resolved)
│   ├── utils.js            (was: export function helper() {})
│   ├── config.js           (was: export default {...})
│   ├── repo2/
│   │   └── a.js
│   └── repo3/
│       └── b.js
└── css/
    ├── style.css           (all CSS merged, @import resolved)
    └── reset.css           (if separate, preserved as-is)

Rules:
- ALL JS files go into js/ (preserving subfolders: js/repo2/a.js)
- ALL CSS files go into css/ (flattened to css/filename.css)
- HTML references: script src="js/main.js" and link href="css/style.css"
- NO type="module" anywhere in output

## WHY STRIPESM EXISTS

iPhone Safari (iOS) does NOT support file:// URLs the way desktop browsers do.
When you open a local HTML file from the Files app, iOS Safari:
- Blocks script type="module" entirely
- Treats module imports as cross-origin (CORS error)
- Does not allow blob: URLs to load scripts in local context
- Has no extension or flag to bypass these restrictions

The only reliable solution is to fully convert ES modules into plain IIFE
scripts and inline or link them as regular script tags. StripESM does exactly
that — entirely in the browser, client-side, on the device itself.

## TARGET AUDIENCE

Primary: iPhone / iPad users running iOS Safari
Secondary: Android Chrome users (same file:// limitations apply)
Tertiary: Desktop users who want a quick no-build packaging tool

iOS Version Requirements: iOS 15+ (uses Blob, URL.createObjectURL, File API)

## FEATURES

Core:
- ESM to IIFE transformation
- Dependency graph resolution
- Topological sort (correct script load order)
- Per-file output with folder structure (js/ and css/)
- Single-file output (all JS/CSS inlined into one HTML)
- Zero build step (app itself uses plain script tags)
- Pure client-side (no server, works offline on iPhone)
- Touch-optimized UI (large tap targets, no hover dependencies)

Import/Export Support:
- import { foo, bar as baz } from './x.js'
- import defaultFoo from './x.js'
- import * as ns from './x.js'
- import './side-effect.js'
- export const x = 1
- export function f() {}
- export class C {}
- export default value
- export { a, b as c }

CSS Processing:
- @import inlining (nested)
- url() asset resolution to base64 data URIs
- ALL CSS output placed in css/ folder
- Local image embedding

Output Modes:
- Project ZIP — separated files (index.html + js/**/*.js + css/*.css)
- Single HTML — fully standalone, everything inlined

UI (iPhone-optimized):
- Tap to browse (file picker, no drag-drop needed)
- Drag and drop (iPad / desktop bonus)
- HTML entry point selector
- Minify toggle (larger tap target)
- Progress bar with percentage
- Output preview (textarea, scrollable)
- Copy to clipboard (uses iOS Clipboard API)
- Download (generates file, triggers iOS share sheet via Blob URL)
- Dark mode support (respects iOS system appearance)
- Viewport meta tag for proper iPhone scaling
- Prevents zoom on input focus (user-scalable=no)

## LIMITATIONS (INTENTIONAL)

Not Supported: import() dynamic import — Reason: Requires Promise/async, out of scope
Not Supported: export * from './x.js' — Reason: Re-export all not parsed
Not Supported: import.meta.url — Reason: Does not work on local files anyway
Not Supported: Top-level await — Reason: Needs async wrapper, adds complexity
Not Supported: Tree shaking — Reason: Output slightly larger but still works
Not Supported: Source maps — Reason: End users do not debug; keep original ZIP for dev
Not Supported: TypeScript / JSX — Reason: Plain .js only
Not Supported: CommonJS require() — Reason: Node.js syntax, not for browsers

## FILE STRUCTURE (APP ITSELF)

stripesm/
├── index.html          Entry point, loads scripts in order
├── css/
│   └── styles.css      Full UI styling (dark mode included)
├── README.md           This file
└── js/
    ├── state.js        Global namespace, state, constants
    ├── ui.js           DOM helpers, status, progress
    ├── zip.js          ZIP load/save, base64, path utils
    ├── parser.js       Regex-based import/export parser
    ├── graph.js        Dependency graph, topological sort
    ├── transform.js    ESM to IIFE transformation
    ├── css.js          CSS @import / url() processing
    └── app.js          Main wiring, download logic

Total: ~645 lines, zero dependencies (except JSZip via CDN for ZIP handling)

## HOW IT WORKS

1. User taps to select or drops a ZIP
2. JSZip extracts all files
3. Parser finds import/export in each .js file
4. Graph resolver builds dependency tree
5. Topological sort determines load order
6. Transform rewrites each file as IIFE:
   window.__stripesm['js/utils'] = (function(){
     // exports returned as object
   })();
7. Imports become: var utils = window.__stripesm['js/utils']
8. CSS @import / url() resolved and placed in css/ folder
9. HTML rewritten with plain script src="js/..." and link href="css/..."
10. Output as ZIP (separated into js/ and css/) or Single HTML

## USAGE ON IPHONE

Method A: Host StripESM on a static site, open in Safari
1. Open StripESM in Safari on your iPhone
2. Tap "Choose File" and select your project ZIP from Files app
3. Select HTML entry point
4. Choose output format:
   - Project ZIP — feed into Binder for final single-file merge
   - Single HTML — save directly to Files app
5. Tap Download — iOS will offer to save to Files or share

Method B: Self-host on GitHub Pages / Netlify / Vercel
- Deploy the StripESM folder as a static site
- Open the URL in Safari on iPhone
- Works entirely client-side, no backend needed

Method C: Two-Step Pipeline with Binder
1. StripESM — ESM project ZIP to Plain JS project ZIP (js/ + css/)
2. Binder — Plain JS project ZIP to Single standalone HTML

Result: Open the final HTML from Files app on iPhone Safari, works offline

## DOWNLOADING ON IPHONE (iOS QUIRKS)

- Blob URL downloads: iOS Safari may open the file in a new tab instead of downloading. Workaround: Use the Share button then Save to Files
- ZIP files: After download, tap the .zip in Files app to unzip (iOS 15+)
- HTML files: After saving to Files, long-press the HTML then Open in Safari (NOT Quick Look)
- Single HTML mode: The output HTML has everything inlined. Save to Files app, then open in Safari.
- Clipboard: Tap Copy to copy output text, then paste into any app

## BROWSER SUPPORT

iOS Safari 15+ : PRIMARY TARGET
iPadOS Safari 15+ : Supported
Chrome Android : Supported
Chrome/Edge desktop : Supported
Firefox desktop : Supported
Safari desktop : Supported

Requires: Promise, Map, Set, Uint8Array, Blob, URL.createObjectURL

## COMPANION APP: BINDER

StripESM pairs with Binder — a separate tool that merges any web project into a single HTML file.

StripESM: ESM to plain JS (module semantics resolved, outputs js/ + css/)
Binder: File concatenation (CSS/JS/images to single HTML)

Use StripESM first to remove modules, then Binder to merge into one file.
Both tools are iPhone-friendly and run entirely client-side.

## LICENSE

MIT — do whatever you want with this.