import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as Pl from '../src/db/planning.ts';
import { exercicesPratiques, historiqueExercice, supprimerDeLHistorique } from '../src/db/progression.ts';
import * as P from '../src/db/programme.ts';
import * as R from '../src/db/realise.ts';
import { graduations } from '../src/domaine/graphique.ts';
import { ecrireMesure, estimer1RM, mesuresParType, records, recordsBattus, suggererCharge, type SerieFaite } from '../src/domaine/progression.ts';
import { baseDeTest } from './base.ts';

const s = (poids: number | null, reps: number | null, type = 'normale'): SerieFaite => ({ type, poids, reps, duree_s: null, distance_m: null });

test('1RM : Epley, une rep = le poids, rien au-delà de 12', () => {
  assert.equal(estimer1RM(90, 10), 120);
  assert.equal(estimer1RM(100, 1), 100);
  assert.equal(estimer1RM(60, 12), 84);
  assert.equal(estimer1RM(60, 13), null);
  assert.equal(estimer1RM(null, 8), null);
});

test('records : sans échauffement, mesures absentes ignorées', () => {
  const r = records('charge', [s(100, 5, 'echauffement'), s(60, 10), s(70, 3)]);
  assert.deepEqual(r.map((x) => [x.mesure.cle, Math.round(x.valeur)]), [['1rm', 80], ['poids', 70]]);
  assert.deepEqual(records('poids_du_corps', [s(null, 12)]).map((x) => x.mesure.cle), ['reps']);
  assert.deepEqual(records('charge', []), []);
});

test('records battus : pas à la première séance, ni à égalité, ni deux fois', () => {
  const faites = [s(60, 10), s(65, 10), s(65, 10), s(80, 8, 'echauffement')].map((x, id) => ({ ...x, id }));
  assert.equal(recordsBattus('charge', [], faites.slice(0, 1)).size, 0);
  const battus = recordsBattus('charge', [s(60, 10)], faites);
  assert.deepEqual([...battus].map(([id, r]) => [id, r.map((x) => x.mesure.cle)]), [[1, ['1rm', 'poids']]]);
  // Moins lourd mais plus de reps : seul le max estimé progresse.
  assert.deepEqual([...recordsBattus('charge', [s(80, 1)], [{ ...s(75, 6), id: 9 }]).get(9)!].map((x) => x.mesure.cle), ['1rm']);
});

test('suggestion : seulement si tout l’objectif est atteint', () => {
  const exo = { type: 'charge', series: 3, objectif: 10 } as const;
  assert.equal(suggererCharge(exo, [s(60, 10), s(60, 11), s(60, 10)]), 62.5);
  assert.equal(suggererCharge(exo, [s(60, 10), s(60, 10), s(60, 9)]), null);
  assert.equal(suggererCharge(exo, [s(60, 10), s(60, 10)]), null, 'séance écourtée');
  assert.equal(suggererCharge(exo, [s(20, 10, 'echauffement'), s(60, 10), s(60, 10)]), 62.5);
  assert.equal(suggererCharge(exo, [s(null, 10), s(null, 10), s(null, 10)]), null);
  assert.equal(suggererCharge(exo, []), null);
  assert.equal(suggererCharge({ ...exo, type: 'poids_du_corps' }, [s(5, 10), s(5, 10), s(5, 10)]), null);
});

test('mesures : poids moyen par rep et écriture', () => {
  const moyen = mesuresParType.charge.find((m) => m.cle === 'moyen')!;
  assert.equal(moyen.calculer([s(65, 8), s(50, 2), s(null, 12)]), 62);
  assert.equal(ecrireMesure(moyen, 62.345), '62,3 kg');
  assert.equal(ecrireMesure(mesuresParType.cardio[0], 5250), '5,25 km');
  assert.equal(ecrireMesure(mesuresParType.duree[0], 95), '1:35');
});

test('graduations : rondes, encadrantes et peu nombreuses', () => {
  for (const [a, b] of [[60, 72.5], [0, 3], [100, 100], [1, 1000], [62.3, 62.9], [5, 5], [0.5, 0.5]]) {
    const g = graduations(a, b);
    assert.ok(g[0] <= a && g.at(-1)! >= b, `${a}-${b}: ${g}`);
    assert.ok(g.length >= 2 && g.length <= 6 && g[0] >= 0, `${a}-${b}: ${g}`);
  }
  assert.deepEqual(graduations(60, 72.5), [60, 65, 70, 75]);
});

test('historique : groupé par séance, suppression reflétée au planning', async () => {
  const db = await baseDeTest();
  await P.creerProgramme(db, 'T', 'fixe', []);
  const id = await P.creerSeance(db, 1, 'Pecs', 1);
  await P.ajouterExercice(db, id, { id: 'developpe-couche', type: 'charge' });
  const vide = { duree_s: null, distance_m: null, rpe: null, note: null };
  const faire = async (jour: number, poids: number[]) => {
    const le = new Date(2026, 11, jour, 18);
    await Pl.synchroniserPlanning(db, le);
    const prevue = (await Pl.listerPrevues(db))[0];
    const r = await R.demarrerSeance(db, id, prevue.id, le);
    const [e] = await R.lireExercicesRealises(db, r);
    for (const [i, p] of poids.entries()) await R.enregistrerSerie(db, e.id, i, { type: 'normale', poids: p, reps: 10, ...vide });
    await R.terminerSeance(db, r);
    return r;
  };
  await faire(21, [60, 60]);
  const r2 = await faire(28, [62.5]);
  const h = await historiqueExercice(db, 'developpe-couche');
  assert.deepEqual(h.map((x) => [x.jour, x.series.map((y) => y.poids)]), [['2026-12-21', [60, 60]], ['2026-12-28', [62.5]]]);
  assert.deepEqual((await exercicesPratiques(db)).map((e) => [e.nom, e.nb_seances]), [['Développé couché', 2]]);
  await supprimerDeLHistorique(db, r2, '2026-12-28');
  assert.equal((await historiqueExercice(db, 'developpe-couche')).length, 1);
  assert.equal((await Pl.listerPrevues(db))[0].jour, '2026-12-28', 'redevient à faire');
});
