(function() {
'use strict';
const el = {};
function cacheEls() {
const ids = ['dropZone','zipInput','progressWrap','progressFill','progressText',
'options','fileList','fileListUl','outputSheet','sheetOverlay',
'outputSection','output','selectZipBtn','downloadBtn',
'downloadBtnText','copyBtn','htmlSelect','minifyOpt','banner'];
ids.forEach(id => { el[id] = document.getElementById(id); });
}
function showBanner(msg, type) {
const banner = el.banner;
if (!banner) return;
banner.textContent = msg;
banner.className = 'banner show ' + (type || 'success');
if (banner._timeout) clearTimeout(banner._timeout);
banner._timeout = setTimeout(() => { banner.classList.remove('show'); }, 3000);
}
function showSheet() {
el.outputSheet.classList.add('open');
el.sheetOverlay.classList.add('open');
}
function hideSheet() {
el.outputSheet.classList.remove('open');
el.sheetOverlay.classList.remove('open');
}
function setProgress(pct, text) {
el.progressFill.style.width = pct + '%';
el.progressText.textContent = text || pct + '%';
}
function setDownloadState(ready, text) {
StripESMState.isReady = ready;
if (ready && StripESMState.outputHTML) {
el.downloadBtn.disabled = false;
el.downloadBtnText.textContent = text || 'Download';
} else {
el.downloadBtn.disabled = true;
el.downloadBtnText.textContent = text || 'Preparing…';
}
}
function minify(str) {
if (!el.minifyOpt.checked) return str;
// Only collapse whitespace between tags, preserve inline content
return str.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
}
function haptic() {
if (navigator.vibrate) navigator.vibrate(10);
}
window.StripESMUI = { el, cacheEls, showBanner, showSheet, hideSheet, setProgress, setDownloadState, minify, haptic };
})();