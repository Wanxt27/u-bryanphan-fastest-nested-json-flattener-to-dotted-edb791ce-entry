// Fast nested JSON flattener: one JSON.parse, a path trie that interns each
// dotted column name once, sparse rows emitted with comma gaps.
// Reads the only file in /input, writes the matching .out file in /output.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const inDir = process.env.INPUT_DIR || '/input';
const outDir = process.env.OUTPUT_DIR || '/output';
const inName = readdirSync(inDir).find((n) => n.endsWith('.in'));
const rows = JSON.parse(readFileSync(inDir + '/' + inName, 'utf8'));

const names = []; // provisional column index -> dotted name
const colByName = new Map(); // dotted name -> provisional index
const root = { next: new Map(), name: '', col: -1 };
const outRows = []; // per row: flat [provisionalIndex, cell, ...]
const NEEDS_QUOTE = /[",\n\r]/;

function cellOf(v) {
  if (v === null) return '';
  const t = typeof v;
  if (t === 'string') {
    return NEEDS_QUOTE.test(v) ? '"' + v.replaceAll('"', '""') + '"' : v;
  }
  if (t === 'object') {
    // Arrays stay whole as compact JSON; that text always holds a comma,
    // quote, or bracket pair, so quote-check it like any other field.
    const s = JSON.stringify(v);
    return NEEDS_QUOTE.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  }
  return String(v); // number (JSON.stringify form) or boolean
}

function walk(obj, node, flat) {
  for (const k in obj) {
    const v = obj[k];
    let child = node.next.get(k);
    if (child === undefined) {
      child = {
        next: new Map(),
        name: node.name === '' ? k : node.name + '.' + k,
        col: -1,
      };
      node.next.set(k, child);
    }
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, child, flat); // plain object: flatten; {} adds nothing
    } else {
      if (child.col < 0) {
        // A dotted key and the same nested path share one column, so the
        // registry is keyed by the full dotted name, not by the trie node.
        let col = colByName.get(child.name);
        if (col === undefined) {
          col = names.length;
          colByName.set(child.name, col);
          names.push(child.name);
        }
        child.col = col;
      }
      flat.push(child.col, cellOf(v));
    }
  }
}

for (let i = 0; i < rows.length; i++) {
  const flat = [];
  walk(rows[i], root, flat);
  outRows.push(flat);
}

const sorted = names.slice().sort(); // JS default: UTF-16 code-unit order
const nCols = sorted.length;
const remap = new Int32Array(nCols); // provisional index -> final position
for (let i = 0; i < nCols; i++) remap[colByName.get(sorted[i])] = i;

const parts = new Array(outRows.length + 1);
parts[0] =
  sorted
    .map((n) => (NEEDS_QUOTE.test(n) ? '"' + n.replaceAll('"', '""') + '"' : n))
    .join(',') + '\n';

for (let r = 0; r < outRows.length; r++) {
  const flat = outRows[r];
  const cells = flat.length / 2;
  if (cells * 2 >= nCols) {
    // Dense row: fill a full-width array and join once.
    const dense = new Array(nCols).fill('');
    for (let j = 0; j < flat.length; j += 2) dense[remap[flat[j]]] = flat[j + 1];
    parts[r + 1] = dense.join(',') + '\n';
  } else {
    // Sparse row: order the few cells by final position, pad with commas.
    const order = new Array(cells);
    for (let j = 0; j < cells; j++) order[j] = j * 2;
    order.sort((a, b) => remap[flat[a]] - remap[flat[b]]);
    // Commas before a cell at position p: p for the first cell (that many
    // empty fields lead), p minus the previous cell's position after that
    // (one separator plus one per empty field between). Trailing commas
    // fill the line out to nCols fields; an all-empty row is nCols-1 commas.
    let line = '';
    let pos = 0;
    for (let j = 0; j < cells; j++) {
      const at = order[j];
      const p = remap[flat[at]];
      line += ','.repeat(p - pos) + flat[at + 1];
      pos = p;
    }
    parts[r + 1] = line + ','.repeat(nCols - 1 - pos) + '\n';
  }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + '/' + inName.slice(0, -3) + '.out', parts.join(''));
