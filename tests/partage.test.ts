import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { autresProgrammes, importerPartage, preparerPartage, reactiverProgramme } from '../src/db/partage.ts';
import { listerPrevues, synchroniserPlanning } from '../src/db/planning.ts';
import * as P from '../src/db/programme.ts';
import { catalogue } from '../src/domaine/catalogue.ts';
import { ecrirePartage, lirePartage, MAX_QR } from '../src/domaine/partage.ts';
import { baseDeTest } from './base.ts';

const connus = new Set(catalogue.map((e) => e.id));

async function emetteur() {
  const db = await baseDeTest();
  await P.creerProgramme(db, 'Été à 100 %', 'fixe', []);
  const push = await P.creerSeance(db, 1, 'Pecs & épaules 💪', 1);
  const pull = await P.creerSeance(db, 1, 'Dos', 4);
  const perso = await P.creerExercice(db, {
    nom: 'Pompes "diamant"', type: 'poids_du_corps', materiel: 'Aucun', principaux: ['triceps'], secondaires: [], consigne: 'Serré',
  });
  await P.ajouterExercice(db, push, { id: 'developpe-couche', type: 'charge' });
  await P.ajouterExercice(db, push, { id: perso, type: 'poids_du_corps' });
  await P.ajouterExercice(db, pull, { id: catalogue[10].id, type: catalogue[10].type });
  return { db, push, pull, programme: (await P.programmeActif(db))! };
}

test('partage : programme entier puis une seule séance, sans perte', async () => {
  const { db, push, pull, programme } = await emetteur();
  const code = ecrirePartage(await preparerPartage(db, programme, [push, pull]));
  assert.match(code, /^[\x20-\x7e]+$/);
  assert.ok(code.length < MAX_QR);

  const autre = await baseDeTest();
  await importerPartage(autre, lirePartage(code, connus), 'nouveau');
  const recu = (await P.programmeActif(autre))!;
  assert.deepEqual([recu.nom, recu.mode], ['Été à 100 %', 'fixe']);
  const seances = await P.listerSeances(autre, recu.id, recu.mode);
  assert.deepEqual(seances.map((s) => [s.nom, s.jour, s.nb_exercices]), [['Pecs & épaules 💪', 1, 2], ['Dos', 4, 1]]);

  const seule = ecrirePartage(await preparerPartage(db, programme, [push]));
  await importerPartage(autre, lirePartage(seule, connus), 'actif');
  assert.equal((await P.listerSeances(autre, recu.id, recu.mode)).length, 3);
  const perso = (await P.listerExercices(autre)).filter((e) => e.id.startsWith('perso-'));
  assert.deepEqual(perso.map((e) => e.nom), ['Pompes "diamant"'], 'pas de doublon');
});

test('partage : l’ancien programme est gardé et peut être repris', async () => {
  const { db, push, programme } = await emetteur();
  const lundi = new Date(2026, 11, 28, 10);
  await synchroniserPlanning(db, lundi);
  const recu = lirePartage(ecrirePartage({ ...(await preparerPartage(db, programme, [push])), nom: 'Reçu' }), connus);
  await importerPartage(db, recu, 'nouveau', lundi);
  await synchroniserPlanning(db, lundi);
  const nouveau = (await P.programmeActif(db))!;
  assert.equal(nouveau.nom, 'Reçu');
  const ids = new Set((await P.listerSeances(db, nouveau.id, 'fixe')).map((s) => s.id));
  assert.ok((await listerPrevues(db)).every((p) => ids.has(p.seance_modele_id)));

  const [ancien] = await autresProgrammes(db);
  await reactiverProgramme(db, ancien.id, lundi);
  await synchroniserPlanning(db, lundi);
  assert.equal((await P.programmeActif(db))!.id, programme.id);
  const prevues = await listerPrevues(db);
  assert.equal(prevues.filter((p) => p.seance_modele_id === push).length, 4, 'le planning est bien rempli de nouveau');
});

test('partage : séances de rotation reçues dans un programme à jours fixes', async () => {
  const { db, programme, push } = await emetteur();
  const p = await preparerPartage(db, programme, [push]);
  const rotation = { ...p, mode: 'rotation' as const, jours: [1, 3], seances: p.seances.map((s) => ({ ...s, jour: null })) };
  await importerPartage(db, lirePartage(ecrirePartage(rotation), connus), 'actif');
  assert.ok((await P.listerSeances(db, programme.id, 'fixe')).some((s) => s.jour === null));
});

test('partage : contenu piégé ou abîmé refusé', async () => {
  const { db, push, programme } = await emetteur();
  const bon = JSON.parse(ecrirePartage(await preparerPartage(db, programme, [push])));
  const refuser = (c: unknown, message?: RegExp) => assert.throws(() => lirePartage(typeof c === 'string' ? c : JSON.stringify(c), connus), message);
  refuser('');
  refuser('https://exemple.fr');
  refuser('null');
  refuser('[]');
  refuser({ ...bon, v: 2 }, /plus récente/);
  refuser({ ...bon, app: 'autre' });
  refuser({ ...bon, s: [] });
  refuser({ ...bon, m: 'autre' });
  refuser({ ...bon, m: 'rotation', j: [] });
  refuser({ ...bon, n: 'x'.repeat(101) });
  refuser({ ...bon, s: [['A', 9, []]] });
  refuser({ ...bon, s: [['A', 1, [['developpe-couche', 1e9, 10, 90, 0]]]] });
  refuser({ ...bon, s: [['A', 1, [['developpe-couche', 3, 10, '90', 0]]]] });
  refuser({ ...bon, s: [['A', 1, [['exercice-du-futur', 3, 10, 90, 0]]]] }, /connaît pas/);
  refuser({ ...bon, s: [['A', 1, [['#7', 3, 10, 90, 0]]]] });
  refuser({ ...bon, x: [['A', 'toString', '', [], [], '']] });
  refuser({ ...bon, x: [['A', 'charge', '', ['constructor'], [], '']] });
});

test('partage : un gros programme tient dans la limite d’un QR', () => {
  const qrcode = createRequire(import.meta.url)('qrcode-generator');
  const qr = qrcode(0, 'L');
  qr.addData('a'.repeat(MAX_QR));
  qr.make();
  assert.ok(qr.getModuleCount() <= 125, `${qr.getModuleCount()} modules`);
});
