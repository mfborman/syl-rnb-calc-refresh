# Changelog

Changes to this fork of the Run & Bun damage calculator, newest first.
Each PR adds its changes under **Unreleased**, and the Changelog check on PRs fails without them (see `CLAUDE.md`). When a set of changes ships, **Unreleased** becomes a heading with the date and PR number.

Everything from **Unreleased** down is shown in the calc's **Changelog & Credits** window, on its "This version" tab, so stick to `##` / `###` headings, `- ` bullets, `**bold**`, `` `code` `` and `[links](https://...)`. The "Original calc" tab shows upstream's version history from `src/js/data/changelog.js`, which is kept separately.

## Unreleased

### Added
- Move tooltips: hovering a move on a Pokémon card, or a move button on the results board, shows Smogon's Sword/Shield short description of that move. The descriptions cover all 846 moves in the calc (`src/js/data/move_info.js`).
- A **Details** link next to each move on the Pokémon cards, opening the move's Smogon dex page.
- Field tooltips: hovering a terrain, weather, room, Gravity or Ruin ability button in the **Field** panel explains what it does, such as damage boosts, who takes chip damage, which moves change and which abilities it activates. Multipliers match what the calc applies, so terrains say 1.5×.
- An ignore checkbox next to each of the AI's moves in the "AI chooses" column (hover it for "Ignore Move in AI calculation"). When it is ticked, the AI move % is worked out as if that move were (No Move); the move's damage is still shown. The tick clears itself if the move in that slot changes.
- This changelog, and a **Changelog** check on PRs that fails unless `CHANGELOG.md` is updated or the PR has the `skip-changelog` label.
- When weather is set, the summary card under the move lists shows a faint texture for it: sun rays for Sun (denser and hotter for Harsh Sunshine), rain streaks for Rain and Heavy Rain, blowing sand for Sand, hailstones for Hail, and gusts for Strong Winds. It fades out behind the text, and the coloured bar on the card's left edge stays as it was. With no weather the card looks the same as before.
- A **Matchups** checkbox next to the **Team/Box** and **Opposing team** headings. When it is ticked, each Pokémon in that panel is marked from your side: in Team/Box each of yours against the AI's active Pokémon, in Opposing team your active Pokémon against each of theirs. The left half turns green when you OHKO it and the right half red when it OHKOs you, striped when that only happens on some rolls. The right half turns blue when you wall it: it 4HKOs you at worst and you hit harder. A lightning badge in the corner means you're faster and an = badge means a Speed tie. A key shows under the heading, and a **Key** checkbox that appears next to **Matchups** hides or shows it. Hovering a Pokémon shows each side's strongest hit and both Speeds. The marks update with every calc and count current HP, items, abilities, weather, and any boosts or status set on the active Pokémon. Trick Room doesn't swap the Speed badges.
- When a terrain is set, a rim in its colour runs up the summary card's right side and along its bottom: yellow for Electric, green for Grassy, blue for Misty and purple for Psychic. Trick Room, Magic Room, Wonder Room and Gravity each show as a grey tag at the end of the card's key row. Both work alongside the weather texture, and the coloured bar on the card's left edge stays as it was.
- Gauntlets are now labelled in the **Opposing team** box. When **Show Gauntlets Together** is on (it is by default), a "Gauntlet: N fights in a row, no break" line sits at the top, and each trainer's team gets its own row headed "Fight 1: Winstrate Victor", "Fight 2: Winstrate Victoria" and so on. The fight you're on is in bold with a line in the AI's colour beside it.
- Clicking a number in **Possible damage amounts** takes that much off the HP of the Pokémon the selected move hits, and the calc reruns with the new HP. The selected move stays selected. The numbers are a little larger, and clicking the "Possible damage amounts:" label still copies the list.
- A **Concise** checkbox at the right end of the damage amounts line shows each damage number once instead of all 16 rolls.
- Clicking a Pokémon's HP bar next to its moves on the results board heals it back to full HP.
- An **HP Persist** setting at the bottom of the page, on by default. While it's on, each Pokémon keeps its HP while the page is open: lower Prinplup to 23 HP, switch to Spheal, and Prinplup is back at 23 HP when you pick it again. This works on both sides, and a Pokémon you haven't picked yet starts at full HP. While it's off, the new Pokémon gets the same HP as the one you switched from, so 10 HP stays 10 HP (up to the new Pokémon's max HP). Before, the new Pokémon got the same HP % instead.
- You can type a Pokémon's HP next to its HP bar on the results board, as a number or a %. It stays in step with the **Current HP** boxes on the Pokémon cards. Clicking the HP bar still heals to full.
- A **Deactivated** checkbox next to each Pokémon's item, for an item that has been knocked off or used up. When it's ticked, the item greys out and the calc runs as if the Pokémon held nothing, so Choice items, Life Orb, Eviolite, type-boosting items and damage-changing berries stop counting, and so does the Speed change from Choice Scarf or Iron Ball. Each Pokémon keeps its tick when you switch away and come back, whatever the **HP Persist** setting.
- The **Item** dropdowns are now in up to three parts, each A-Z with a line between them: battle items you own, the other battle items, then items that do nothing when held in battle (Poké Balls, TRs, Z-Crystals, evolution stones and other evolution items, fossils, Bottle Caps, Mail, and berries that only lower EVs or make Pokéblocks). Battle items you own are the ones in your bag (any pocket, however many) or held by a Pokémon in your party or boxes, read by **Import from .sav**. The calc remembers them after a reload, and importing another save replaces them.

### Changed
- In the light theme, the results board (both move lists and the result line under them) is now light too, instead of staying dark navy. The dark theme looks the same as before.
- The **Changelog** and **Credits** buttons are now one **Changelog & Credits** button. It opens a window with two tabs: "Original calc" has the original calc's changelog and credits, and "This version" has this changelog and the credits for this version's changes.
- On the results board, recoil, recovery and crash-damage notes now sit in smaller text under a move's damage instead of after it, and the AI's ignore checkbox no longer has an "Ignore" label. That leaves much more room for the health bars, mostly on the AI side (on a 1400px-wide window they go from about 53px to 140px).
- Ticking an AI move's ignore checkbox now greys out that move's whole row on the results board, not just its AI %.
- Who moves first is now shown in a small Speed capsule at the top centre of the results board, holding both Pokémon's Speed. The half for the Pokémon that moves first is filled in its side's colour, and a **Trick Room** tag appears under it when Trick Room is on. It replaces the Speed number and "Moves first" tag in each side's header on windows at least 1280px wide; narrower windows, where the two move lists stack, keep the old tag.
- Clicking the Speed capsule selects the strongest move of the Pokémon that moves first, the same move picked when you choose a new Pokémon. It also unlocks any move you had locked. Hovering it outlines the whole capsule in the colour of the side that moves first.
- The **Export**, **Export** and **Export All** buttons have moved from the bottom of the **Field** panel into the **Import / Export** box, under the import text. The two Export buttons are now labelled **Export Pokémon 1** and **Export Pokémon 2**.
- The Pokémon cards are titled with the Pokémon's name instead of "Pokémon 1" and "Pokémon 2", leaving out the set or trainer: "Roselia (Custom Set)" shows as Roselia. The name opens the Pokémon's Smogon page, and replaces the "Smogon analysis" link that sat next to its types. The **Field** panel's "Pokémon 1's side" and "Pokémon 2's side" headings use the names too.
- Clicking a Pokémon's sprite on its card, or next to its moves on the results board, also opens its Smogon page.
- The **Trick Room**, **Magic Room**, **Wonder Room** and **Gravity** tags now all show under the Speed capsule at the top of the results board, two to a row when several are on, instead of at the bottom corner of the summary card. Before, only Trick Room had a tag there. On windows narrower than 1280px, where there's no Speed capsule, they show in a row under the move lists.
- The weather buttons work like the terrain buttons: there's no **None** button any more, clicking the selected weather turns it off, and clicking another weather switches to it. The calc still starts with no weather.
- In the **Field** panel, Magic Room, Wonder Room, Trick Room and Gravity sit under their own divider line, below the weather.
- **Matchups** replaces the **Color Coding** section under the boxes and the **Color Coding Mon Header** setting. It covers the Opposing team too, and it updates on every calc, so there is no Refresh button. Its key shows under the heading while it is ticked instead of behind a button, and the 13 colours and borders are now three colours, stripes and two badges.
- The browser tab is now titled "Refreshed RnB Calc" instead of "RnB Damage Calculator".
- **Hidden Power** now takes its type from the Pokémon's IVs, worked out the same way the game does, and changes as soon as you edit an IV. The damage, the move's type box, the result line ("Hidden Power (Fire)") and the move button ("HP Fire") all use that type. Trainer sets, pasted sets and save imports that name a type, like "Hidden Power Fire", load as this Hidden Power with the type their IVs give. The typed moves (Hidden Power Fire, Hidden Power Ice and so on) are still in the move lists and keep their fixed type, for trying out a type before changing IVs to get it.
- The **Matchups** key now starts hidden. Tick **Key** next to **Matchups** to show it.
- On windows narrower than 1280px, where the two move lists stack and there's no Speed capsule, clicking the **Moves first** tag does what clicking the capsule does: it selects the strongest move of the Pokémon that moves first and unlocks any move you had locked.

### Fixed
- Importing a save file now keeps names with an apostrophe: King's Rock, King's Shield, Forest's Curse, Land's Wrath, Nature's Madness, Dragon's Maw and Oricorio-Pa'u. Before, they were cut off at the apostrophe ("King", "Land"), so the Pokémon lost that item, move or ability, or wasn't found.
- Importing a save file now keeps Soft-Boiled and Zygarde-10%. Before, they came through as "Soft Boiled" and "Zygarde-10", so the Pokémon lost Soft-Boiled and a 10% Zygarde wasn't found.
- The **Moves** button in a Pokémon card's "Show" filter now hides and shows that card's moves, like Type, Stats and HP do. Before, the moves stayed visible.
- Importing a save file or a pasted team could give a Pokémon the ability of the Pokémon listed after it, and with only one move its level too, whenever it knew two or fewer moves. For example, a Budew followed by a Salandit was imported with Corrosion instead of Poison Point.
- **Export All** now opens its window even when you have no saved sets. Before, clicking it did nothing.
- Smogon links for Pokémon with spaces, dots or accents in their names, such as Mr. Mime, Type: Null and Flabébé, now open the right page instead of a broken one.
- Covet's tooltip now says "No additional effect." instead of describing item stealing.
- Move tooltips now describe Run & Bun's versions of changed moves instead of the vanilla Sword/Shield ones. Effect chances: Charge Beam and Rock Smash are 100%, Smog always poisons, Leaf Tornado, Night Daze and Octazooka are 30%, and Mirror Shot and Mud Bomb are 20%. Effects: Thief no longer steals items, Defend Order works like Protect, Dark Void isn't limited to Darkrai, Destiny Bond doesn't fail when used in a row, and Thunder Wave can't miss when an Electric type uses it. Explosion, Self-Destruct and Misty Explosion say they halve the target's Defense, Return and Frustration say they're always 102 power, and Hidden Power says it's always 60. Damage numbers don't change: the calc already used these values.
- Importing a save file with a Venusaurite in it now gives the Pokémon its Venusaurite. Before, the item came through with a garbled name and was left off.
- Importing a save file no longer gives a Poke Ball to Pokémon holding an item the calc doesn't use, such as Exp. Share or Soothe Bell. They now import with no item.

## 2026-12-07: UI redesign ([#2](https://github.com/mfborman/syl-rnb-calc-refresh/pull/2))

### Changed
- Results-first layout. The move results are now the focus of the page: a dark matchup board lists each move with a damage bar, a type stripe, a KO / may KO tag against the target's current HP, and an AI-choice meter.
- HP and Speed plates sit above each side's moves and show who moves first or whether there is a speed tie. The detailed result line is now a verdict strip below the board, coloured by how hard the selected move hits.
- Each move's bar shows the foe's HP after that move. The remaining HP is drawn in the green / yellow / red band it drops into, and the damage is drawn in violet: solid for the minimum roll, dim up to the maximum roll. A "Foe X's Health" caption sits over the bars and a short key sits under the verdict.
- The Player and AI cards sit side by side below the board, with the field between them. The header holds Settings, Changelog, Credits and the theme toggle.
- Result headers read "X's moves vs. Y".
- Field: both sides' Spikes, Toxic Spikes and screen controls use the same order and layout. The AI side's controls used to be mirrored.
- The health-bar track is transparent instead of white.
- Cute Charm's description no longer mentions a gender condition.

### Fixed
- The malformed clipboard icon.

### Also shipped with this release ([#1](https://github.com/mfborman/syl-rnb-calc-refresh/pull/1), merged just before)
- Hover summaries and a **Details** link to Smogon's dex for abilities and held items.
