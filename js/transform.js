/* ===== js/transform.js ===== */
(function() {
'use strict';
function transformModule(path) {
const code = StripESMState.fileMap.get(path).text;
const imports = StripESMParser.parseImports(code);
const exports = StripESMParser.parseExports(code);
// Remove import/export declarations
let cleanCode = code
.replace(/import\s*\{[\s\S]*?\}\s*from\s*['"][^'"]+['"]\s*;?/g, '')
.replace(/import\s+[A-Za-z_$][\w$]*\s+from\s*['"][^'"]+['"]\s*;?/g, '')
.replace(/import\s*\*\s*as\s+[A-Za-z_$][\w$]*\s+from\s*['"][^'"]+['"]\s*;?/g, '')
.replace(/import\s*['"][^'"]+['"]\s*;?/g, '')
.replace(/export\s+((?:async\s+)?(?:function|class)|const|let|var)\s+/g, '$1 ')
.replace(/export\s*\{[^}]*\}\s*;?/g, '')
.replace(/export\s+default\s+/g, '');
// Prepend import variable declarations
let prefix = '';
imports.forEach(imp => {
const resolvedPath = StripESMZip.resolvePath(StripESMZip.getBaseDir(path), imp.source);
if (!resolvedPath) return;
const key = StripESMZip.toOutputPath(resolvedPath).replace(/\.m?js$/, '');
if (imp.type === 'named') {
imp.specs.forEach(s => { prefix += 'var ' + s.local + ' = window.' + StripESMConfig.GLOBAL_NS + '[\'' + key + '\'].' + s.imported + ';\n'; });
} else if (imp.type === 'default') {
prefix += 'var ' + imp.local + ' = window.' + StripESMConfig.GLOBAL_NS + '[\'' + key + '\'].default;\n';
} else if (imp.type === 'namespace') {
prefix += 'var ' + imp.local + ' = window.' + StripESMConfig.GLOBAL_NS + '[\'' + key + '\'];\n';
} else if (imp.type === 'side-effect') {
prefix += 'window.' + StripESMConfig.GLOBAL_NS + '[\'' + key + '\'];\n';
}
});
// Append return object for exports
let suffix = '';
if (exports.named.length || exports.defaults.length) {
suffix = '\nreturn { ';
const rets = [];
exports.named.forEach(n => rets.push(n + ': ' + n));
exports.defaults.forEach(d => rets.push('default: ' + d));
suffix += rets.join(', ') + ' };';
}
return prefix + cleanCode + suffix;
}
function generateAll() {
StripESMState.modules.clear();
const order = StripESMGraph.topologicalSort();
order.forEach(path => {
StripESMState.modules.set(path, { cleanCode: transformModule(path) });
});
let bundled = '';
order.forEach(path => {
const mod = StripESMState.modules.get(path);
const key = StripESMZip.toOutputPath(path).replace(/\.m?js$/, '');
bundled += '(function(){\nwindow.' + StripESMConfig.GLOBAL_NS + ' = window.' + StripESMConfig.GLOBAL_NS + ' || {};\nwindow.' + StripESMConfig.GLOBAL_NS + '[\'' + key + '\'] = (function() {\n' + mod.cleanCode + '\n})();\n})();\n';
});
StripESMState.bundledJS = bundled;
}
window.StripESMTransform = { generateAll };
})();