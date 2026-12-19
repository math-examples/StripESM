/* ===== js/app.js ===== */
(function() {
'use strict';
let listenersBound = false;
document.addEventListener('DOMContentLoaded', () => {
StripESMUI.cacheEls();
bindEvents();
});
function bindEvents() {
if (listenersBound) return;
listenersBound = true;
const el = StripESMUI.el;
el.selectZipBtn.addEventListener('click', e => { e.preventDefault(); StripESMUI.haptic(); el.zipInput.click(); });
el.zipInput.addEventListener('change', e => { if (e.target.files[0]) handleZip(e.target.files[0]); });
el.dropZone.addEventListener('dragover', e => { e.preventDefault(); el.dropZone.classList.add('dragover'); });
el.dropZone.addEventListener('dragleave', () => el.dropZone.classList.remove('dragover'));
el.dropZone.addEventListener('drop', e => {
e.preventDefault(); el.dropZone.classList.remove('dragover');
if (e.dataTransfer.files[0]) handleZip(e.dataTransfer.files[0]);
});
el.downloadBtn.addEventListener('click', () => { StripESMUI.haptic(); downloadOutput(); });
el.copyBtn.addEventListener('click', () => { StripESMUI.haptic(); copyOutput(); });
el.sheetOverlay.addEventListener('click', () => { StripESMUI.haptic(); StripESMUI.hideSheet(); });
el.htmlSelect.addEventListener('change', () => {
const val = el.htmlSelect.value;
StripESMState.htmlFileName = val ? val.split('/').pop().replace(/\.html?$/i, '') : 'output';
runStripESM();
});
el.minifyOpt.addEventListener('change', () => { StripESMUI.haptic(); runStripESM(); });
document.querySelectorAll('input[name="format"]').forEach(r => {
r.addEventListener('change', () => { StripESMUI.haptic(); runStripESM(); });
});
}
async function handleZip(file) {
const myEpoch = ++StripESMState.epoch;
StripESMUI.setDownloadState(false, 'Loading ZIP…');
StripESMUI.el.options.style.display = 'none';
StripESMUI.hideSheet();
try {
await StripESMZip.loadZip(file);
if (myEpoch !== StripESMState.epoch) return;
StripESMState.htmlFiles = [...StripESMState.fileMap.keys()].filter(p => p.endsWith('.html') || p.endsWith('.htm'));
populateHtmlSelect();
StripESMUI.el.options.style.display = 'block';
StripESMUI.showBanner('Extracted ' + StripESMState.fileMap.size + ' files', 'success');
StripESMUI.el.fileList.style.display = 'block';
StripESMUI.el.fileListUl.innerHTML = '';
[...StripESMState.fileMap.keys()].slice(0, 10).forEach(p => {
const li = document.createElement('li'); li.textContent = p; StripESMUI.el.fileListUl.appendChild(li);
});
if (StripESMState.fileMap.size > 10) {
const li = document.createElement('li'); li.textContent = '...and ' + (StripESMState.fileMap.size - 10) + ' more';
StripESMUI.el.fileListUl.appendChild(li);
}
runStripESM();
} catch (e) {
if (myEpoch !== StripESMState.epoch) return;
StripESMUI.showBanner('Error: ' + e.message, 'error');
StripESMUI.setDownloadState(false, 'Preparing…');
}
}
function populateHtmlSelect() {
const el = StripESMUI.el;
el.htmlSelect.innerHTML = '';
if (StripESMState.htmlFiles.length === 0) {
const opt = document.createElement('option');
opt.value = ''; opt.textContent = 'No HTML files found';
el.htmlSelect.appendChild(opt);
StripESMState.htmlFileName = 'output';
return;
}
StripESMState.htmlFiles.forEach(p => {
const opt = document.createElement('option');
opt.value = p; opt.textContent = p;
if (p.endsWith('index.html') || p.endsWith('index.htm')) opt.selected = true;
el.htmlSelect.appendChild(opt);
});
const val = el.htmlSelect.value;
StripESMState.htmlFileName = val ? val.split('/').pop().replace(/\.html?$/i, '') : 'output';
}
async function runStripESM() {
if (!StripESMState.fileMap.size) return;
const myEpoch = ++StripESMState.epoch;
StripESMUI.setDownloadState(false, 'Stripping ESM…');
try {
const format = document.querySelector('input[name="format"]:checked').value;
const htmlPath = StripESMUI.el.htmlSelect.value;
if (!htmlPath) { StripESMUI.showBanner('No HTML entry point selected', 'warning'); return; }
const htmlText = StripESMState.fileMap.get(htmlPath).text;
const jsEntryMatch = htmlText.match(/<script[^>]*src=["']([^"']+\.m?js)["'][^>]*>/i);
const jsEntry = jsEntryMatch ? StripESMZip.resolvePath(StripESMZip.getBaseDir(htmlPath), jsEntryMatch[1]) : null;
const cssMatches = [...htmlText.matchAll(/<link[^>]*href=["']([^"']+\.css)["'][^>]*>/gi)];
let bundledCSS = '';
for (const cssMatch of cssMatches) {
const cssPath = StripESMZip.resolvePath(StripESMZip.getBaseDir(htmlPath), cssMatch[1]);
if (cssPath && StripESMState.fileMap.has(cssPath)) {
bundledCSS += await StripESMCSS.processCss(StripESMState.fileMap.get(cssPath).text, StripESMZip.getBaseDir(cssPath)) + '\n';
}
}
StripESMState.bundledCSS = bundledCSS;
if (jsEntry && StripESMState.fileMap.has(jsEntry)) {
  StripESMGraph.buildGraph(jsEntry);
  // ADD THESE TWO LINES RIGHT AFTER buildGraph:
  const allModulePaths = [...StripESMState.graph.nodes];
  StripESMState.commonPrefix = StripESMZip.computeCommonPrefix(allModulePaths);
  
  StripESMTransform.generateAll();
} else {
StripESMState.modules.clear();
StripESMState.bundledJS = '';
StripESMUI.showBanner('No JS entry found — outputting HTML only', 'warning');
}
const outputHTML = generateOutputHTML(htmlText, htmlPath, format);
if (myEpoch !== StripESMState.epoch) return;
StripESMState.outputHTML = outputHTML;
StripESMUI.el.output.value = outputHTML;
StripESMUI.showSheet();
StripESMUI.showBanner('Stripped successfully!', 'success');
StripESMUI.setDownloadState(true, format === 'zip' ? 'Download ZIP' : 'Download HTML');
} catch (e) {
if (myEpoch !== StripESMState.epoch) return;
StripESMUI.showBanner('Error: ' + e.message, 'error');
StripESMUI.setDownloadState(false, 'Preparing…');
}
}
function generateOutputHTML(originalHtml, htmlPath, format) {
let html = originalHtml;
// FIX: Remove type="module" from ALL scripts (not just external)
html = html.replace(/<script([^>]*)type=["']module["']([^>]*)>/gi, '<script$1$2>');
// FIX: Strip ALL external JS script tags cleanly (including closing tags, no strays)
html = html.replace(/<script[^>]*src=["'][^"']+\.m?js["'][^>]*>\s*<\/script>/gi, '');
// Also strip any remaining inline script tags that contain import/export (leftover modules)
html = html.replace(/<script[^>]*>[\s\S]*?(?:import|export)[\s\S]*?<\/script>/gi, '');
if (StripESMState.bundledJS) {
if (format === 'zip') {
const order = StripESMGraph.topologicalSort();
const scriptTags = order.map(p => '  <script src="' + StripESMZip.toOutputPath(p) + '"></script>').join('\n');
if (html.includes('</body>')) {
html = html.replace(/<\/body>/i, scriptTags + '\n</body>');
} else {
html += '\n' + scriptTags;
}
} else {
// Single mode: external scripts already stripped above
}
}
if (StripESMState.bundledCSS) {
if (format === 'zip') {
html = html.replace(/<link[^>]*rel=["']stylesheet["'][^>]*>/gi, '');
const cssTag = '  <link rel="stylesheet" href="' + StripESMZip.cssToOutputPath('style.css') + '">';
if (html.includes('</head>')) {
html = html.replace(/<\/head>/i, cssTag + '\n</head>');
} else {
html = cssTag + '\n' + html;
}
} else {
html = html.replace(/<link[^>]*rel=["']stylesheet["'][^>]*>/gi, '  <style>' + StripESMState.bundledCSS + '</style>');
}
}
return StripESMUI.minify(html);
}
async function downloadOutput() {
if (!StripESMState.outputHTML || !StripESMState.isReady) return;
const format = document.querySelector('input[name="format"]:checked').value;
const base = StripESMState.htmlFileName || 'output';
if (format === 'zip') {
const files = {};
files[base + '.html'] = StripESMState.outputHTML;
const order = StripESMGraph.topologicalSort();
for (const path of order) {
const mod = StripESMState.modules.get(path);
if (mod) {
// FIX: Use the pre-built IIFE from transform.js (no double wrapping)
files[StripESMZip.toOutputPath(path)] = mod.iife;
}
}
if (StripESMState.bundledCSS) files[StripESMZip.cssToOutputPath('style.css')] = StripESMState.bundledCSS;
const blob = await StripESMZip.generateZip(files);
triggerDownload(URL.createObjectURL(blob), base + '-stripesm.zip');
StripESMUI.showBanner('Downloaded ZIP', 'success');
} else {
let single = StripESMState.outputHTML;
if (StripESMState.bundledJS) {
const inlineScript = '  <script>' + StripESMState.bundledJS + '</script>';
if (single.includes('</body>')) {
single = single.replace(/<\/body>/i, inlineScript + '\n</body>');
} else {
single += '\n' + inlineScript;
}
}
const blob = new Blob([single], { type: 'text/html' });
triggerDownload(URL.createObjectURL(blob), base + '-standalone.html');
StripESMUI.showBanner('Downloaded HTML', 'success');
}
}
function copyOutput() {
navigator.clipboard.writeText(StripESMUI.el.output.value).then(() => StripESMUI.showBanner('Copied!', 'success'));
}
function triggerDownload(url, filename) {
const a = document.createElement('a');
a.href = url; a.download = filename;
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
URL.revokeObjectURL(url);
}
})();