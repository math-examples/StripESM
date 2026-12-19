/* ===== js/graph.js ===== */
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
// FIX: Edge from dependency -> dependent
// This ensures the dependency (resolved) gets in-degree 0 and is sorted FIRST
StripESMState.graph.edges.push({ from: resolved, to: path });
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
// Count incoming edges (how many dependencies point to this node)
edges.forEach(e => { if (inDegree[e.to] !== undefined) inDegree[e.to]++; });
const queue = [];
nodes.forEach(n => { if (inDegree[n] === 0) queue.push(n); });
const sorted = [];
while (queue.length) {
const curr = queue.shift();
sorted.push(curr);
// For each edge from curr to a dependent, decrement that dependent's in-degree
edges.filter(e => e.from === curr).forEach(e => {
if (inDegree[e.to] !== undefined) {
inDegree[e.to]--;
if (inDegree[e.to] === 0) queue.push(e.to);
}
});
}
// Fallback: if cycles exist, append remaining nodes so nothing is lost
nodes.forEach(n => { if (!sorted.includes(n)) sorted.push(n); });
return sorted;
}
window.StripESMGraph = { buildGraph, topologicalSort };
})();