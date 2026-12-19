/* ===== js/zip.js ===== */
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

/**
 * Compute the longest common directory prefix across all given paths.
 * Returns a string like "js/" or "1/js/" or "" if no common prefix.
 */
function computeCommonPrefix(paths) {
  if (!paths || paths.length === 0) return '';
  // Get directory parts only (exclude filename)
  const dirArrays = paths.map(p => {
    const parts = p.split('/').filter(Boolean);
    return parts.slice(0, -1);
  }).filter(arr => arr.length > 0);
  if (dirArrays.length === 0) return '';
  // Start with first directory's parts
  let common = dirArrays[0];
  for (let i = 1; i < dirArrays.length; i++) {
    let j = 0;
    while (j < common.length && j < dirArrays[i].length && common[j] === dirArrays[i][j]) j++;
    common = common.slice(0, j);
  }
  return common.length ? common.join('/') + '/' : '';
}

/**
 * Convert an original path to the output JS path.
 * Uses StripESMState.commonPrefix (set before generation) to strip shared root.
 * Then prepends js/.
 */
function toOutputPath(originalPath) {
  let relative = originalPath;
  // Strip the common prefix if one was computed
  if (StripESMState.commonPrefix) {
    const prefix = StripESMState.commonPrefix;
    if (relative.startsWith(prefix)) {
      relative = relative.slice(prefix.length);
    }
  }
  // Safety: if after stripping, path still starts with JS_DIR + '/', strip that too
  // This handles cases where common prefix didn't include the js folder
  if (relative.startsWith(StripESMConfig.JS_DIR + '/')) {
    relative = relative.slice(StripESMConfig.JS_DIR.length + 1);
  }
  // Ensure no leading slashes
  relative = relative.replace(/^\/+/, '');
  return StripESMConfig.JS_DIR + '/' + relative;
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

window.StripESMZip = { loadZip, generateZip, resolvePath, getBaseDir, toOutputPath, cssToOutputPath, computeCommonPrefix };
})();