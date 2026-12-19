/* ===== js/state.js ===== */
(function() {
'use strict';
window.StripESMState = {
  fileMap: new Map(),
  modules: new Map(),
  graph: { nodes: new Set(), edges: [] },
  htmlFiles: [],
  htmlFileName: 'output',
  bundledCSS: '',
  bundledJS: '',
  outputHTML: '',
  isReady: false,
  epoch: 0,
  commonPrefix: ''  // ← ADD THIS
};
window.StripESMConfig = {
  GLOBAL_NS: '__stripesm',
  JS_DIR: 'js',
  CSS_DIR: 'css'
};
})();