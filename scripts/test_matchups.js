// Run: node scripts/test_matchups.js (needs the built calc: cd calc && npx tsc -p .)
// Checks bestHit, which the Matchups marks in index_randoms_controls.js are built from.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const calc = require("../calc/dist");
const gen = calc.Generations.get(8);
const src = fs.readFileSync(path.join(__dirname, "..", "src", "js", "index_randoms_controls.js"), "utf8");
const bestHit = new Function("calc", "gen", src.match(/^function bestHit[\s\S]*?\n}\n/m)[0] + "return bestHit;")(calc, gen);

const field = new calc.Field();
const mon = (name, level, moves, curHP) => new calc.Pokemon(gen, name, {level, moves: moves.map(m => new calc.Move(gen, m)), curHP});

// a sure OHKO, picking the strongest of several moves
let h = bestHit(mon("Garchomp", 100, ["Splash", "Earthquake", "Dragon Claw"]), mon("Magikarp", 5, ["Splash"]), field);
assert.strictEqual(h.move, "Earthquake");
assert(h.sure && h.might && !h.no3HKO && h.hi >= 100);

// a weak hit: no OHKO and no 3HKO, so a wall if the other side hits harder
h = bestHit(mon("Magikarp", 5, ["Tackle"]), mon("Shuckle", 100, ["Splash"]), field);
assert(!h.sure && !h.might && h.no3HKO && h.hi < 34);

// the OHKO checks use current HP, the % stays of max HP like the results board
const atk = mon("Lucario", 50, ["Close Combat"]);
const full = mon("Snorlax", 50, ["Splash"]);
const [lo, hi] = calc.calculate(gen, atk, full, atk.moves[0], field).range();
h = bestHit(atk, mon("Snorlax", 50, ["Splash"], Math.floor((lo + hi) / 2)), field);
assert(!h.sure && h.might);
assert.strictEqual(h.hi, Math.floor(hi * 1000 / full.maxHP()) / 10);
assert(bestHit(atk, mon("Snorlax", 50, ["Splash"], lo), field).sure);

// no moves that do damage
h = bestHit(mon("Magikarp", 5, ["Splash"]), full, field);
assert(!h.sure && !h.might && h.no3HKO && h.hi === 0 && h.move === "(No Move)");
console.log("matchups: ok");
