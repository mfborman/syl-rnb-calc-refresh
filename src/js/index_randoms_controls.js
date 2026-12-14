$("#p2 .ability").bind("keyup change", function () {
	autosetWeather($(this).val(), 1);
	autosetTerrain($(this).val(), 1);
});

$("#p2 .item").bind("keyup change", function () {
	autosetStatus("#p2", $(this).val());
});

lastManualStatus["#p2"] = "Healthy";
lastAutoStatus["#p1"] = "Healthy";

var resultLocations = [[], []];
for (var i = 0; i < 4; i++) {
	resultLocations[0].push({
		"move": "#resultMoveL" + (i + 1),
		"damage": "#resultDamageL" + (i + 1),
		"moveRate": null
	});
	resultLocations[1].push({
		"move": "#resultMoveR" + (i + 1),
		"damage": "#resultDamageR" + (i + 1),
		"moveRate": "#resultMoveRateR" + (i + 1)
	});
}

// create object for all ai options
function createAiOptionsDict() {
	var dict = {};
	$("#aiOptions :input, .credits input[type='checkbox']").each(function () {
		var id = $(this).attr('id');
		if (id) {
			dict[id] = $(this).is(":checked");
		}
	});

	// console.log(dict); // DEBUG
	return dict;
}

// AI Options persistence helpers
var AI_OPTIONS_STORAGE_KEY = 'aiOptionsDict';

function saveAiOptionsToStorage() {
	try {
		localStorage.setItem(AI_OPTIONS_STORAGE_KEY, JSON.stringify(createAiOptionsDict()));
	} catch (e) {
		// localStorage may be unavailable (privacy mode) – ignore persist errors
	}
}

function loadAiOptionsFromStorage() {
	try {
		var raw = localStorage.getItem(AI_OPTIONS_STORAGE_KEY);
		return raw ? JSON.parse(raw) : null;
	} catch (e) {
		return null;
	}
}

function applyAiOptionsDict(dict, triggerChange) {
	if (!dict) return;
	var prevNoCalc = window.NO_CALC;
	window.NO_CALC = true;

	$("#aiOptions :input").each(function () {
		var id = $(this).attr('id');
		if (Object.hasOwn(dict, id)) {
			$(this).prop('checked', !!dict[id]);
			if (triggerChange) $(this).change();
		}
	});

	// Apply any checkboxes in the credits section of index.template.html
	$(".credits input[type='checkbox']").each(function () {
		var id = $(this).attr('id');
		if (id && Object.hasOwn(dict, id)) {
			$(this).prop('checked', !!dict[id]);
			if (triggerChange) $(this).change();
		}
	});
	window.NO_CALC = prevNoCalc;
}

function initAiOptionsPersistence() {
	var stored = loadAiOptionsFromStorage();
	if (stored) {
		applyAiOptionsDict(stored, false);
	} else {
		// Persist the current defaults so we have an initial value
		saveAiOptionsToStorage();
	}

	// Keep storage in sync on any checkbox change within AI options or in the credits section (index.template.html)
	$("#aiOptions :input, .credits input[type='checkbox']").on('change', function () {
		saveAiOptionsToStorage();
	});
}

function showAIPercentages() {
	// show percentages
	$(".resultMoveRateR, .rf-ignore").each(function () {
		$(this).show();
	});

	// return widths to 60-40%
	$("#move-result-subgroupL").attr("class", "move-result-subgroupL");
	$("#move-result-subgroupR").attr("class", "move-result-subgroupR");
}

function hideAiPercentages() {
	// hide percentages
	$(".resultMoveRateR, .rf-ignore").each(function () {
		$(this).hide();
	});

	// return widths to 50%
	$("#move-result-subgroupL").attr("class", "move-result-subgroup-aiPercentageless");
	$("#move-result-subgroupR").attr("class", "move-result-subgroup-aiPercentageless");
}

// "27.2 - 32.1% (9 - 10.6% recoil damage)": the recoil / recovery / crash notes after the damage go in their own
// span, which the results board shows as a smaller line under the damage. The element's text stays the same.
function setDamageText(selector, desc) {
	var i = desc.indexOf(" (");
	$(selector).text(i < 0 ? desc : desc.slice(0, i));
	if (i >= 0) $(selector).append($('<span class="rf-dmg-extra"></span>').text(desc.slice(i)));
}

var damageResults;
function performCalculations() {
	// console.log("perform calcs called"); // DEBUG
	var p1info = $("#p1");
	var p2info = $("#p2");
	var p1 = createPokemon(p1info);
	var p2 = createPokemon(p2info);
	var p1field = createField();
	var p2field = p1field.clone().swap();

	damageResults = calculateAllMoves(gen, p1, p1field, p2, p2field);
	if (critRateLabelsVisible() && typeof updateCritRateLabelsFromPokemon === "function") {
		updateCritRateLabelsFromPokemon(p1, p2, p1field, p2field);
	}
	// "Ignore" ticked on an AI move: the AI % is worked out as if that slot were (No Move); shown damage is unchanged.
	var aiResults = [damageResults[0], damageResults[1].map(function (result, i) {
		var box = $("#ignoreMoveR" + (i + 1));
		if (box.data("move") !== p2.moves[i].name) box.prop("checked", false); // a tick only sticks to the move it was ticked for
		box.data("move", p2.moves[i].name);
		if (!box.is(":checked")) return result;
		return calc.calculate(gen, p2, p1, new calc.Move(gen, "(No Move)", {ability: p2.ability, item: p2.item}), p2field);
	})];

	p1 = damageResults[0][0].attacker;
	p2 = damageResults[1][0].attacker;
	var battling = [p1, p2];
	p1.maxDamages = [];
	p2.maxDamages = [];
	p1info.find(".sp .totalMod").text(p1.stats.spe);
	p2info.find(".sp .totalMod").text(p2.stats.spe);
	var fastestSide = 'tie';
	if (p1.stats.spe !== p2.stats.spe) {
		var p1MovesFirst = p1field.isTrickRoom ?
			p1.stats.spe < p2.stats.spe :
			p1.stats.spe > p2.stats.spe;
		fastestSide = p1MovesFirst ? 0 : 1;
	}

	var result, maxDamage;
	var bestResult;
	var zProtectAlerted = false;
	for (var i = 0; i < 4; i++) {
		// P1
		result = damageResults[0][i];
		maxDamage = result.range()[1] * p1.moves[i].hits;
		if (!zProtectAlerted && maxDamage > 0 && p1.item.indexOf(" Z") === -1 && p1field.defenderSide.isProtected && p1.moves[i].isZ) {
			alert('Although only possible while hacking, Z-Moves fully damage through protect without a Z-Crystal');
			zProtectAlerted = true;
		}
		p1.maxDamages.push({moveOrder: i, maxDamage: maxDamage});
		p1.maxDamages.sort(function (firstMove, secondMove) {
			return secondMove.maxDamage - firstMove.maxDamage;
		});
		$(resultLocations[0][i].move + " + label").text(p1.moves[i].name.replace(/Hidden Power.*/, "HP " + p1.moves[i].type)).attr("title", moveTip(p1.moves[i].name));
		setDamageText(resultLocations[0][i].damage, result.moveDesc(notation));

		// P2
		result = damageResults[1][i];
		maxDamage = result.range()[1] * p2.moves[i].hits;
		if (!zProtectAlerted && maxDamage > 0 && p2.item.indexOf(" Z") === -1 && p2field.defenderSide.isProtected && p2.moves[i].isZ) {
			alert('Although only possible while hacking, Z-Moves fully damage through protect without a Z-Crystal');
			zProtectAlerted = true;
		}
		p2.maxDamages.push({moveOrder: i, maxDamage: maxDamage});
		p2.maxDamages.sort(function (firstMove, secondMove) {
			return secondMove.maxDamage - firstMove.maxDamage;
		});
		$(resultLocations[1][i].move + " + label").text(p2.moves[i].name.replace(/Hidden Power.*/, "HP " + p2.moves[i].type)).attr("title", moveTip(p2.moves[i].name));
		//console.log(result); // debug
		setDamageText(resultLocations[1][i].damage, result.moveDesc(notation));
		//$(resultLocations[1][i].moveRate).text(result.moveRate(notation)); // TODO: one day....

		// BOTH
		var bestMove;
		if (fastestSide === "tie") {
			// Technically the order should be random in a speed tie, but this non-determinism makes manual testing more difficult.
			// battling.sort(function () { return 0.5 - Math.random(); });
			bestMove = battling[1].maxDamages[0].moveOrder;
			var chosenPokemon = battling[1] === p1 ? "0" : "1";
			bestResult = $(resultLocations[chosenPokemon][bestMove].move);
		} else {
			bestMove = battling[fastestSide].maxDamages[0].moveOrder;
			bestResult = $(resultLocations[fastestSide][bestMove].move);
		}
	}

	var aiOptions = createAiOptionsDict();
	var runAIPercentageCode = !($("#disableAiMovePercentage").is(":checked"));

	if (runAIPercentageCode) {
		var moveRates = calc.generateMoveDist(aiResults, aiOptions);

		for (var i = 0; i < moveRates.length; i++) {
			$("#resultMoveRateR" + (i + 1)).text((moveRates[i] * 100).toFixed(2) + "%");
		}
	}

	if ($('.locked-move').length) {
		bestResult = $('.locked-move');
	} else {
		stickyMoves.setSelectedMove(bestResult.prop("id"));
	}

	/* // COMMENTING OUT FOR NOW
	if (window.umami) {
		window.umami.track('Damage Calculation Performed');
	} */

	bestResult.prop("checked", true);
	bestResult.change();
	$("#resultHeaderL").text(p1.name + "'s moves vs. " + p2.name);
	$("#resultHeaderR").text(p2.name + "'s moves vs. " + p1.name);
	$("#resultHealthL").text("Foe " + p2.name + "'s Health");
	$("#resultHealthR").text("Foe " + p1.name + "'s Health");
	paintMatchups(p1, p2, p1field, p2field);
}

// "Matchups": while a panel's box is ticked, each sprite in it is marked from your side: in Team/Box each of your
// Pokémon vs the AI's active one, in Opposing team your active one vs each of theirs. data-you / data-it are "sure"
// (an OHKO on every roll) or "might" (on some rolls); data-it is "wall" when its best roll can't 3HKO you and you hit
// harder. data-speed is F, T or S (Trick Room ignored). The hover title gets each side's best hit and both Speeds.
function paintMatchups(p1, p2, p1field, p2field) {
	[["#trainer-mons", true], ["#opp-trainer-mons", false]].forEach(function (panel) {
		var on = $(panel[0] + " .matchups input").is(":checked");
		$(panel[0] + " img.trainer-pok").each(function () {
			if (this.dataset.title === undefined) this.dataset.title = this.title;
			this.title = this.dataset.title;
			delete this.dataset.you;
			delete this.dataset.it;
			delete this.dataset.speed;
			if (!on) return;
			try {
				var mon = createPokemon(this.dataset.id);
				if (mon.hasAbility("Unburden")) mon.abilityOn = false; // its item isn't used up yet
				var you = panel[1] ? bestHit(mon, p2, p1field) : bestHit(p1, mon, p1field);
				var it = panel[1] ? bestHit(p2, mon, p2field) : bestHit(mon, p1, p2field);
			} catch (e) {
				return; // no marks for a sprite whose set can't be built
			}
			var ko = function (h) { return h.sure ? "sure" : h.might ? "might" : ""; };
			if (ko(you)) this.dataset.you = ko(you);
			if (it.no3HKO && you.hi > it.hi) this.dataset.it = "wall";
			else if (ko(it)) this.dataset.it = ko(it);
			this.dataset.speed = you.spe > it.spe ? "F" : you.spe < it.spe ? "S" : "T";
			var line = function (who, h) { return who + ": " + h.move + " " + h.lo + " - " + h.hi + "%"; };
			this.title = [this.title, line("You", you), line("It", it), "Speed: " + you.spe + " vs " + it.spe].filter(Boolean).join("\n");
		});
	});
}

// The attacker's strongest move against the defender: lo / hi in % of max HP, rounded as the results board does.
// sure / might: some move OHKOs from the defender's current HP on every roll / on its best roll. no3HKO: no move 3HKOs.
function bestHit(attacker, defender, field) {
	var best = {move: "(No Move)", lo: 0, hi: 0, sure: false, might: false, no3HKO: true, spe: 0};
	attacker.moves.forEach(function (move) {
		var r = calc.calculate(gen, attacker, defender, move, field);
		var cur = r.defender.curHP(), max = r.defender.maxHP(), range = r.range();
		var lo = range[0] * move.hits, hi = range[1] * move.hits;
		var pct = function (d) { return Math.floor(d * 1000 / max) / 10; };
		if (pct(hi) > best.hi) Object.assign(best, {move: move.name, lo: pct(lo), hi: pct(hi)});
		best.sure = best.sure || lo >= cur;
		best.might = best.might || hi >= cur;
		best.no3HKO = best.no3HKO && hi * 3 < cur;
		best.spe = r.attacker.stats.spe;
	});
	return best;
}

// when different move selected, change strings
$(".result-move").change(function () {
	if (damageResults) {
		var result = findDamageResult($(this));
		if (result) {
			var desc = result.fullDesc(notation, false);
			if (desc.indexOf('--') === -1) desc += ' -- possibly the worst move ever';
			$("#mainResult").text(desc);
			$("#damageValues").html('<span class="dmg-label" title="Click to copy.">Possible damage amounts:</span> (' + displayDamageHits(result.damage) + ")");
		}
	}
});

// Each roll is a button that takes that much off the defender's HP; "Concise" drops repeated rolls.
function displayDamageHits(damage) {
	var concise = $("#concise-damage").is(":checked");
	function rolls(list) {
		if (typeof list === 'number') list = [list];
		if (concise) list = list.filter(function (n, i) { return list.indexOf(n) === i; });
		return list.map(function (n) {
			return '<button type="button" class="dmg-roll" data-dmg="' + n + '" title="Subtract from HP">' + n + '</button>';
		}).join(', ');
	}
	// Fixed or Standard Damage
	if (typeof damage === 'number' || damage.length > 2) return rolls(damage);
	// Parental Bond Damage (fixed or rolled)
	return '1st Hit: ' + rolls(damage[0]) + '; 2nd Hit: ' + rolls(damage[1]);
}

// Same as typing the HP into the panel's box (".current-hp" by default, or ".percent-hp"), but keeps the
// selected move instead of jumping to the best one.
function setCurrentHP(poke, hp, box) {
	var picked = $("input[name=resultMove]:checked");
	$(poke + " " + (box || ".current-hp")).val(hp).keyup(); // the keyup handler clamps, fills in the other box and recalcs
	picked.prop("checked", true).change();
	stickyMoves.setSelectedMove(picked.attr("id"));
}

$("#damageValues").on("click", ".dmg-roll", function () {
	var defender = $("input[name=resultMove]:checked").attr("id").indexOf("resultMoveL") === 0 ? "#p2" : "#p1";
	setCurrentHP(defender, $(defender + " .current-hp").val() - $(this).data("dmg"));
});
$("#concise-damage").change(function () {
	$("input[name=resultMove]:checked").change();
});
// Clicking a summary plate's HP bar heals that side back to full.
$(".rf-plate-heal").click(function () {
	var poke = $(this).closest("#move-result-subgroupL").length ? "#p1" : "#p2";
	setCurrentHP(poke, $(poke + " .max-hp").first().text());
});
// Typing HP or % on a summary plate fills in the same box on that side's Pokémon panel.
$(".rf-plate-cur, .rf-plate-pct").on("focus", function () { $(this).select(); }).on("input", function () {
	var poke = $(this).closest("#move-result-subgroupL").length ? "#p1" : "#p2";
	setCurrentHP(poke, $(this).val(), $(this).hasClass("rf-plate-pct") ? ".percent-hp" : ".current-hp");
});

function findDamageResult(resultMoveObj) {
	var selector = "#" + resultMoveObj.attr("id");
	for (var i = 0; i < resultLocations.length; i++) {
		for (var j = 0; j < resultLocations[i].length; j++) {
			if (resultLocations[i][j].move === selector) {
				return damageResults[i][j];
			}
		}
	}
}

function checkStatBoost(p1, p2) {
	if ($('#StatBoostL').prop("checked")) {
		for (var stat in p1.boosts) {
			if (stat === 'hp') continue;
			p1.boosts[stat] = Math.min(6, p1.boosts[stat] + 1);
		}
	}
	if ($('#StatBoostR').prop("checked")) {
		for (var stat in p2.boosts) {
			if (stat === 'hp') continue;
			p2.boosts[stat] = Math.min(6, p2.boosts[stat] + 1);
		}
	}
}

function calculateAllMoves(gen, p1, p1field, p2, p2field) {
	checkStatBoost(p1, p2);
	var results = [[], []];
	for (var i = 0; i < 4; i++) {
		results[0][i] = calc.calculate(gen, p1, p2, p1.moves[i], p1field);
		results[1][i] = calc.calculate(gen, p2, p1, p2.moves[i], p2field);
	}
	//console.log(results); // DEBUG
	return results;
}

$(".mode").change(function () {
	var params = new URLSearchParams(window.location.search);
	params.set('mode', $(this).attr("id"));
	var mode = params.get('mode');
	if (mode === 'randoms') {
		window.location.replace('randoms' + linkExtension + '?' + params);
	} else if (mode === 'one-vs-one') {
		window.location.replace('index' + linkExtension + '?' + params);
	} else {
		window.location.replace('honkalculate' + linkExtension + '?' + params);
	}
});

$(".notation").change(function () {
	performCalculations();
});

// Speed capsule (or the stacked board's "Moves first"): drop any locked move and recalc, which picks the faster side's strongest move as choosing a Pokémon does.
$("#rfSpeed, .rf-plate-first").click(function () {
	stickyMoves.clearStickyMove();
	performCalculations();
});

$(document).ready(function () {
	var params = new URLSearchParams(window.location.search);
	var m = params.get('mode');

	if (m) {
		if (m !== 'one-vs-one' && m !== 'randoms') {
			window.location.replace('honkalculate' + linkExtension + '?' + params);
		} else {
			if ($('#randoms').prop('checked')) {
				if (m === 'one-vs-one') {
					window.location.replace('index' + linkExtension + '?' + params);
				}
			} else {
				if (m === 'randoms') {
					window.location.replace('randoms' + linkExtension + '?' + params);
				}
			}
		}
	}

	// Initialize AI options persistence
	initAiOptionsPersistence();

	$("#disableAiMovePercentage").change(function () {
		var disableAiMovePercentage = $(this).is(":checked");
		if (disableAiMovePercentage) {
			hideAiOptionsAndDisclaimers();
			hideAiPercentages();
		} else {
			// turn on ai options and disclaimers
			showAiOptionsAndDisclaimers();
			setAiOptionAndDisclaimVisibility('p2');

			showAIPercentages();
		}
	});

	updateSearchVisibility($("#toggleSearch").is(":checked"));

	$("#toggleSearch").change(function () {
		var showSearch = $(this).is(":checked");
		updateSearchVisibility(showSearch);
	});

	function updateSearchVisibility(showSearch) {
		if (showSearch) {
			$(".search-inline").show();
		} else {
			$(".search-inline").hide();
		}
	}

	updateRangeCompareVisibility($("#rangeCompare").is(":checked"));

	$("#rangeCompare").change(function () {
		var rangeCompare = $(this).is(":checked");
		updateRangeCompareVisibility(rangeCompare);
	});

	function updateRangeCompareVisibility(rangeCompare) {
		if (rangeCompare) {
			// $(".wrapper").css({"width": "1685px"});
			$(".range-compare").show();
		} else {
			// $(".wrapper").css({"width": "1285px"});
			$(".range-compare").hide();
		}
		// Update add buttons visibility based on Range Compare state
		if (typeof ensureAddButtons === 'function') {
			ensureAddButtons();
		}
		// Update target buttons visibility based on Range Compare state
		if (rangeCompare) {
			$("#targetLeft, #targetRight").show();
		} else {
			$("#targetLeft, #targetRight").hide();
		}
	}


	function setBoxPosition(onTop) {
		var elements = [$('#trainer-mons').parent(), $('#opp-trainer-mons').parent()];

		for (var i = 0; i < elements.length; i++) {
			var $e = elements[i];
			if (onTop) {
				$e.prev().insertAfter($e); // move up
			} else {
				$e.next().insertBefore($e); // move down
			}
		}
	}

	$("#teamsOnTop").change(function () {
		var onTop = $(this).is(":checked");

		setBoxPosition(onTop);
	});

	if ($("#teamsOnTop").is(":checked")) {
		$("#teamsOnTop").change();
	}

	setBoxPosition($("#teamsOnTop").is(":checked"));

	// clear search if escape pressed
	document.onkeydown = function (evt) {
		evt = evt || window.event;
		var isEscape = evt.key === 'Escape';
		if (isEscape && $("#search").is(":focus")) {
			$('#search').val('');
		}
	};

	// Filters mons in players sections based on the search input.
	$("#search").on('input keyup change', function () {
		var q = ($(this).val() || '').trim().toLowerCase();
		var $targets = $('#team-poke-list img.trainer-pok, #box-poke-list img.trainer-pok, #box-poke-list2 img.trainer-pok, #trash-box img.trainer-pok');

		// If targets aren't loaded return
		if ($targets.length === 0) {
			return;
		}

		$targets.each(function () {
			var dataId = (this.dataset && this.dataset.id) ? this.dataset.id.split("(")[0].trim() : '';

			var haystack = (dataId).toLowerCase();

			// Hamilton Alaska now show Arcanine Hisui, etc.
			for (const key in NAME_SEARCH_OVERRIDES) {
				if (haystack.indexOf(key) !== -1) {
					haystack = haystack.concat(" ", NAME_SEARCH_OVERRIDES[key]);
				}
			}

			// set display to none if query doesn't match
			if (q.length === 0 || haystack.indexOf(q) !== -1) {
				this.style.display = '';
			} else {
				this.style.display = 'none';
			}
		});
	});

	$(".calc-trigger").bind("change keyup", function (ev) {
		/*
			This prevents like 8 performCalculations out of 8 that were useless
			without causing bugs (so far)
		*/
		if (window.NO_CALC) {
			return;
		}

		performCalculations();
	});

	performCalculations();
});

/* Click-to-copy function */
$("#mainResult").click(function () {
	navigator.clipboard.writeText($("#mainResult").text()).then(function () {
		document.getElementById('tooltipText').style.visibility = 'visible';
		setTimeout(function () {
			document.getElementById('tooltipText').style.visibility = 'hidden';
		}, 2000);
	});
});

$("#damageValues").on("click", ".dmg-label", function () {
	navigator.clipboard.writeText(`(${$("#damageValues").text().split('(')[1]}`).then(function () {
		document.getElementById('smallTooltipText').style.visibility = 'visible';
		setTimeout(function () {
			document.getElementById('smallTooltipText').style.visibility = 'hidden';
		}, 2000);
	});
});
