const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...rest) {
  return resolve.call(this, name.startsWith("@/") ? path.join(__dirname, "..", name.slice(2)) : name, ...rest);
};
require.extensions[".ts"] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText, file);
const archive = require("../data/daily-puzzles.json");
const { getDailyPuzzle } = require("../lib/puzzles");
const { dailyAttemptKey } = require("../lib/daily-attempt");
const { parseScoreShare, scoreSharePath, scoreSearchParams } = require("../lib/share-score");
const ids = require("../data/boundary-ids.json");
for (const [day, original] of Object.entries(archive)) {
  const at = new Date(day + "T18:00:00Z");
  const levels = ["easy", "medium", "hard"];
  const puzzles = levels.map(level => getDailyPuzzle(at, level));
  assert.deepEqual(puzzles[1], { ...original, puzzleDate: day });
  assert.equal(new Set(puzzles.flatMap(p => p.rounds.map(r => r.answer))).size, 15);
  const keys = levels.map(level => dailyAttemptKey(day, original.puzzleNumber, level));
  assert.equal(new Set(keys).size, 3);
  assert.equal(keys[1], "tapdatmap:daily:v1:" + day + ":" + original.puzzleNumber);
  for (const [i, puzzle] of puzzles.entries()) {
    assert.equal(new Set(puzzle.rounds.map(r => r.id)).size, 5);
    if (i===0) assert.deepEqual(puzzle.rounds.map(r=>r.type), ["state","city","city","landmark","landmark"]);
    for (const r of puzzle.rounds) {
      if (i===2) {
        const name = r.answer.split(",")[0].replace(/^The /i, "");
        assert.ok(!r.clue.toLowerCase().includes(name.toLowerCase()), r.answer + " is given away by its clue");
      }
      if (i===0) {
        assert(r.clue.startsWith("Find "));
        if(r.type!=="landmark") assert(ids[(r.type==="state"?"state:":"place:")+r.answer]);
      }
      if (i===2) assert.equal(r.type,"landmark");
    }
    const share=new URL(scoreSharePath(puzzle.rounds.map(()=>({distanceMiles:8})),day,puzzle.title,2,levels[i]),"https://www.tapdatmap.com");
    const parsed=parseScoreShare(scoreSearchParams(Object.fromEntries(share.searchParams)));
    assert.equal(parsed.totalScore,4920);
    assert.equal(parsed.attempt,2);
    assert.equal(parsed.title.toLowerCase(), "daily challenge · "+levels[i]);
    assert.equal(share.searchParams.get("p"), String(original.puzzleNumber));
  }
}
console.log("Every archived date: five distinct targets per level, no answer repeats within a day, Medium unchanged, independent saves and level-labeled scorecards.");

const dec13Hard = getDailyPuzzle(new Date("2026-12-13T18:00:00Z"), "hard");
const sign = dec13Hard.rounds.find(r => r.answer.startsWith("Hollywood Sign"));
assert(sign && !/Hollywood|Los Angeles/i.test(sign.clue));
