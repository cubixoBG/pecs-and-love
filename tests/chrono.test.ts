import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHRONO_NEUF, etatChrono } from '../src/domaine/chrono.ts';

test('chronomètre : avance, garde le temps en pause', () => {
  assert.equal(etatChrono(CHRONO_NEUF, 5000).lance, false);
  const encours = etatChrono({ ...CHRONO_NEUF, cumul: 30_000, reprise: 1000 }, 16_000);
  assert.deepEqual([encours.lance, encours.affiche_ms, encours.part], [true, 45_000, 0.75]);
  assert.equal(etatChrono({ ...CHRONO_NEUF, cumul: 30_000 }, 99_000).affiche_ms, 30_000);
});

test('intervalles : phase, fin et réglage impossible', () => {
  const tabata = { ...CHRONO_NEUF, mode: 'tabata' as const, reprise: 0 };
  assert.deepEqual([etatChrono(tabata, 25_000).etat?.phase, etatChrono(tabata, 25_000).part], ['repos', 0.5]);
  const fini = etatChrono(tabata, 3_600_000);
  assert.deepEqual([fini.fini, fini.affiche_ms, fini.part], [true, 0, 0]);
  assert.equal(etatChrono({ ...tabata, champs: { ...tabata.champs, tours: '' } }, 0).valide, false);
});
