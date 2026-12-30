import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as Pl from '../src/db/planning.ts';
import * as P from '../src/db/programme.ts';
import * as R from '../src/db/realise.ts';
import { exporter, restaurer, verifierSauvegarde } from '../src/db/sauvegarde.ts';
import type { Db } from '../src/db/types';
import { ajouterJours, ecartJours, lundiDe } from '../src/domaine/dates.ts';
import { calculerDecalage, genererRotation } from '../src/domaine/planning.ts';
import { calculerRappels, lireHeure, rappelsParDefaut } from '../src/domaine/rappels.ts';
import { baseDeTest } from './base.ts';

// Lundi 28 décembre 2026
const lundi = new Date(2026, 11, 28, 10);
const le = (jour: string) => new Date(`${jour}T10:00:00`);

async function programme(db: Db, mode: 'fixe' | 'rotation', noms: [string, number | null][], jours: number[] = []) {
  await P.creerProgramme(db, 'Test', mode, jours);
  const p = (await P.programmeActif(db))!;
  const ids: number[] = [];
  for (const [nom, jour] of noms) {
    const id = await P.creerSeance(db, p.id, nom, jour);
    await P.ajouterExercice(db, id, { id: 'squat', type: 'charge' });
    ids.push(id);
  }
  return ids;
}
const vue = async (db: Db, du = '2026-12-01', au = '2027-01-10') =>
  (await Pl.listerPlanifiees(db, du, au)).map((p) => `${p.jour.slice(5)} ${p.nom}${p.statut === 'prevue' ? '' : ` ${p.statut}`}`);

test('dates : changement d’année, d’heure et lundi', () => {
  assert.equal(ajouterJours('2026-12-31', 1), '2027-01-01');
  assert.equal(ajouterJours('2028-02-28', 1), '2028-02-29');
  assert.equal(ajouterJours('2027-03-27', 2), '2027-03-29');
  assert.equal(ecartJours('2027-03-27', '2027-03-29'), 2);
  assert.equal(ecartJours('2027-10-30', '2027-11-01'), 2);
  assert.equal(lundiDe('2027-01-03'), '2026-12-28');
  assert.equal(lundiDe('2026-12-28'), '2026-12-28');
});

test('jours fixes : 4 semaines générées, relancer ne duplique rien', async () => {
  const db = await baseDeTest();
  await programme(db, 'fixe', [['Pecs', 2], ['Dos', 4]]);
  await Pl.synchroniserPlanning(db, lundi);
  await Pl.synchroniserPlanning(db, lundi);
  const tout = await Pl.listerPrevues(db);
  assert.equal(tout.length, 8);
  assert.deepEqual(await vue(db), ['12-29 Pecs', '12-31 Dos', '01-05 Pecs', '01-07 Dos']);
});

test('jours fixes : pousser glisse jusqu’à dimanche, puis reprend lundi', async () => {
  const db = await baseDeTest();
  await programme(db, 'fixe', [['Pecs', 2], ['Dos', 4], ['Jambes', 6]]);
  await Pl.synchroniserPlanning(db, lundi);
  const [pecs] = await Pl.listerPrevues(db);

  const d = await Pl.preparerDecalage(db, pecs.id, '2026-12-31', true);
  assert.deepEqual(d.debordent.map((p) => p.jour), ['2027-01-04']);
  await Pl.appliquerDecalage(db, d, 'annuler');
  await Pl.synchroniserPlanning(db, lundi);
  assert.deepEqual(await vue(db), ['12-31 Pecs', '01-02 Dos', '01-02 Jambes sautee', '01-05 Pecs', '01-07 Dos', '01-09 Jambes']);
});

test('jours fixes : garder un débordement, et bouger une seule séance', async () => {
  const db = await baseDeTest();
  await programme(db, 'fixe', [['Pecs', 2], ['Jambes', 7]]);
  await Pl.synchroniserPlanning(db, lundi);
  const [pecs, , pecs2] = await Pl.listerPrevues(db);
  await Pl.appliquerDecalage(db, await Pl.preparerDecalage(db, pecs.id, '2026-12-30', true), 'garder');
  await Pl.appliquerDecalage(db, await Pl.preparerDecalage(db, pecs2.id, '2027-01-04', false), 'annuler');
  await Pl.synchroniserPlanning(db, lundi);
  assert.deepEqual(await vue(db), ['12-30 Pecs', '01-04 Jambes', '01-04 Pecs', '01-10 Jambes']);
});

test('rotation : suite sur les jours choisis, puis prolongée sans trou', async () => {
  const db = await baseDeTest();
  await programme(db, 'rotation', [['A', null], ['B', null], ['C', null]], [1, 4]);
  await Pl.synchroniserPlanning(db, lundi);
  assert.deepEqual(await vue(db), ['12-28 A', '12-31 B', '01-04 C', '01-07 A']);
  await Pl.synchroniserPlanning(db, le('2027-01-04'));
  assert.deepEqual(await vue(db, '2027-01-18', '2027-01-31'), ['01-18 A', '01-21 B', '01-25 C', '01-28 A']);
});

test('rotation : pousser garde l’ordre et les jours d’entraînement', async () => {
  const db = await baseDeTest();
  await programme(db, 'rotation', [['A', null], ['B', null], ['C', null]], [1, 4]);
  await Pl.synchroniserPlanning(db, lundi);
  const [a] = await Pl.listerPrevues(db);
  await Pl.appliquerDecalage(db, await Pl.preparerDecalage(db, a.id, '2026-12-31', true), 'garder');
  await Pl.synchroniserPlanning(db, lundi);
  assert.deepEqual(await vue(db), ['12-31 A', '01-04 B', '01-07 C']);
  // La fin du planning reste une rotation correcte.
  const noms = (await Pl.listerPrevues(db)).map((p) => p.nom).join('');
  assert.ok('ABCABCABCABC'.startsWith(noms), noms);
});

test('rotation : le décalage s’arrête quand un trou l’absorbe', () => {
  const prevues = [{ id: 1, jour: '2026-12-28' }, { id: 2, jour: '2027-01-07' }];
  const d = calculerDecalage(prevues, prevues[0], '2026-12-29', true, { mode: 'rotation', jours: [1, 4] });
  assert.deepEqual(d.deplacements, [{ id: 1, jour: '2026-12-29' }]);
  assert.deepEqual(genererRotation([], [1], null, '2026-12-28', '2027-01-10'), []);
});

test('modifier le programme garde le passé et les séances décalées', async () => {
  const db = await baseDeTest();
  const [pecs] = await programme(db, 'fixe', [['Pecs', 1], ['Dos', 3]]);
  await Pl.synchroniserPlanning(db, lundi);
  const dos = (await Pl.listerPrevues(db)).find((p) => p.nom === 'Dos')!;
  await Pl.appliquerDecalage(db, await Pl.preparerDecalage(db, dos.id, '2027-01-02', false), 'garder');
  await P.modifierSeance(db, pecs, 'Pecs', 5);
  await Pl.synchroniserPlanning(db, le('2026-12-29'));
  assert.deepEqual(await vue(db), ['12-28 Pecs', '01-01 Pecs', '01-02 Dos', '01-06 Dos', '01-08 Pecs']);
});

test('séance faite, abandonnée ou faite en avance', async () => {
  const db = await baseDeTest();
  const [pecs, dos] = await programme(db, 'fixe', [['Pecs', 1], ['Dos', 3]]);
  await Pl.synchroniserPlanning(db, lundi);
  const [p1] = await Pl.listerPrevues(db);
  const abandon = await R.demarrerSeance(db, pecs, p1.id, lundi);
  await R.supprimerSeanceRealisee(db, abandon);
  assert.equal((await Pl.lirePlanifiee(db, p1.id))?.statut, 'prevue');
  await R.terminerSeance(db, await R.demarrerSeance(db, pecs, p1.id, lundi));
  const avance = await Pl.prevueAAvancer(db, dos, 'fixe', lundi);
  await R.terminerSeance(db, await R.demarrerSeance(db, dos, avance, lundi));
  await Pl.synchroniserPlanning(db, lundi);
  assert.deepEqual(await vue(db), ['12-28 Pecs faite', '12-28 Dos faite', '01-04 Pecs', '01-06 Dos']);
  assert.equal(await Pl.prevueAAvancer(db, dos, 'fixe', lundi), null, 'pas au-delà de dimanche');
});

test('première mise à jour : une séance déjà faite aujourd’hui n’est pas reproposée', async () => {
  const db = await baseDeTest();
  const [a] = await programme(db, 'rotation', [['A', null], ['B', null]], [1, 2, 3, 4, 5, 6, 7]);
  await R.terminerSeance(db, await R.demarrerSeance(db, a, null, lundi));
  await Pl.synchroniserPlanning(db, lundi);
  assert.deepEqual((await vue(db)).slice(0, 2), ['12-29 B', '12-30 A']);
});

test('oubliées : proposées une semaine, puis sautées', async () => {
  const db = await baseDeTest();
  await programme(db, 'fixe', [['Pecs', 1]]);
  await Pl.synchroniserPlanning(db, lundi);
  await Pl.synchroniserPlanning(db, le('2027-01-04'));
  assert.equal((await vue(db))[0], '12-28 Pecs');
  await Pl.synchroniserPlanning(db, le('2027-01-05'));
  assert.equal((await vue(db))[0], '12-28 Pecs sautee');
});

test('synchronisations simultanées : pas de doublon ni d’erreur', async () => {
  const db = await baseDeTest();
  await programme(db, 'rotation', [['A', null], ['B', null]], [1, 4]);
  await Promise.all([1, 2, 3].map(() => Pl.synchroniserPlanning(db, lundi)));
  assert.equal((await Pl.listerPrevues(db)).length, 8);
});

test('sauvegarde : le planning est inclus, une ancienne sauvegarde reste acceptée', async () => {
  const db = await baseDeTest();
  await programme(db, 'fixe', [['Pecs', 1]]);
  await Pl.synchroniserPlanning(db, lundi);
  const avant = await vue(db);
  const contenu = JSON.parse(await exporter(db));
  await restaurer(db, await verifierSauvegarde(db, JSON.stringify(contenu)));
  assert.deepEqual(await vue(db), avant);
  delete contenu.tables.seance_planifiee;
  contenu.tables.reglage = [];
  contenu.schema = 2;
  await restaurer(db, await verifierSauvegarde(db, JSON.stringify(contenu)));
  await Pl.synchroniserPlanning(db, lundi);
  assert.deepEqual(await vue(db), avant);
});

test('heures : formats français', () => {
  assert.deepEqual(['18:30', '18h30', '7h', '7', ' 23:59 '].map(lireHeure), ['18:30', '18:30', '07:00', '07:00', '23:59']);
  for (const s of ['', '24:00', '12:60', 'midi', '1:2']) assert.equal(lireHeure(s), null, s);
});

test('rappels : 14 jours, rien dans le passé, chacun désactivable', () => {
  const prevues = [{ id: 7, nom: 'Pecs', jour: '2026-12-28' }, { id: 8, nom: 'Dos', jour: '2026-12-30' }];
  const tous = calculerRappels(rappelsParDefaut, prevues, lundi);
  assert.ok(tous.every((r) => r.date > lundi.getTime()));
  assert.equal(new Set(tous.map((r) => r.id)).size, tous.length);
  assert.ok(tous.length < 200, 'loin de la limite Android de 500 alarmes');
  assert.deepEqual(tous.filter((r) => r.type === 'seance').map((r) => r.planifieeId), [8], 'celle de 9 h est passée');
  assert.equal(tous.filter((r) => r.type === 'pesee').length, 1);
  assert.equal(new Date(tous.find((r) => r.type === 'coucher')!.date).getHours(), 22);
  for (const type of Object.keys(rappelsParDefaut) as (keyof typeof rappelsParDefaut)[]) {
    const reglages = { ...rappelsParDefaut, [type]: { ...rappelsParDefaut[type], actif: false } };
    const reste = calculerRappels(reglages, prevues, lundi);
    assert.ok(!reste.some((r) => r.type === type));
    assert.deepEqual(reste, tous.filter((r) => r.type !== type));
  }
});

test('rappel des compléments : cite ce qui reste à prendre', () => {
  const lire = (complements: { nom: string; pris: number }[]) =>
    calculerRappels(rappelsParDefaut, [], lundi, complements).filter((r) => r.type === 'complements');
  assert.equal(lire([]).length, 0, 'rien à suivre, rien à rappeler');
  const r = lire([{ nom: 'Créatine', pris: 1 }, { nom: 'Whey', pris: 0 }]);
  assert.equal(r.length, 14);
  assert.equal(r[0].corps, 'À prendre : Whey.');
  assert.equal(r[1].corps, 'À prendre : Créatine, Whey.');
  const tout = lire([{ nom: 'Créatine', pris: 1 }]);
  assert.equal(tout.length, 13, 'pas de rappel aujourd’hui si tout est pris');
  assert.equal(r[0].id.split('|')[2], '2026-12-28');
});
