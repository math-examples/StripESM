(function() {
'use strict';
function buildGraph(entryPath) {
StripESMState.graph = { nodes: new Set(), edges: [] };
const visited = new Set();
function walk(path) {
if (visited.has(path)) return;
visited.add(path);
StripESMState.graph.nodes.add(path);
if (!StripESMState.fileMap.has(path)) return;
const code = StripESMState.fileMap.get(path).text;
const imports = StripESMParser.parseImports(code);
imports.forEach(imp => {
const resolved = StripESMZip.resolvePath(StripESMZip.getBaseDir(path), imp.source);
if (resolved && StripESMState.fileMap.has(resolved)) {
StripESMState.graph.edges.push({ from: path, to: resolved });
walk(resolved);
}
});
}
walk(entryPath);
}
function topologicalSort() {
const { nodes, edges } = StripESMState.graph;
const inDegree = {};
nodes.forEach(n => inDegree[n] = 0);
edges.forEach(e => { if (inDegree[e.to] !== undefined) inDegree[e.to]++; });
const queue = [];
nodes.forEach(n => { if (inDegree[n] === 0) queue.push(n); });
const sorted = [];
while (queue.length) {
const curr = queue.shift();
sorted.push(curr);
edges.filter(e => e.from === curr).forEach(e => {
if (inDegree[e.to] !== undefined) {
inDegree[e.to]--;
if (inDegree[e.to] === 0) queue.push(e.to);
}
});
}
return [...new Set(sorted)];
}
window.StripESMGraph = { buildGraph, topologicalSort };
})();