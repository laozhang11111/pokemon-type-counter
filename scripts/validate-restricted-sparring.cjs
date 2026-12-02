const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const packageDirectory = process.argv[2];
if (!packageDirectory) throw Error('Usage: node scripts/validate-restricted-sparring.cjs PATH_TO_PKMN_SIM');
const { Dex, TeamValidator } = require(path.resolve(packageDirectory));
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'guides/restricted-sparring-sets.json'), 'utf8'));
const guide = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/restricted-sparring.json'), 'utf8'));
assert.equal(Object.keys(data).length, 18);
for (const [type, team] of Object.entries(data)) {
  assert.equal(team.length, 3);
  for (const set of team) assert.ok(Dex.mod('gen8').species.get(set.species).types.map(t => t.toLowerCase()).includes(type));
  const errors = new TeamValidator('gen8battlestadiumsingles').validateTeam(team);
  assert.equal(errors, null, `${type}: ${JSON.stringify(errors)}`);
  const published = guide.teams.find(t => t.type === type);
  published.pokemon.forEach((row, i) => {
    assert.deepEqual(row.moves.map(m => m.name), team[i].moves);
    assert.equal(row.order, i + 1);
  });
}
console.log('18 shared-type teams / 54 slots passed Gen 8 legality and published moveset checks.');
