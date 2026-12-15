# One Parse, Trie-Interned Columns

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Wanxt27/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce-entry/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Wanxt27/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce-entry/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Fast nested-JSON-to-CSV flattener for the make.fun bounty
"Fastest Nested JSON Flattener to Dotted CSV"
(https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce):
least CPU time wins, output compared byte for byte.

Approach: a single native `JSON.parse` of the whole input, then one walk
per row. A path trie keyed by key segment interns each dotted column name
exactly once, so repeated schemas never rebuild dotted strings; a registry
keyed by the full dotted name makes a dotted key and the same nested path
share one column. Cells are converted during the walk (strings as-is,
arrays as compact `JSON.stringify`, null/missing empty, quoting only where
a comma, quote, LF or CR forces it). Columns are sorted once with
JavaScript's default UTF-16 order, provisional indices are remapped to
final positions, and each row is emitted either as a dense join or, when
sparse, as ordered cells padded with comma gaps — no full-width array for
wide tables. Every run writes byte-identical output.

Run: `node main.ts` reads the only file in `/input` and writes the
matching `.out` file in `/output`. Standard library only, no network.
