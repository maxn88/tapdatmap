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
assert.ok(globe.features.every(f => ['Polygon','MultiPolygon'].includes(f.geometry.type) && f.geometry.coordinates.length && f.id === f.properties.fips));
const {booleanPointInPolygon}=require('@turf/turf');
const michigan=globe.features.find(f=>f.id==='26');
const lakeMichigan=[-86.8,44.0], lakeSuperior=[-87.6,47.3];
for (const p of [lakeMichigan,lakeSuperior]) {
  assert.equal(booleanPointInPolygon(p,michigan),false,'Great Lakes water should not glow green');
}
for (const p of [[-84.25,44.3],[-87.4,46.4]]) {
  assert.equal(booleanPointInPolygon(p,michigan),true,'Both Michigan peninsulas should be highlighted');
}
assert.equal(scoreBoundary(lakeMichigan[1],lakeMichigan[0],require('../public/boundaries/26.json')).score,1000,'Display-only coastline must not change legal-boundary scoring');
const wyoming = require('../public/boundaries/56.json');
assert.equal(scoreBoundary(43, -107.5, wyoming).score, 1000);
assert.equal(scoreBoundary(42.86, -106.31, wyoming).score, 1000);
assert.equal(scoreBoundary(40.59, -105.07, wyoming).hitBoundary, false);
console.log('PASS: 50 named prompts, 50 displayed outlines, 50 scoring boundaries, Wyoming hit and miss.');

const {parseScoreShare,scoreSearchParams,scoreSharePath,shareQuiz}=require('../lib/share-score');
const testRows=[0,3,200,500,704].map(distanceMiles=>({distanceMiles}));
for(const [id,title] of [['states-easy','States · Easy'],['states','States · Standard'],['national-parks','National Parks'],['state-capitals','State Capitals'],['monuments','Monuments'],['universities','Universities']]){
  const path=scoreSharePath(testRows,undefined,'Ignored display copy',undefined,undefined,id);
  const params=new URL(path,'https://www.tapdatmap.com').searchParams;
  const parsed=parseScoreShare(scoreSearchParams(Object.fromEntries(params)));
  assert.equal(parsed.title,title);
  assert.deepEqual(parsed.tiles.map(t=>t.distanceMiles),[0,3,200,500,704]);
  assert.match(shareQuiz(id).href,/^\/quiz\//);
}
assert.equal(parseScoreShare(new URLSearchParams('v=2&d=2026-12-18&m=0&q=made-up')),null);
assert.equal(parseScoreShare(new URLSearchParams('v=2&d=2026-12-18&m=0')).title,'Quiz');
assert.equal(parseScoreShare(new URLSearchParams('v=2&d=2026-12-18&m=0&p=12&l=easy')).title,'Daily Challenge · Easy');
console.log('PASS: shared quiz titles and destinations, old scorecards, Daily level labels.');
const {directScoreSharePath,sharedRoundIds,scorePlayPath}=require('../lib/share-score');
const direct=new URL(directScoreSharePath(testRows,undefined,'States · Easy',undefined,undefined,'states-easy',[22,50,4,18,8]),'https://www.tapdatmap.com');
assert.equal(direct.pathname,'/quiz/states');
assert.equal(direct.searchParams.get('level'),'easy');
assert.equal(direct.searchParams.get('q'),'states-easy');
assert.deepEqual(sharedRoundIds(direct.searchParams.get('r')),[22,50,4,18,8]);
assert.equal(sharedRoundIds('2,2,3,4,5'),undefined);
assert.equal(parseScoreShare(scoreSearchParams(Object.fromEntries(direct.searchParams))).title,'States · Easy');
const daily=new URL(directScoreSharePath(testRows,'2026-12-12','Puzzle #112',2,'hard'),'https://www.tapdatmap.com');
assert.equal(daily.pathname,'/');
assert.equal(daily.searchParams.get('level'),'hard');
assert.equal(daily.searchParams.get('p'),'112');
assert.equal(daily.searchParams.get('d'),'2026-12-12');
assert.equal(parseScoreShare(daily.searchParams).attempt,2);
assert.match(scorePlayPath(new URLSearchParams('d=2026-12-18&m=0&q=states-easy')),/^\/quiz\/states\?level=easy&/);
console.log('PASS: direct playable links retain exact round IDs or Daily date and level.');
const {zoomRounds}=require('../lib/zoom-rounds');
const {zoomScoreSharePath}=require('../lib/share-score');
const {tileCaption}=require('../lib/score-image');
assert.equal(zoomRounds.length,5);
for (const r of zoomRounds) {
  assert.equal(new Set(r.choices).size,4);
  assert.ok(r.choices.includes(r.answer));
  assert.ok(!r.clue.toLowerCase().includes(r.answer.toLowerCase()));
}
const zoom=new URL(zoomScoreSharePath([true,false,true,true,false]),'https://www.tapdatmap.com');
assert.equal(zoom.pathname,'/quiz/zoom-in');
assert.equal(zoom.searchParams.has('m'),false);
const zoomCard=parseScoreShare(scoreSearchParams(Object.fromEntries(zoom.searchParams)));
assert.equal(zoomCard.totalScore,3000);
assert.deepEqual(zoomCard.tiles.map(tileCaption),['Correct','Missed','Correct','Correct','Missed']);
assert.equal(parseScoreShare(new URLSearchParams('q=zoom-in&d=2026-12-18&c=111110')),null);
console.log('PASS: Zoom In has four distinct options per round and result-only score tiles.');
