import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const load = (name) => JSON.parse(fs.readFileSync(new URL(`../public/assets/${name}`, import.meta.url), 'utf8'));
const audit = load('pvp-audit.json');
const bundle = load('pvp-catalog.json');
test('audits every national dex entry with six plausible base stats and canonical types', () => {
  assert.equal(audit.national.length, 1025);
  assert.deepEqual(audit.national.map((x) => x.dex), Array.from({ length: 1025 }, (_, i) => i + 1));
  for (const entry of audit.national) {
    assert.ok(entry.types.length > 0 && entry.types.length <= 2, entry.name);
    assert.deepEqual(Object.keys(entry.stats).sort(), ['atk', 'def', 'hp', 'spa', 'spd', 'spe']);
    for (const stat of Object.values(entry.stats)) assert.ok(Number.isInteger(stat) && stat > 0 && stat <= 255, entry.name);
  }
  assert.equal(bundle.profiles['landorus-therian'].stats.spe, 91);
  assert.equal(bundle.profiles.sandslash.stats.def, 110);
  assert.equal(bundle.profiles['sandslash-alola'].stats.def, 120);
  assert.deepEqual(bundle.profiles.sandslash.types, ['ground']);
  assert.deepEqual(bundle.profiles['sandslash-alola'].types, ['ice', 'steel']);
});
test('preserves generation identity, full distributions and details across recommendation references', () => {
  for (const key of bundle.available) {
    const modes = load(`pvp/${key}.json`);
    for (const mode of Object.values(modes)) {
      const gen = mode.format.startsWith('gen9') ? 9 : 8;
      assert.ok(mode.format.startsWith(`gen${gen}`));
      for (const kind of ['moves', 'items']) {
        assert.ok(mode[kind].length > 0);
        let previous = Infinity;
        for (const row of mode[kind]) {
          assert.ok(row.ref.startsWith(`${gen}:`), key);
          assert.ok(row.percentage <= previous && row.percentage > 0 && row.percentage <= 100, key);
          const choice = bundle.choices[row.ref];
          assert.ok(choice?.nameZh && choice.effectZh, row.ref);
          if (kind === 'moves') assert.ok(choice.detailsZh.length > 0, row.ref);
          previous = row.percentage;
        }
      }
    }
  }
  assert.equal(load('pvp/amoonguss.json').single.format, 'gen9bssregg');
  assert.equal(load('pvp/amoonguss.json').double.format, 'gen9vgc2025regg');
  assert.equal(load('pvp/aegislash-shield.json').single.format, 'gen8ou');
});
