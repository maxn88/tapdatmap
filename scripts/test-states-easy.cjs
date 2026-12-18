const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (mod, path) => mod._compile(ts.transpileModule(
  fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }
).outputText, path);
const quiz = require('../data/quizzes/states-easy.json');
const globe = JSON.parse(fs.readFileSync(require("node:path").join(__dirname, "../public/states-outline.geojson"), "utf8"));
const outlines = require('../public/map-outline.json');
const boundaryIds = require('../data/boundary-ids.json');
const { scoreBoundary } = require('../lib/boundaries');
assert.equal(quiz.id, 'states-easy');
assert.equal(quiz.rounds.length, 50);
assert.equal(new Set(quiz.rounds.map(r => r.answer)).size, 50);
for (const row of quiz.rounds) {
  assert.equal(row.type, 'state');
  assert.ok(row.clue.startsWith(`Tap ${row.answer}, `));
  assert.ok(row.clue.endsWith(".") && !/[.!?]\s+[A-Z]/.test(row.clue.replaceAll("U.S.", "US").replaceAll("St.", "Saint")), row.clue);
  const id = boundaryIds[`state:${row.answer}`];
  assert.ok(outlines[id]?.length, row.answer);
  const geom = require(`../public/boundaries/${id}.json`);
  assert.ok(geom.coordinates.length, row.answer);
}
assert.deepEqual(new Set(Object.keys(outlines)), new Set(quiz.rounds.map(row => boundaryIds[`state:${row.answer}`])));
assert.equal(globe.features.length, 50);
assert.deepEqual(new Set(globe.features.map(f => f.id)), new Set(Object.keys(outlines)));
assert.ok(globe.features.every(f => f.geometry.type === "MultiLineString" && f.geometry.coordinates.length));
const wyoming = require('../public/boundaries/56.json');
assert.equal(scoreBoundary(43, -107.5, wyoming).score, 1000);
assert.equal(scoreBoundary(42.86, -106.31, wyoming).score, 1000);
assert.equal(scoreBoundary(40.59, -105.07, wyoming).hitBoundary, false);
console.log('PASS: 50 named prompts, 50 displayed outlines, 50 scoring boundaries, Wyoming hit and miss.');
