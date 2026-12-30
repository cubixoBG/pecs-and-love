import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as C from '../src/db/corps.ts';
import * as M from '../src/db/motivation.ts';
import * as N from '../src/db/nutrition.ts';
import { appliquerDecalage, listerPrevues, preparerDecalage, synchroniserPlanning } from '../src/db/planning.ts';
import * as P from '../src/db/programme.ts';
import { demarrerSeance, enregistrerSerie, lireExercicesRealises, terminerSeance } from '../src/db/realise.ts';
import type { Db } from '../src/db/types';
import { badges, serieDeSemaines } from '../src/domaine/motivation.ts';
import { recordsBattus } from '../src/domaine/progression.ts';
import { baseDeTest } from './base.ts';

test('série : semaines réussies d’affilée', () => {
  // Lundis : 7, 14, 21 et 28 décembre 2026.
  const jours = ['2026-12-07', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-21', '2026-12-22'];
  assert.deepEqual(serieDeSemaines(jours, 2, '2026-12-29'), { actuelle: 3, meilleure: 3, cetteSemaine: 0 });
  assert.equal(serieDeSemaines([...jours, '2026-12-28', '2026-12-29'], 2, '2026-12-29').actuelle, 4, 'comptée dès qu’elle est réussie');
  assert.equal(serieDeSemaines(jours, 2, '2027-01-05').actuelle, 0, 'une semaine ratée remet à zéro');
  assert.equal(serieDeSemaines(jours, 2, '2027-01-05').meilleure, 3);
  assert.deepEqual(serieDeSemaines([], 3, '2026-12-29'), { actuelle: 0, meilleure: 0, cetteSemaine: 0 });
});

async function base() {
  const db = await baseDeTest();
  await P.creerProgramme(db, 'Test', 'fixe', []);
  const seance = await P.creerSeance(db, 1, 'Push', 1);
  await P.ajouterExercice(db, seance, { id: 'developpe-couche', type: 'charge' });
  return { db, seance };
}

async function faire(db: Db, modele: number, quand: Date, poids: number[], planifiee: number | null = null, minutes = 60) {
  const id = await demarrerSeance(db, modele, planifiee, quand);
  const [e] = await lireExercicesRealises(db, id);
  for (const [i, p] of poids.entries()) {
    await enregistrerSerie(db, e.id, i, { type: 'normale', poids: p, reps: 10, duree_s: null, distance_m: null, rpe: null, note: null });
  }
  await terminerSeance(db, id);
  await db.runAsync('UPDATE seance_realisee SET fin = debut + ? WHERE id = ?', [minutes * 60_000, id]);
  return id;
}

test('série : une séance décalée dans la semaine compte', async () => {
  const { db, seance } = await base();
  await M.ecrireObjectifSeances(db, 1);
  const lundi = new Date(2026, 11, 28, 10);
  await synchroniserPlanning(db, lundi);
  const [p] = await listerPrevues(db);
  await appliquerDecalage(db, await preparerDecalage(db, p.id, '2026-12-31', false), 'garder');
  await faire(db, seance, new Date(2026, 11, 31, 18), [50], p.id);
  const s = await M.lireSerie(db, new Date(2026, 11, 31, 20));
  assert.deepEqual([s.actuelle, s.cetteSemaine], [1, 1]);
});

test('records et badges : mêmes règles que pendant la séance', async () => {
  const { db, seance } = await base();
  const a = await faire(db, seance, new Date(2026, 11, 21, 7), [50, 60]);
  const b = await faire(db, seance, new Date(2026, 11, 28, 22), [60, 65, 70], null, 100);
  for (const id of [a, b]) {
    const [e] = await lireExercicesRealises(db, id);
    assert.equal((await M.gainsDeSeance(db, id)).records, recordsBattus(e.type, e.avant, e.faites).size);
  }
  assert.deepEqual((await M.gainsDeSeance(db, a)).badges.map((x) => x.cle), ['seance-1']);
  assert.deepEqual((await M.gainsDeSeance(db, b)).badges.map((x) => x.cle), ['record-1', 'longue-1']);
  const stats = await M.lireStats(db);
  assert.deepEqual([stats.seances, stats.records, stats.matinales, stats.tardives, stats.series], [2, 2, 1, 1, 5]);
  assert.equal(new Set(badges.map((x) => x.cle)).size, badges.length);
});

test('bilan : moyennes des jours notés, du lundi au dimanche', async () => {
  const { db, seance } = await base();
  await faire(db, seance, new Date(2026, 11, 27, 10), [50]); // dimanche d'avant
  await faire(db, seance, new Date(2026, 11, 28, 10), [55]);
  await N.ajouterEau(db, '2026-12-28', 1000);
  await N.ajouterEau(db, '2026-12-28', 1000);
  await N.ajouterEau(db, '2027-01-03', 3000);
  await C.enregistrerNuit(db, { jour: '2026-12-29', coucher: '23:00', lever: '07:00', qualite: null });
  const b = await M.lireBilan(db, '2026-12-28');
  assert.deepEqual(
    [b.seances, b.duree_ms, b.records, b.eau_ml, b.sommeil_min, b.proteines, b.poids, b.cheats],
    [1, 3_600_000, 1, 2500, 480, null, null, 0]
  );
});
