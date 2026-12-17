// one-home wave: prompt-it only reads other stages' folders, so the gate is prose-level.
// Run: node --test plugins/prompt-it/tests/one-home.test.mjs
// Authored by DevOtts (https://github.com/DevOtts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = join(PLUGIN, '..', '..');
const read = (p) => readFileSync(join(REPO, p), 'utf8');
const SKILL = 'plugins/prompt-it/skills/prompt-it/SKILL.md';

function shipped() {
  const out = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) { if (n !== 'tests') walk(p); } else out.push(p); } };
  walk(PLUGIN);
  out.push(join(REPO, 'README.md'), join(REPO, 'SKILL.md'));
  return out;
}

test('OH-01 grep gate: an old prefix appears only on a line that says it is legacy/fallback', () => {
  const OLD = /\.plan-it\/|\.taskstate|\.build-it-reports|\.fable-it-reports|\.review-it\b|\.conclude-it|\.deploy-it/;
  const ok = /\| `\.do-it\/|legacy|until `do-it migrate`|not yet migrated|old folder|Old folder|older ledgers/i;
  const hits = [];
  for (const f of shipped()) readFileSync(f, 'utf8').split('\n').forEach((l, i) => { if (OLD.test(l) && !ok.test(l)) hits.push(`${relative(REPO, f)}:${i + 1}: ${l.slice(0, 110)}`); });
  assert.deepEqual(hits, []);
});

test('OH-02 the one-home paths are named in SKILL.md (both copies)', () => {
  for (const p of [SKILL, 'SKILL.md']) {
    const s = read(p);
    for (const need of ['.do-it/build/state/', '.do-it/build/reports/', '.do-it/review/state/', '.do-it/plan/', '.agents/history/index.md', 'INDEX.md', 'type: Prompt', 'until `do-it migrate`'])
      assert.ok(s.includes(need), `${p} names ${need}`);
  }
});

test('OH-03 version 1.2.0 is in sync and the DevOtts authorship survives', () => {
  const plugin = JSON.parse(read('plugins/prompt-it/.claude-plugin/plugin.json'));
  const market = JSON.parse(read('.claude-plugin/marketplace.json'));
  assert.equal(plugin.version, '1.2.0');
  assert.equal(market.plugins.find((x) => x.name === 'prompt-it').version, '1.2.0');
  for (const p of [SKILL, 'SKILL.md']) {
    const s = read(p);
    assert.match(s, /^version: 1\.2\.0$/m);
    assert.match(s, /^author: DevOtts$/m);
    assert.match(s, /^author_url: https:\/\/github\.com\/DevOtts$/m);
    assert.ok(s.trimEnd().endsWith('_Authored by [DevOtts](https://github.com/DevOtts)._'));
  }
  assert.match(read('CHANGELOG.md'), /^## 1\.2\.0 — 2026-12-17$/m);
});

test('OH-04 prompt-it has no script that writes into a stage folder', () => {
  const writers = shipped().filter((f) => f.endsWith('.mjs') && !f.includes('menu-visibility'));
  assert.deepEqual(writers.map((f) => relative(REPO, f)), []);
});
