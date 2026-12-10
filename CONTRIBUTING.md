# Contributing

Thank you for your interest in the calculator! If you aren't familiar with programming, there are still many ways you can help! Every bug report, every feature suggestion, all documentation and project management work is all real work and valued!

## Ways to contribute

- [Feature Requests and Bug Reports](#github-issues)
- [Documentation, Organization](#documentation)
- [Development](#development)

## Github Issues

If you have feature requests, bug reports, or anything else you think could make this project better, please leave a github issue. You can find the button near the top of the page on github, or at [this link](https://github.com/SylmarDev/syl-rnb-calc/issues), as well as on the calculator under "Report an Issue". To create an issue, choose the "New Issue" button.

From there you can give it a title and label it, and write up a description. Be descriptive! You can even add images to this to help me better understand what the issue/request is.

## Documentation

I have various markdown files I need to get to and parse through in this repo with ideas and speculation on where to go from here with the calculator. This very file needs updated with better descriptions!

## Development

To build locally, run ``node build`` in the root directory (alternatively, run ``node server.js`` from root to run the server). You will need to do this to have changes apply when working. Then you can navigate to the dist/ folder instance of ``index.template.html``. Please make sure all PR's build!

Feel free to make a branch and target your pull requests to ``dev``. I can't promise I'll accept changes, but as this project is [MIT Licensed](LICENSE.md) you are free to make your own modifications. I value configurability, and ease of use to make this project usable for all players regardless of how many features they want to use.

## Tests

The calc's tests live in `calc/src/test/`. Install with `cd calc && npm ci --ignore-scripts`, then run jest directly with `node node_modules/jest/bin/jest.js <pattern>`. `npm test` rebuilds `calc/dist` and lints first, and `npx jest` can fail on Windows.

### Golden tests

`ai.golden.test.ts` locks in what the Run & Bun AI move choice (`calc/src/ai.ts`) and the damage calc output today: damage rolls, descriptions and "AI chooses" percentages for 41 real trainer sets against six player Pokémon, plus cases for each AI option, field condition and HP, status or boost state. They don't say the numbers are right, only that they haven't changed. CI runs them on every pull request to `main`.

```
node node_modules/jest/bin/jest.js ai.golden
```

If one fails and you didn't mean to change AI or damage behaviour, the diff shows what moved. If you did mean to, check the diff shows only what you intended, rerun with `-u`, and commit the updated snapshot in `calc/src/test/__snapshots__/`.

### Upstream tests

The other test files come from Smogon's damage-calc. On `main`, 74 of their 150 tests fail, all in `calc.test.ts` and `data.test.ts`. That's the fork's deliberate changes, not bugs: descriptions show IVs where upstream shows EVs ("31 SpA" where upstream expects "0 SpA"), and the fork changed species and move data and some mechanics, so some damage numbers differ too. They're left as upstream wrote them and CI doesn't run them. Don't change calc logic to make them pass.

## Contact

You can reach me on discord or twitch at ``PrincessSylmar`` if you'd like to talk more about contributing, the calculator, or have any questions.