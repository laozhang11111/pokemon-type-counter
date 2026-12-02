// Run with a directory containing @pkmn/dex@0.11.0 and an output path.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [runtime, output] = process.argv.slice(2);
if (!runtime || !output) throw Error('Usage: node export-pvp-dex.mjs RUNTIME_DIRECTORY OUTPUT_JSON');
const { Dex } = await import(pathToFileURL(path.resolve(runtime, 'node_modules/@pkmn/dex/build/index.mjs')));
const data = Object.fromEntries([5, 6, 7, 8, 9].map((generation) => {
  const dex = Dex.forGen(generation);
  return [generation, { moves: dex.moves.all(), items: dex.items.all() }];
}));
fs.writeFileSync(output, JSON.stringify(data));
