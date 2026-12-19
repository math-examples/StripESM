/* ===== js/parser.js ===== */
(function() {
'use strict';
function stripComments(code) {
return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^\\])(\/\/.*$)/gm, '$1');
}
function parseImports(code) {
const imports = [];
const stripped = stripComments(code);
// import { a, b as c } from './x.js' (multiline supported)
const namedRe = /import\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g;
let m;
while ((m = namedRe.exec(stripped)) !== null) {
const specs = m[1].split(',').map(s => {
if (!s.trim()) return null;
const parts = s.trim().split(/\s+as\s+/);
return { imported: parts[0].trim(), local: parts[1] ? parts[1].trim() : parts[0].trim() };
}).filter(Boolean);
if (specs.length) imports.push({ type: 'named', specs: specs, source: m[2] });
}
// import defaultExport from './x.js'
const defaultRe = /import\s+([A-Za-z_$][\w$]*)\s+from\s*['"]([^'"]+)['"]/g;
while ((m = defaultRe.exec(stripped)) !== null) {
imports.push({ type: 'default', local: m[1], source: m[2] });
}
// import * as ns from './x.js'
const nsRe = /import\s*\*\s*as\s+([A-Za-z_$][\w$]*)\s+from\s*['"]([^'"]+)['"]/g;
while ((m = nsRe.exec(stripped)) !== null) {
imports.push({ type: 'namespace', local: m[1], source: m[2] });
}
// import './side-effect.js'
const sideRe = /import\s*['"]([^'"]+)['"]/g;
while ((m = sideRe.exec(stripped)) !== null) {
const beforeIdx = stripped.lastIndexOf('import', m.index);
const segment = stripped.substring(beforeIdx, m.index + m[0].length);
if (!segment.includes('from') && !segment.includes('*') && !segment.includes('{')) {
imports.push({ type: 'side-effect', source: m[1] });
}
}
return imports;
}
function parseExports(code) {
const exports = { named: [], defaults: [] };
const stripped = stripComments(code);
// export const x = 1 / export function f() {} / export class C {} / export async function f() {}
const declRe = /export\s+((?:async\s+)?(?:function|class)|const|let|var)\s+([A-Za-z_$][\w$]*)/g;
let m;
while ((m = declRe.exec(stripped)) !== null) exports.named.push(m[2]);
// export { a, b as c }
const listRe = /export\s*\{([^}]+)\}/g;
while ((m = listRe.exec(stripped)) !== null) {
m[1].split(',').forEach(s => {
if (!s.trim()) return;
const parts = s.trim().split(/\s+as\s+/);
exports.named.push(parts[0].trim());
});
}
// export default expr / function / class
const defaultRe = /export\s+default\s+([\s\S]*?)(?:;|$)/g;
while ((m = defaultRe.exec(stripped)) !== null) {
const expr = m[1].trim();
const fnMatch = expr.match(/^(?:async\s+)?(?:function|class)\s+([A-Za-z_$][\w$]*)/);
const varMatch = expr.match(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)/);
if (fnMatch) exports.defaults.push(fnMatch[1]);
else if (varMatch) exports.defaults.push(varMatch[1]);
else exports.defaults.push(expr);
}
return exports;
}
window.StripESMParser = { parseImports, parseExports };
})();