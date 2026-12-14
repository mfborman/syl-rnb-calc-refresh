/*
* Presentation only (index.html): reads the calc's rendered results after each calculation and
* paints damage bars, severity, type stripes and the HP/speed plates. It never feeds back into the calc.
*/
(function () {
	function range(text) {
		var m = /(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)\s*(%|px)/.exec(text || "");
		if (!m) return null;
		var k = m[3] === "px" ? 100 / 48 : 1; // pixel notation is out of 48
		return [m[1] * k, m[2] * k];
	}
	function clamp(n) { return Math.max(0, Math.min(100, n)); }
	// Same thresholds as drawHealthBar on the Pokémon card (and the games): >50% green, >20% yellow, else red.
	function band(pct) { return pct > 50 ? "high" : pct > 20 ? "mid" : "low"; }
	// The calc reads .current-hp (the % box is rounded), so bars and plates use it too.
	function hp(poke) {
		var cur = parseInt($(poke + " .current-hp").val()), max = parseInt($(poke + " .max-hp").first().text());
		return {cur: cur, max: max, pct: max > 0 ? clamp(100 * cur / max) : 100};
	}

	function paintMoves(s) {
		var me = s === "L" ? "#p1" : "#p2", foe = s === "L" ? "#p2" : "#p1";
		var foeHp = hp(foe).pct;
		var rows = [], rates = [];
		for (var i = 1; i <= 4; i++) {
			var row = $("#resultMove" + s + i).closest(".rf-row");
			var d = range($("#resultDamage" + s + i).text());
			var sev = !d || d[1] <= 0 ? "none" : d[0] >= foeHp ? "ko" : d[1] >= foeHp ? "maybe" : d[1] * 2 >= foeHp ? "half" : "chip";
			var rate = parseFloat($("#resultMoveRate" + s + i).text());
			row.attr("data-sev", sev).attr("data-type", $(me + " .move" + i + " select.move-type").val() || "");
			row[0].style.setProperty("--ai", (rate > 0 ? rate : 0) + "%");
			// Foe's HP bar after the hit: damage comes off the right end of current HP, min roll first, then up to the max roll.
			var bar = row.children(".rf-hp");
			if (!bar.length) bar = $('<span class="rf-hp" aria-hidden="true"></span>').appendTo(row);
			var leftLo = clamp(foeHp - (d ? d[0] : 0)), leftHi = clamp(foeHp - (d ? d[1] : 0));
			bar.attr("data-after", band(leftHi));
			bar[0].style.setProperty("--cur", foeHp + "%");
			bar[0].style.setProperty("--left-lo", leftLo + "%");
			bar[0].style.setProperty("--left-hi", leftHi + "%");
			rows.push(row);
			rates.push(rate > 0 ? rate : 0);
		}
		var top = Math.max.apply(null, rates);
		for (var j = 0; j < 4; j++) rows[j].toggleClass("rf-top", top > 0 && rates[j] === top);
	}

	function paintPlate(s, first) {
		var poke = s === "L" ? "#p1" : "#p2";
		var head = $("#move-result-subgroup" + s + " .result-move-header");
		var h = hp(poke);
		head.find(".rf-hpbar > span").css("width", h.pct + "%").attr("data-hp", band(h.pct));
		head.find(".rf-plate-cur").val(h.cur);
		head.find(".rf-plate-max").text(h.max);
		head.find(".rf-plate-pct").val($(poke + " .percent-hp").val());
		head.find(".rf-plate-spe").text("Spe " + $(poke + " .sp .totalMod").text());
		head.find(".rf-plate-first").text(first);
		var src = $(s === "L" ? "#p1mon" : "#p2mon").attr("src");
		head.find(".rf-plate-sprite").attr("src", src || "");
		head.find(".rf-plate-link").attr({href: $(poke + " .rf-mon-link").attr("href"), title: $(poke + " .rf-mon-link").attr("title")}).toggle(!!src);
	}

	// The Speed capsule at the top of the board: both Speed stats, the side that moves first filled in.
	function paintSpeed(spe, first) {
		var box = $("#rfSpeed"), tr = $("#trickroom").is(":checked");
		var name = function (s) { return $("#resultHeader" + s).text().split("'s moves")[0]; };
		box.attr("data-first", first);
		box.children("[data-side=L]").text(spe[0]);
		box.children("[data-side=R]").text(spe[1]);
		box.attr("aria-label", "Speed: " + name("L") + " " + spe[0] + ", " + name("R") + " " + spe[1] + (tr ? ", Trick Room" : "") + ". " +
			(first === "tie" ? "Speed tie." : name(first) + " moves first."));
	}

	var FIELD_TAGS = {trickroom: "Trick Room", magicroom: "Magic Room", wonderroom: "Wonder Room", gravity: "Gravity"};

	function paint() {
		paintMoves("L");
		paintMoves("R");
		// Same rule performCalculations uses for turn order: higher Speed first, reversed under Trick Room.
		var spe = [parseFloat($("#p1 .sp .totalMod").text()), parseFloat($("#p2 .sp .totalMod").text())];
		var tie = spe[0] === spe[1], p1First = (spe[0] > spe[1]) !== $("#trickroom").is(":checked");
		paintPlate("L", tie ? "Speed tie" : p1First ? "Moves first" : "");
		paintPlate("R", tie ? "Speed tie" : p1First ? "" : "Moves first");
		paintSpeed(spe, tie ? "tie" : p1First ? "L" : "R");
		var picked = $("input[name=resultMove]:checked").closest(".rf-row");
		// "Harsh Sunshine" -> data-wx="harsh-sunshine"; no weather drops the attribute and the card's texture.
		var wx = $("input:radio[name='weather']:checked").val();
		var terrain = $("input:checkbox[name='terrain']:checked").val(); // "Electric", "Grassy", "Misty" or "Psychic"
		$(".main-result-group").attr("data-sev", picked.attr("data-sev") || "none").attr("data-wx", wx ? wx.toLowerCase().replace(/ /g, "-") : null)
			.attr("data-terrain", terrain ? terrain.toLowerCase() : null);
		// Room effects and Gravity: a grey tag each under the Speed capsule.
		$("#rfFieldTags").html($.map(FIELD_TAGS, function (name, id) {
			return $("#" + id).is(":checked") ? '<span class="rf-field-tag">' + name + "</span>" : null;
		}).join(""));
	}

	var queued = false;
	function schedule() {
		if (queued) return;
		queued = true;
		setTimeout(function () { queued = false; paint(); }, 0);
	}

	// Hook up now, not on ready: the first calc runs in an earlier ready handler, and a throwing
	// ready handler elsewhere would otherwise stop this one from ever running.
	var observer = new MutationObserver(schedule);
	$("[id^=resultDamage], [id^=resultMoveRate], #mainResult").each(function () {
		observer.observe(this, {childList: true, characterData: true, subtree: true});
	});
	$("#p1mon, #p2mon").each(function () { observer.observe(this, {attributes: true, attributeFilter: ["src"]}); });
	$(document).on("change", "#trickroom, input[name=resultMove]", schedule);
	schedule();
})();
