// Run: node scripts/test_save_bag.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ctx = {};
vm.createContext(ctx);
for (const f of ["src/js/data/rnb_tables.js", "src/js/save_import.js"]) {
	vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), ctx);
}

// A save with sectors 0-13 (sector n holds block n), no Pokémon (so nothing held), and item slots written into SaveBlock 1 (blocks 1-4).
const bytes = new Uint8Array(14 * 0x1000);
const view = new DataView(bytes.buffer);
for (let n = 0; n < 14; n++) {
	view.setUint16(n * 0x1000 + 0xFF4, n, true);
	view.setUint32(n * 0x1000 + 0xFF8, 0x8012025, true);
	view.setUint32(n * 0x1000 + 0xFFC, 1, true);
}
function slot(offset, id) {
	const at = (1 + Math.floor(offset / 0xF80)) * 0x1000 + offset % 0xF80;
	view.setUint16(at, id, true);
	view.setUint16(at + 2, 0x1234, true); // encrypted count, ignored
}
slot(0x4E4, 479); // Life Orb in the last PC item slot: not the bag
slot(0x4E8, 425); // Silk Scarf, first bag slot
slot(0x4EC, 28); // Potion, which RNB_ITEMS calls "Poke Ball"
slot(0x7A4, 1); // a real Poke Ball
slot(0x900, 520); // Oran Berry
slot(0xD50, 472); // Leftovers, last bag slot
slot(0xD54, 503); // Assault Vest just past the bag

const save = vm.runInContext("parseSave", ctx)(bytes);
assert.strictEqual(JSON.stringify(save.owned), JSON.stringify(["Silk Scarf", "Poke Ball", "Oran Berry", "Leftovers"]));
assert.strictEqual(vm.runInContext("saveToShowdownText", ctx)(save), "");
// held items use the same names: Exp. Share (id 461) is not a Poke Ball
assert.strictEqual(vm.runInContext("saveImportItemName", ctx)(461), null);
assert.strictEqual(vm.runInContext("saveImportItemName", ctx)(472), "Leftovers");
console.log("save bag: ok");
