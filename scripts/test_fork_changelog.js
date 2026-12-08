// Run: node scripts/test_fork_changelog.js
const assert = require("assert");
const render = require("../src/js/fork_changelog.js");

const link = '<a href="https://example.com/2" class="links-lighten" target="_blank" rel="noopener">#2</a>';
assert.strictEqual(
	render("# Changelog\r\n\r\nIntro for contributors.\r\n\r\n## Unreleased\r\n\r\n### Added\r\n- A **Live** `x.js` [#2](https://example.com/2) <b>\r\n- second\r\n\r\n## 2026-12-07: Old\r\nplain line\r\n"),
	"<h4>Unreleased</h4><h5>Added</h5><ul><li>A <strong>Live</strong> <code>x.js</code> " + link + " &lt;b&gt;</li><li>second</li></ul>" +
	"<h4>2026-12-07: Old</h4><p>plain line</p>"
);
// only http(s) links become anchors
assert(!render("## x\n- [bad](javascript:alert(1))").includes("<a"));
// a file with no release heading still renders
assert.strictEqual(render("- one"), "<ul><li>one</li></ul>");
// the real file renders without leaking the contributor intro
const real = render(require("fs").readFileSync(require("path").join(__dirname, "..", "CHANGELOG.md"), "utf8"));
assert(real.startsWith("<h4>Unreleased</h4>") && !real.includes("Each PR adds its changes"));
console.log("fork changelog: ok");
