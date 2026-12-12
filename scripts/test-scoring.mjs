import assert from "node:assert/strict";
import { calculateRoundScore, maxPossibleScore, scoreHue, scoreLabel } from "../lib/scoring.ts";
import { distanceMiles } from "../lib/geo.ts";

for (const [miles,points] of [[0,1000],[.01,999],[50,900],[100,800],[250,500],[499.99,1],[500,0],[900,0]]) {
  assert.equal(calculateRoundScore(miles),points);
}
assert.equal(maxPossibleScore(5),5000);
assert.equal(maxPossibleScore(3),3000);
assert.equal(scoreLabel(4999,5),"Excellent");
assert.equal(scoreLabel(5000,5),"Perfect!");
assert.equal(distanceMiles(32.3,-90.1,32.3,-90.1),0);
assert.equal(calculateRoundScore(distanceMiles(32.3,-90.1,35.1,-90.1)),613);
for(let n=1;n<=1000;n++)assert.ok(scoreHue(n)>=scoreHue(n-1));
console.log("Round scoring, equal worth, exact endpoints, landmark distance, and share colors passed.");
