import assert from 'node:assert/strict';
import { test } from 'node:test';

import { etatMinuteur } from '../src/domaine/minuteur.ts';

test('minuteur : prêt, en cours, en pause, fini puis remis à sa durée', () => {
  const t = 1_000_000;
  const m = { total_s: 60, fin: null, restant_ms: null };
  assert.deepEqual(etatMinuteur(m, t), { phase: 'pret', restant_ms: 60_000 });
  assert.deepEqual(etatMinuteur({ ...m, fin: t + 5000 }, t), { phase: 'encours', restant_ms: 5000 });
  assert.deepEqual(etatMinuteur({ ...m, restant_ms: 4000 }, t), { phase: 'pause', restant_ms: 4000 });
  assert.deepEqual(etatMinuteur({ ...m, fin: t }, t), { phase: 'fini', restant_ms: 0 });
  assert.equal(etatMinuteur({ ...m, fin: t }, t + 11 * 60_000).phase, 'pret');
});
