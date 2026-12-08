(function() {
'use strict';
function sanitizePath(path) {
return path.replace(/\.\.[\/\\]/g, '').replace(/^[\\\/]+/, '');
}
function resolvePath(baseDir, src) {
if (!src) return null;
if (src.startsWith('/')) src = src.slice(1);
if (src.startsWith('./')) src = src.slice(2);
if (src.startsWith('../')) {
const parts = baseDir ? baseDir.split('/').filter(Boolean) : [];
while (src.startsWith('../')) {
src = src.slice(3);
if (parts.length) parts.pop();
}
return parts.concat(src.split('/').filter(Boolean)).join('/');
}
const baseParts = baseDir ? baseDir.split('/').filter(Boolean) : [];
return baseParts.concat(src.split('/').filter(Boolean)).join('/');
}
function getBaseDir(path) {
return path.split('/').slice(0, -1).join('/');
}
function toOutputPath(originalPath) {
const parts = originalPath.split('/');
const filename = parts.pop();
const subdir = parts.length ? parts.join('/') + '/' : '';
return StripESMConfig.JS_DIR + '/' + subdir + filename;
}
function cssToOutputPath(filename) {
return StripESMConfig.CSS_DIR + '/' + filename;
}
async function loadZip(file) {
const zip = await JSZip.loadAsync(file);
StripESMState.fileMap.clear();
for (const [path, fileObj] of Object.entries(zip.files)) {
if (!fileObj.dir) {
const safePath = sanitizePath(path);
const text = await fileObj.async('string');
StripESMState.fileMap.set(safePath, { text: text, blob: fileObj });
}
}
}
async function generateZip(files) {
const zip = new JSZip();
for (const [path, content] of Object.entries(files)) {
zip.file(sanitizePath(path), content);
}
return await zip.generateAsync({ type: 'blob' });
}
window.StripESMZip = { loadZip, generateZip, resolvePath, getBaseDir, toOutputPath, cssToOutputPath };
})();