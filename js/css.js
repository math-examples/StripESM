(function() {
'use strict';
async function processCss(cssText, baseDir) {
let css = cssText;
// Inline @import (supports url() form too)
const importRe = /@import\s*(?:url\(['"]?([^'")]+)['"]?\)|['"]([^'"]+)['"])\s*;?/g;
let m;
while ((m = importRe.exec(css)) !== null) {
const importSrc = m[1] || m[2];
const importPath = StripESMZip.resolvePath(baseDir, importSrc);
if (importPath && StripESMState.fileMap.has(importPath)) {
const imported = await processCss(StripESMState.fileMap.get(importPath).text, StripESMZip.getBaseDir(importPath));
css = css.replace(m[0], imported);
}
}
// Convert url() to base64 data URIs
const urlRe = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
while ((m = urlRe.exec(css)) !== null) {
if (m[1].startsWith('data:') || m[1].startsWith('http')) continue;
const assetPath = StripESMZip.resolvePath(baseDir, m[1]);
if (assetPath && StripESMState.fileMap.has(assetPath)) {
const ext = assetPath.split('.').pop().toLowerCase();
const mimeMap = {
'svg': 'image/svg+xml', 'png': 'image/png', 'jpg': 'image/jpeg',
'jpeg': 'image/jpeg', 'gif': 'image/gif', 'webp': 'image/webp',
'woff': 'font/woff', 'woff2': 'font/woff2', 'ttf': 'font/ttf'
};
const mime = mimeMap[ext] || 'application/octet-stream';
const content = await StripESMState.fileMap.get(assetPath).blob.async('base64');
css = css.replace(m[0], 'url(data:' + mime + ';base64,' + content + ')');
}
}
return css;
}
window.StripESMCSS = { processCss };
})();