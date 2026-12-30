import assert from 'node:assert/strict';
import { test } from 'node:test';

import { catalogue } from '../src/domaine/catalogue.ts';
import { jourDeSemaine, jourLocal } from '../src/domaine/dates.ts';
import { muscles } from '../src/domaine/exercices.ts';
import { etatIntervalles } from '../src/domaine/intervalles.ts';
import { ecrireDuree, ecrireNombre, lireNombre } from '../src/domaine/nombres.ts';
import { prochaineDeRotation, reposApres } from '../src/domaine/seance.ts';

test('nombres : la virgule marche et le vide reste vide', () => {
  assert.equal(lireNombre('62,5'), 62.5);
  assert.equal(lireNombre(' 60 '), 60);
  assert.equal(lireNombre('0'), 0);
  for (const s of ['', ' ', ',', 'abc', '-5', '1,2,3']) assert.equal(lireNombre(s), null);
  assert.equal(ecrireNombre(62.5), '62,5');
  assert.equal(ecrireNombre(null), '');
  assert.equal(ecrireDuree(84_000), '1:24');
  assert.equal(ecrireDuree(3_661_000), '1:01:01');
});

test('dates : jour local, semaine du lundi au dimanche', () => {
  assert.equal(jourLocal(new Date(2027, 0, 1, 0, 5)), '2027-01-01');
  assert.equal(jourLocal(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  assert.equal(jourDeSemaine(new Date(2026, 11, 28)), 1);
  assert.equal(jourDeSemaine(new Date(2027, 0, 3)), 7);
});

test('superset : le repos ne part qu’après le dernier exercice', () => {
  const exos = [
    { repos_s: 90, enchaine_suivant: 1 },
    { repos_s: 60, enchaine_suivant: 0 },
    { repos_s: 0, enchaine_suivant: 0 },
    { repos_s: 45, enchaine_suivant: 1 },
  ];
  assert.deepEqual(exos.map((_, i) => reposApres(exos, i)), [null, 60, null, 45]);
});

test('rotation : enchaîne puis recommence', () => {
  const s = [{ id: 3 }, { id: 8 }, { id: 5 }];
  assert.equal(prochaineDeRotation(s, null)?.id, 3);
  assert.equal(prochaineDeRotation(s, 8)?.id, 5);
  assert.equal(prochaineDeRotation(s, 5)?.id, 3);
  assert.equal(prochaineDeRotation(s, 99)?.id, 3);
  assert.equal(prochaineDeRotation([], null), null);
});

test('intervalles : phases, limites et fin', () => {
  const tabata = { mode: 'tabata', travail_s: 20, repos_s: 10, tours: 8 } as const;
  assert.deepEqual(etatIntervalles(tabata, 0), { phase: 'travail', tour: 1, tours: 8, restant_ms: 20_000 });
  assert.deepEqual(etatIntervalles(tabata, 20_000), { phase: 'repos', tour: 1, tours: 8, restant_ms: 10_000 });
  assert.equal(etatIntervalles(tabata, 30_000).tour, 2);
  assert.equal(etatIntervalles(tabata, 229_999).phase, 'travail');
  assert.equal(etatIntervalles(tabata, 230_000).phase, 'fini');
  assert.equal(etatIntervalles({ mode: 'emom', minutes: 3 }, 60_000).tour, 2);
  assert.equal(etatIntervalles({ mode: 'amrap', minutes: 12 }, 719_000).restant_ms, 1000);
});

test('catalogue : identifiants uniques et muscles connus', () => {
  assert.equal(new Set(catalogue.map((e) => e.id)).size, catalogue.length);
  for (const e of catalogue) {
    assert.ok(e.principaux.length > 0 && e.consigne, e.id);
    for (const m of [...e.principaux, ...e.secondaires]) assert.ok(m in muscles, `${e.id} ${m}`);
    assert.ok(!e.principaux.some((m) => e.secondaires.includes(m)), e.id);
  }
});
