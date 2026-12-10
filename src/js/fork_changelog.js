// Renders the repo's CHANGELOG.md for the "This version" tab. Handles the subset that file uses:
// "## " and "### " headings, "- " bullets, plain lines, **bold**, `code` and [links](https://...).
function renderForkChangelog(md) {
	var esc = function (s) {
		return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
	};
	var inline = function (s) {
		return esc(s)
			.replace(/`([^`]+)`/g, "<code>$1</code>")
			.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
			.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" class="links-lighten" target="_blank" rel="noopener">$1</a>');
	};
	// the intro above the first release heading is for contributors, not calc users
	var lines = md.slice(Math.max(0, md.search(/^## /m))).split(/\r?\n/);
	var html = "", inList = false;
	lines.forEach(function (line) {
		var bullet = /^- (.*)/.exec(line);
		if (inList && !bullet) {
			html += "</ul>";
			inList = false;
		}
		if (bullet) {
			if (!inList) html += "<ul>";
			inList = true;
			html += "<li>" + inline(bullet[1]) + "</li>";
		} else if (/^### /.test(line)) {
			html += "<h5>" + inline(line.slice(4)) + "</h5>";
		} else if (/^## /.test(line)) {
			html += "<h4>" + inline(line.slice(3)) + "</h4>";
		} else if (line.trim()) {
			html += "<p>" + inline(line) + "</p>";
		}
	});
	return html + (inList ? "</ul>" : "");
}

/* global module */ // scripts/test_fork_changelog.js loads this file in Node
if (typeof module !== "undefined") module.exports = renderForkChangelog;
