/* eslint-env jest */
/* eslint-disable max-len, jest/valid-title */

// Golden-master tests for the Run & Bun damage calc and AI move choice (ai.ts).
// The snapshot records what the code outputs today; nothing here claims those numbers are right.
// A failure means behaviour changed. If you meant to change it, read the snapshot diff, then update with
//   node node_modules/jest/bin/jest.js ai.golden -u

import * as I from '../data/interface';
import {calculate, Field, Move, Pokemon} from '../index';
import {generateMoveDist} from '../ai';
import {State} from '../state';

const gen = 8;

interface MonSet {
  species: string;
  level?: number;
  ability: string;
  item: string;
  nature: string;
  moves: string[];
  ivs?: {[legacyStat: string]: number};
}

// Copied from SETDEX_SS in src/js/data/sets/gen8.js, so fixing a trainer set there doesn't break these tests.
const TRAINERS: (MonSet & {trainer: string})[] = [
  {species: 'Toxicroak', trainer: 'Twins Miu And Yuki', level: 95, ability: 'Poison Touch', item: 'White Herb', nature: 'Jolly', moves: ['Close Combat', 'Poison Jab', 'Knock Off', 'Fake Out']},
  {species: 'Hitmontop', trainer: 'Battle Girl Cyndy', level: 51, ability: 'Technician', item: 'Life Orb', nature: 'Adamant', moves: ['Mach Punch', 'Bullet Punch', 'Fake Out', 'Triple Axel']},
  {species: 'Zoroark', trainer: 'Ninja Boy Jack', level: 95, ability: 'Illusion', item: 'Life Orb', nature: 'Jolly', moves: ['Sucker Punch', 'Knock Off', 'Low Kick', 'Swords Dance']},
  {species: 'Hatterene', trainer: 'Psychic Blake & Samantha', level: 85, ability: 'Magic Bounce', item: 'Fairy Gem', nature: 'Modest', moves: ['Psychic', 'Dazzling Gleam', 'Protect', 'Trick Room'], ivs: {sp: 1}},
  {species: 'Solrock', trainer: 'Hiker Brice', level: 52, ability: 'Levitate', item: 'Room Service', nature: 'Brave', moves: ['Stone Edge', 'Earthquake', 'Acrobatics', 'Trick Room'], ivs: {sp: 0}},
  {species: 'Lucario-Mega', trainer: 'Expert Timothy', level: 98, ability: 'Adaptability', item: 'Lucarionite', nature: 'Timid', moves: ['Close Combat', 'Bullet Punch', 'Crunch', 'Swords Dance']},
  {species: 'Gyarados-Mega', trainer: 'Expert Mollie & Conor', level: 90, ability: 'Mold Breaker', item: 'Gyaradosite', nature: 'Jolly', moves: ['Crunch', 'Waterfall', 'Dragon Dance', 'Protect']},
  {species: 'Azelf', trainer: 'Leader Tate', level: 84, ability: 'Levitate', item: 'Focus Sash', nature: 'Naive', moves: ['Future Sight', 'Explosion', 'Knock Off', 'Stealth Rock']},
  {species: 'Arcanine', trainer: 'Breeder Corgi', level: 27, ability: 'Intimidate', item: 'Sitrus Berry', nature: 'Jolly', moves: ['Flare Blitz', 'Wild Charge', 'Extreme Speed', 'Will-O-Wisp']},
  {species: 'Banette-Mega', trainer: 'Fisherman Roger & Koji', level: 90, ability: 'Prankster', item: 'Banettite', nature: 'Jolly', moves: ['Shadow Claw', 'Foul Play', 'Swagger', 'Thunder Wave']},
  {species: 'Amoonguss', trainer: 'Parasol Lady Clarissa', level: 67, ability: 'Effect Spore', item: 'Black Sludge', nature: 'Bold', moves: ['Energy Ball', 'Sludge Bomb', 'Foul Play', 'Spore']},
  {species: 'Kingdra', trainer: 'Fisherman Dale', level: 33, ability: 'Swift Swim', item: 'Normal Gem', nature: 'Lonely', moves: ['Waterfall', 'Breaking Swipe', 'Double-Edge', 'Rain Dance']},
  {species: 'Azumarill', trainer: 'Swimmer♂ Cranberry', level: 81, ability: 'Huge Power', item: 'Sitrus Berry', nature: 'Jolly', moves: ['Play Rough', 'Aqua Jet', 'Ice Punch', 'Belly Drum']},
  {species: 'Milotic', trainer: 'Fisherman Nolan', level: 49, ability: 'Marvel Scale', item: 'Lum Berry', nature: 'Bold', moves: ['Scald', 'Ice Beam', 'Mirror Coat', 'Recover']},
  {species: 'Gorebyss', trainer: 'Cool Trainer Shannon', level: 94, ability: 'Swift Swim', item: 'White Herb', nature: 'Modest', moves: ['Surf', 'Ice Beam', 'Baton Pass', 'Shell Smash']},
  {species: 'Alomomola', trainer: 'Team Aqua Grunt Aqua Hideout #2', level: 79, ability: 'Regenerator', item: 'Rocky Helmet', nature: 'Sassy', moves: ['Scald', 'Whirlpool', 'Toxic', 'Wish']},
  {species: 'Wobbuffet', trainer: 'Ninja Boy Jack', level: 95, ability: 'Shadow Tag', item: 'Leftovers', nature: 'Jolly', moves: ['Counter', 'Mirror Coat', 'Destiny Bond', 'Encore']},
  {species: 'Tapu Fini', trainer: 'Aqua Admin ShellySeafloorCavern', level: 89, ability: 'Misty Surge', item: 'Leftovers', nature: 'Timid', moves: ['Surf', 'Moonblast', 'Nature\'s Madness', 'Taunt']},
  {species: 'Alakazam', trainer: 'Swimmer♀ Carlee & Harrison', level: 90, ability: 'Inner Focus', item: 'Focus Sash', nature: 'Timid', moves: ['Psychic', 'Focus Blast', 'Light Screen', 'Reflect']},
  {species: 'Whimsicott', trainer: 'Old Couple John And Jay', level: 94, ability: 'Prankster', item: 'Fairy Gem', nature: 'Timid', moves: ['Moonblast', 'Encore', 'Grass Whistle', 'Tailwind']},
  {species: 'Skarmory', trainer: 'Bird Keeper Hugh', level: 63, ability: 'Sturdy', item: 'Custap Berry', nature: 'Jolly', moves: ['Brave Bird', 'Whirlwind', 'Spikes', 'Stealth Rock']},
  {species: 'Dugtrio', trainer: 'Ninja Boy Riley', level: 70, ability: 'Arena Trap', item: 'Ground Gem', nature: 'Jolly', moves: ['Earthquake', 'Stone Edge', 'Final Gambit', 'Memento']},
  {species: 'Pyroar', trainer: 'Team Magma Grunt Magma Hideout #4', level: 75, ability: 'Unnerve', item: 'Focus Band', nature: 'Timid', moves: ['Fire Blast', 'Hyper Voice', 'Fire Spin', 'Yawn']},
  {species: 'Bronzong', trainer: 'Expert Nancy', level: 50, ability: 'Levitate', item: 'Iron Ball', nature: 'Brave', moves: ['Gyro Ball', 'Explosion', 'Earthquake', 'Trick'], ivs: {sp: 0}},
  {species: 'Electivire', trainer: 'Team Magma Grunt Magma Hideout #2', level: 75, ability: 'Vital Spirit', item: 'Scope Lens', nature: 'Jolly', moves: ['Wild Charge', 'Cross Chop', 'Ice Punch', 'Magnet Rise']},
  {species: 'Meowstic-F', trainer: 'Psychic Hannah & Sylvia', level: 85, ability: 'Competitive', item: 'Focus Sash', nature: 'Timid', moves: ['Psychic', 'Thunderbolt', 'Fake Out', 'Imprison']},
  {species: 'Zygarde', trainer: 'Elite Four Drake', level: 100, ability: 'Power Construct', item: 'Haban Berry', nature: 'Jolly', moves: ['Thousand Arrows', 'Dragon Claw', 'Coil', 'Glare']},
  {species: 'Ampharos-Mega', trainer: 'Leader Wattson', level: 35, ability: 'Mold Breaker', item: 'Ampharosite', nature: 'Modest', moves: ['Discharge', 'Dragon Breath', 'Rest', 'Sleep Talk']},
  {species: 'Cloyster', trainer: 'Swimmer♂ Reed', level: 88, ability: 'Skill Link', item: 'White Herb', nature: 'Naive', moves: ['Icicle Spear', 'Weather Ball', 'Rock Blast', 'Shell Smash']},
  {species: 'Kangaskhan-Mega', trainer: 'Cool Trainer Julie & Dianne', level: 95, ability: 'Parental Bond', item: 'Kangaskhanite', nature: 'Jolly', moves: ['Body Slam', 'Crunch', 'Seismic Toss', 'Fake Out']},
  {species: 'Rillaboom', trainer: 'Cool Trainer Felix', level: 94, ability: 'Grassy Surge', item: 'Focus Sash', nature: 'Adamant', moves: ['Grassy Glide', 'Knock Off', 'Low Sweep', 'Endeavor']},
  {species: 'Volcarona', trainer: 'Hex Maniac Gongas', level: 95, ability: 'Flame Body', item: 'Grass Gem', nature: 'Timid', moves: ['Bug Buzz', 'Fiery Dance', 'Giga Drain', 'Quiver Dance']},
  {species: 'Tropius', trainer: 'Bird Keeper Robert', level: 69, ability: 'Harvest', item: 'Sitrus Berry', nature: 'Hasty', moves: ['Air Slash', 'Earthquake', 'Leech Seed', 'Substitute']},
  {species: 'Golisopod', trainer: 'Fisherman Kai', level: 48, ability: 'Emergency Exit', item: 'Bug Gem', nature: 'Adamant', moves: ['First Impression', 'Liquidation', 'Leech Life', 'Aqua Jet']},
  {species: 'Abomasnow-Mega', trainer: 'Elite Four Glacia', level: 100, ability: 'Snow Warning', item: 'Abomasite', nature: 'Modest', moves: ['Blizzard', 'Giga Drain', 'Focus Blast', 'Aurora Veil']},
  {species: 'Aggron', trainer: 'Winstrate Vito VR', level: 95, ability: 'Sturdy', item: 'Custap Berry', nature: 'Brave', moves: ['Stone Edge', 'Heavy Slam', 'Metal Burst', 'Stealth Rock'], ivs: {sp: 0}},
  {species: 'Sealeo', trainer: 'Fisherman Ivan', level: 21, ability: 'Ice Body', item: 'Lum Berry', nature: 'Bold', moves: ['Aurora Beam', 'Whirlpool', 'Hail', 'Protect']},
  {species: 'Corviknight', trainer: 'Team Magma Grunt Space Center #1', level: 84, ability: 'Unnerve', item: 'Weakness Policy', nature: 'Careful', moves: ['Body Press', 'Power Trip', 'Iron Defense', 'Agility']},
  {species: 'Weavile', trainer: 'Cool Trainer Halle', level: 95, ability: 'Inner Focus', item: 'Focus Sash', nature: 'Jolly', moves: ['Knock Off', 'Triple Axel', 'Low Kick', 'Swords Dance']},
  {species: 'Porygon-Z', trainer: 'Swimmer♂ Herman', level: 90, ability: 'Analytic', item: 'Chople Berry', nature: 'Timid', moves: ['Tri Attack', 'Thunder', 'Dark Pulse', 'Nasty Plot']},
  {species: 'Bewear', trainer: 'Gentleman Walter', level: 71, ability: 'Fluffy', item: 'Leftovers', nature: 'Careful', moves: ['Drain Punch', 'Payback', 'Bulk Up', 'Protect']},
];

// The player's Pokémon fight at the trainer's level.
const PLAYERS: {[name: string]: MonSet} = {
  Swampert: {species: 'Swampert', ability: 'Torrent', item: 'Leftovers', nature: 'Adamant', moves: ['Earthquake', 'Waterfall', 'Ice Punch', 'Protect']},
  Gengar: {species: 'Gengar', ability: 'Cursed Body', item: 'Life Orb', nature: 'Timid', moves: ['Shadow Ball', 'Sludge Bomb', 'Thunderbolt', 'Will-O-Wisp']},
  Scizor: {species: 'Scizor', ability: 'Technician', item: 'Life Orb', nature: 'Adamant', moves: ['Bullet Punch', 'U-turn', 'Swords Dance', 'Roost']},
  Garchomp: {species: 'Garchomp', ability: 'Rough Skin', item: 'Focus Sash', nature: 'Jolly', moves: ['Earthquake', 'Dragon Claw', 'Stone Edge', 'Swords Dance']},
  Clefable: {species: 'Clefable', ability: 'Magic Guard', item: 'Leftovers', nature: 'Bold', moves: ['Moonblast', 'Flamethrower', 'Calm Mind', 'Moonlight']},
  Talonflame: {species: 'Talonflame', ability: 'Gale Wings', item: 'Sharp Beak', nature: 'Adamant', moves: ['Brave Bird', 'Flare Blitz', 'U-turn', 'Roost']},
  // Only for the speed tie against Cool Trainer Halle's Weavile.
  Weavile: {species: 'Weavile', ability: 'Pressure', item: 'Never-Melt Ice', nature: 'Jolly', moves: ['Icicle Crash', 'Knock Off', 'Ice Shard', 'Low Kick']},
};

// The "AI options" checkboxes in src/index.template.html; the site passes every one, ticked or not.
const AI_OPTIONS = [
  'firstTurnOutAiOpt', 'suckerPunchAiOpt', 'lastMonAiOpt', 'playerLastMonAiOpt', 'playerCharmedOrConfusedAiOpt',
  'tauntAiOpt', 'imprisonAiOpt', 'encoreAiOpt', 'playerFirstTurnOutAiOpt', 'magnetRiseAiOpt',
  'protectIncentiveAiOpt', 'protectDisincentiveAiOpt', 'protectLastAiOpt', 'protectLastTwoAiOpt',
  'playerGroundedAiOpt', 'playerMagnetRisenAiOpt',
];

const LEGACY_STATS: {[legacy: string]: I.StatID} = {hp: 'hp', at: 'atk', df: 'def', sa: 'spa', sd: 'spd', sp: 'spe'};

interface MonState {
  hpPercent?: number;
  status?: I.StatusName;
  boosts?: Partial<I.StatsTable>;
  isCrit?: boolean;
}

interface Scenario {
  name: string;
  ai: string; // trainer species
  player: string;
  options?: string[]; // ticked AI options
  field?: Partial<State.Field>;
  aiSide?: State.Side;
  playerSide?: State.Side;
  aiMon?: MonState;
  playerMon?: MonState;
}

// Builds a Pokémon the way src/js/shared_controls.js createPokemon does: moves are Move objects (ai.ts reads them).
function mon(set: MonSet, level: number, state: MonState = {}): Pokemon {
  const ivs: Partial<I.StatsTable> = {};
  for (const [stat, iv] of Object.entries(set.ivs ?? {})) ivs[LEGACY_STATS[stat]] = iv;
  const build = (curHP?: number) => new Pokemon(gen, set.species, {
    level, ability: set.ability, item: set.item, nature: set.nature, ivs,
    status: state.status, boosts: state.boosts, curHP,
    moves: set.moves.map(m => new Move(gen, m, {
      ability: set.ability, item: set.item, species: set.species, isCrit: state.isCrit,
    })) as any,
  });
  const full = build();
  return state.hpPercent ? build(Math.floor(full.maxHP() * state.hpPercent / 100)) : full;
}

// Same steps as performCalculations in src/js/index_randoms_controls.js: player on the left (p1), AI on the right (p2).
function run(s: Scenario) {
  const trainer = TRAINERS.find(t => t.species === s.ai)!;
  const p1 = mon(PLAYERS[s.player], trainer.level!, s.playerMon);
  const p2 = mon(trainer, trainer.level!, s.aiMon);
  const p1field = new Field({...s.field, attackerSide: s.playerSide, defenderSide: s.aiSide});
  const p2field = p1field.clone().swap();
  const results = [
    p1.moves.map(m => calculate(gen, p1, p2, m as any, p1field)),
    p2.moves.map(m => calculate(gen, p2, p1, m as any, p2field)),
  ];
  // Read before generateMoveDist, which multiplies multi-hit damage in place. err=false as the site passes it.
  const describe = (r: typeof results[0][0]) => `${r.move.name}: ${r.fullDesc('%', false)} [${String(r.damage)}]`;
  const player = results[0].map(describe);
  const ai = results[1].map(describe);
  const options = Object.fromEntries(AI_OPTIONS.map(o => [o, !!s.options?.includes(o)]));
  const dist = generateMoveDist(results, options);
  return {
    speed: `AI ${results[1][0].attacker.stats.spe}, player ${results[0][0].attacker.stats.spe}`,
    ai: ai.map((d, i) => `${(dist[i] * 100).toFixed(4)}% ${d}`),
    player,
  };
}

const MATRIX: Scenario[] = TRAINERS.flatMap(t => ['Swampert', 'Gengar', 'Scizor', 'Garchomp', 'Clefable', 'Talonflame']
  .map(player => ({name: `${t.species} (${t.trainer}) vs ${player}`, ai: t.species, player})));

const opt = (o: string, ai: string, player: string, more: string[] = []): Scenario =>
  ({name: `${[o, ...more].join(' + ')}: ${ai} vs ${player}`, ai, player, options: [o, ...more]});

const OPTIONS: Scenario[] = [
  opt('firstTurnOutAiOpt', 'Toxicroak', 'Swampert'),
  opt('firstTurnOutAiOpt', 'Hitmontop', 'Swampert'),
  opt('firstTurnOutAiOpt', 'Kangaskhan-Mega', 'Garchomp'),
  opt('firstTurnOutAiOpt', 'Meowstic-F', 'Clefable'),
  opt('firstTurnOutAiOpt', 'Golisopod', 'Gengar'),
  opt('firstTurnOutAiOpt', 'Golisopod', 'Clefable'),
  opt('firstTurnOutAiOpt', 'Gorebyss', 'Garchomp'),
  opt('suckerPunchAiOpt', 'Zoroark', 'Gengar'),
  opt('suckerPunchAiOpt', 'Zoroark', 'Clefable'),
  opt('lastMonAiOpt', 'Azelf', 'Swampert'),
  opt('lastMonAiOpt', 'Wobbuffet', 'Garchomp'),
  opt('lastMonAiOpt', 'Dugtrio', 'Clefable'),
  opt('lastMonAiOpt', 'Gorebyss', 'Garchomp'),
  opt('playerLastMonAiOpt', 'Azelf', 'Swampert'),
  opt('lastMonAiOpt', 'Azelf', 'Swampert', ['playerLastMonAiOpt']),
  opt('lastMonAiOpt', 'Dugtrio', 'Clefable', ['playerLastMonAiOpt']),
  opt('playerCharmedOrConfusedAiOpt', 'Banette-Mega', 'Scizor'),
  opt('tauntAiOpt', 'Tapu Fini', 'Gengar'),
  opt('imprisonAiOpt', 'Meowstic-F', 'Gengar'),
  opt('encoreAiOpt', 'Whimsicott', 'Scizor'),
  opt('encoreAiOpt', 'Wobbuffet', 'Scizor'),
  opt('playerFirstTurnOutAiOpt', 'Whimsicott', 'Scizor'),
  opt('playerFirstTurnOutAiOpt', 'Wobbuffet', 'Scizor'),
  opt('encoreAiOpt', 'Whimsicott', 'Scizor', ['playerFirstTurnOutAiOpt']),
  opt('magnetRiseAiOpt', 'Electivire', 'Swampert'),
  opt('protectIncentiveAiOpt', 'Gyarados-Mega', 'Swampert'),
  opt('protectIncentiveAiOpt', 'Bewear', 'Swampert'),
  opt('protectDisincentiveAiOpt', 'Gyarados-Mega', 'Swampert'),
  opt('protectDisincentiveAiOpt', 'Bewear', 'Swampert'),
  opt('protectLastAiOpt', 'Gyarados-Mega', 'Swampert'),
  opt('protectLastAiOpt', 'Bewear', 'Swampert'),
  opt('protectLastTwoAiOpt', 'Gyarados-Mega', 'Swampert'),
  opt('protectLastTwoAiOpt', 'Bewear', 'Swampert'),
  opt('playerGroundedAiOpt', 'Zygarde', 'Talonflame'),
  opt('playerMagnetRisenAiOpt', 'Electivire', 'Swampert'),
  {name: 'every option: Toxicroak vs Swampert', ai: 'Toxicroak', player: 'Swampert', options: AI_OPTIONS},
];

const FIELD: Scenario[] = [
  {name: 'Trick Room: Hatterene vs Scizor', ai: 'Hatterene', player: 'Scizor', field: {isTrickRoom: true}},
  {name: 'Trick Room: Solrock vs Garchomp', ai: 'Solrock', player: 'Garchomp', field: {isTrickRoom: true}},
  {name: 'Trick Room: Bronzong vs Talonflame', ai: 'Bronzong', player: 'Talonflame', field: {isTrickRoom: true}},
  {name: 'Trick Room: Lucario-Mega vs Swampert', ai: 'Lucario-Mega', player: 'Swampert', field: {isTrickRoom: true}},
  {name: 'Rain: Kingdra vs Swampert', ai: 'Kingdra', player: 'Swampert', field: {weather: 'Rain'}},
  {name: 'Rain: Gorebyss vs Garchomp', ai: 'Gorebyss', player: 'Garchomp', field: {weather: 'Rain'}},
  {name: 'Sun: Volcarona vs Clefable', ai: 'Volcarona', player: 'Clefable', field: {weather: 'Sun'}},
  {name: 'Sun: Arcanine vs Scizor', ai: 'Arcanine', player: 'Scizor', field: {weather: 'Sun'}},
  {name: 'Sand: Alakazam vs Scizor', ai: 'Alakazam', player: 'Scizor', field: {weather: 'Sand'}},
  {name: 'Sand: Aggron vs Gengar', ai: 'Aggron', player: 'Gengar', field: {weather: 'Sand'}},
  {name: 'Hail: Sealeo vs Garchomp', ai: 'Sealeo', player: 'Garchomp', field: {weather: 'Hail'}},
  {name: 'Hail: Abomasnow-Mega vs Garchomp', ai: 'Abomasnow-Mega', player: 'Garchomp', field: {weather: 'Hail'}},
  {name: 'Psychic Terrain: Hitmontop vs Scizor', ai: 'Hitmontop', player: 'Scizor', field: {terrain: 'Psychic'}},
  {name: 'Psychic Terrain: Azumarill vs Gengar', ai: 'Azumarill', player: 'Gengar', field: {terrain: 'Psychic'}},
  {name: 'Grassy Terrain: Rillaboom vs Garchomp', ai: 'Rillaboom', player: 'Garchomp', field: {terrain: 'Grassy'}},
  {name: 'Electric Terrain: Pyroar vs Clefable', ai: 'Pyroar', player: 'Clefable', field: {terrain: 'Electric'}},
  {name: 'Misty Terrain: Amoonguss vs Scizor', ai: 'Amoonguss', player: 'Scizor', field: {terrain: 'Misty'}},
  {name: 'Gravity: Zygarde vs Talonflame', ai: 'Zygarde', player: 'Talonflame', field: {isGravity: true}},
  {name: 'AI Reflect + Light Screen: Alakazam vs Scizor', ai: 'Alakazam', player: 'Scizor', aiSide: {isReflect: true, isLightScreen: true}},
  {name: 'AI Tailwind: Whimsicott vs Scizor', ai: 'Whimsicott', player: 'Scizor', aiSide: {isTailwind: true}},
  {name: 'AI Aurora Veil in Hail: Abomasnow-Mega vs Swampert', ai: 'Abomasnow-Mega', player: 'Swampert', field: {weather: 'Hail'}, aiSide: {isAuroraVeil: true}},
  {name: 'player hazards: Skarmory vs Swampert', ai: 'Skarmory', player: 'Swampert', playerSide: {isSR: true, spikes: 3}},
  {name: 'player Stealth Rock: Azelf vs Gengar', ai: 'Azelf', player: 'Gengar', playerSide: {isSR: true}},
  {name: 'player Leech Seeded: Tropius vs Swampert', ai: 'Tropius', player: 'Swampert', playerSide: {isSeeded: true}},
];

const STATE: Scenario[] = [
  {name: 'AI at 25% HP: Milotic vs Clefable', ai: 'Milotic', player: 'Clefable', aiMon: {hpPercent: 25}},
  {name: 'AI at 25% HP: Ampharos-Mega vs Swampert', ai: 'Ampharos-Mega', player: 'Swampert', aiMon: {hpPercent: 25}},
  {name: 'AI at 25% HP: Azelf vs Swampert', ai: 'Azelf', player: 'Swampert', aiMon: {hpPercent: 25}},
  {name: 'AI at 25% HP: Weavile vs Garchomp', ai: 'Weavile', player: 'Garchomp', aiMon: {hpPercent: 25}},
  {name: 'AI at 25% HP: Bewear vs Clefable', ai: 'Bewear', player: 'Clefable', aiMon: {hpPercent: 25}},
  {name: 'AI at 25% HP: Rillaboom vs Swampert', ai: 'Rillaboom', player: 'Swampert', aiMon: {hpPercent: 25}},
  {name: 'AI asleep: Ampharos-Mega vs Swampert', ai: 'Ampharos-Mega', player: 'Swampert', aiMon: {status: 'slp'}},
  {name: 'AI burned: Gyarados-Mega vs Swampert', ai: 'Gyarados-Mega', player: 'Swampert', aiMon: {status: 'brn'}},
  {name: 'AI poisoned: Bewear vs Swampert', ai: 'Bewear', player: 'Swampert', aiMon: {status: 'psn'}},
  {name: 'AI +6 Atk: Azumarill vs Swampert', ai: 'Azumarill', player: 'Swampert', aiMon: {boosts: {atk: 6}}},
  {name: 'AI after Shell Smash: Gorebyss vs Garchomp', ai: 'Gorebyss', player: 'Garchomp', aiMon: {boosts: {atk: 2, spa: 2, spe: 2, def: -1, spd: -1}}},
  {name: 'AI crits: Weavile vs Swampert', ai: 'Weavile', player: 'Swampert', aiMon: {isCrit: true}},
  {name: 'player burned: Arcanine vs Gengar', ai: 'Arcanine', player: 'Gengar', playerMon: {status: 'brn'}},
  {name: 'player paralyzed: Amoonguss vs Scizor', ai: 'Amoonguss', player: 'Scizor', playerMon: {status: 'par'}},
  {name: 'player asleep: Volcarona vs Clefable', ai: 'Volcarona', player: 'Clefable', playerMon: {status: 'slp'}},
  {name: 'player at 20% HP: Toxicroak vs Swampert', ai: 'Toxicroak', player: 'Swampert', playerMon: {hpPercent: 20}},
  {name: 'player crits: Corviknight vs Garchomp', ai: 'Corviknight', player: 'Garchomp', playerMon: {isCrit: true}},
  {name: 'speed tie: Weavile vs Weavile', ai: 'Weavile', player: 'Weavile'},
  {name: 'speed tie in Trick Room: Weavile vs Weavile', ai: 'Weavile', player: 'Weavile', field: {isTrickRoom: true}},
];

describe('AI golden master', () => {
  // fullDesc(.., false) logs instead of throwing for moves that do no damage.
  beforeAll(() => jest.spyOn(console, 'log').mockImplementation(() => {}));
  afterAll(() => jest.restoreAllMocks());

  describe('trainer vs player, default options', () => {
    for (const s of MATRIX) test(s.name, () => expect(run(s)).toMatchSnapshot());
  });
  describe('AI options', () => {
    for (const s of OPTIONS) test(s.name, () => expect(run(s)).toMatchSnapshot());
  });
  describe('field', () => {
    for (const s of FIELD) test(s.name, () => expect(run(s)).toMatchSnapshot());
  });
  describe('Pokémon state', () => {
    for (const s of STATE) test(s.name, () => expect(run(s)).toMatchSnapshot());
  });
});
