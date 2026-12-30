import assert from 'node:assert/strict';
import { test } from 'node:test';

import { migrer } from '../src/db/migrations.ts';
import * as P from '../src/db/programme.ts';
import * as R from '../src/db/realise.ts';
import { ecrireReglage, lireReglage } from '../src/db/reglages.ts';
import { exporter, restaurer, verifierSauvegarde } from '../src/db/sauvegarde.ts';
import type { Db, ValeursSerie } from '../src/db/types';
import { baseDeTest } from './base.ts';

const serie = (v: Partial<ValeursSerie>): ValeursSerie => ({
  type: 'normale', poids: null, reps: null, duree_s: null, distance_m: null, rpe: null, note: null, ...v,
});

async function remplir(db: Db) {
  await P.creerProgramme(db, 'Push Pull', 'rotation', [1, 3, 5]);
  const programme = (await P.programmeActif(db))!;
  const push = await P.creerSeance(db, programme.id, 'Push', null);
  const pull = await P.creerSeance(db, programme.id, 'Pull', null);
  const perso = await P.creerExercice(db, {
    nom: 'Pompes "diamant"', type: 'poids_du_corps', materiel: 'Aucun', principaux: ['triceps'], secondaires: [], consigne: '',
  });
  await P.ajouterExercice(db, push, { id: 'developpe-couche', type: 'charge' });
  await P.ajouterExercice(db, push, { id: perso, type: 'poids_du_corps' });
  return { programme, push, pull, perso };
}

test('migrations : relancer ne change rien', async () => {
  const db = await baseDeTest();
  await ecrireReglage(db, 'a', '1');
  await migrer(db);
  assert.equal(await lireReglage(db, 'a'), '1');
});

test('programme : ordre, échange et suppression', async () => {
  const db = await baseDeTest();
  const { push, pull, programme } = await remplir(db);
  let exos = await P.listerExercicesModele(db, push);
  assert.deepEqual(exos.map((e) => e.position), [0, 1]);
  await P.echangerPositions(db, 'exercice_modele', exos[0], exos[1]);
  exos = await P.listerExercicesModele(db, push);
  assert.equal(exos[1].exercice_id, 'developpe-couche');
  await P.supprimerSeance(db, push);
  assert.deepEqual((await P.listerSeances(db, programme.id, 'rotation')).map((s) => s.id), [pull]);
  assert.equal((await P.listerExercicesModele(db, push)).length, 0);
});

test('séance : reprise, valeurs précédentes et historique', async () => {
  const db = await baseDeTest();
  const { push, programme } = await remplir(db);
  const s1 = await R.demarrerSeance(db, push, null, new Date(2026, 11, 28, 18));
  assert.equal((await R.seanceEnCours(db))?.id, s1);
  assert.equal(await R.demarrerSeance(db, push), s1, 'un double appui ne crée pas deux séances');
  let [couche, pompes] = await R.lireExercicesRealises(db, s1);
  assert.equal(couche.precedentes.length, 0);
  await R.enregistrerSerie(db, couche.id, 0, serie({ type: 'echauffement', poids: 20, reps: 10 }));
  await R.enregistrerSerie(db, couche.id, 1, serie({ poids: 62.5, reps: 8, rpe: 8, note: 'banc cran 3' }));
  await R.enregistrerSerie(db, couche.id, 1, serie({ poids: 65, reps: 8 }));
  await R.enregistrerSerie(db, couche.id, 2, serie({ poids: 50, reps: 2 }));
  await R.enregistrerSerie(db, couche.id, 3, serie({ reps: 12 }));
  await R.enregistrerSerie(db, pompes.id, 0, serie({ poids: 5, reps: 15 }));
  await R.terminerSeance(db, s1);
  assert.equal(await R.seanceEnCours(db), null);
  assert.equal(await R.derniereSeanceFaite(db, programme.id), push);
  const [resume] = await R.historique(db);
  assert.equal(resume.nb_series, 5);
  assert.equal(resume.poids_moyen, 62, '(65 × 8 + 50 × 2) / 10, sans échauffement, série sans poids ni lest');

  const s2 = await R.demarrerSeance(db, push);
  [couche, pompes] = await R.lireExercicesRealises(db, s2);
  assert.deepEqual(couche.precedentes.map((s) => s.poids), [20, 65, 50, null], 'un poids vide reste vide');
  assert.equal(pompes.precedentes[0].poids, 5);

  await P.supprimerSeance(db, push);
  assert.equal((await R.historique(db)).length, 1, 'supprimer un modèle garde l’historique');
});

test('sauvegarde : aller-retour sans perte', async () => {
  const source = await baseDeTest();
  const { push } = await remplir(source);
  const s = await R.demarrerSeance(source, push);
  const [couche] = await R.lireExercicesRealises(source, s);
  await R.enregistrerSerie(source, couche.id, 0, serie({ poids: 62.5, reps: 8, note: "l'épaule\ntire" }));
  const texte = await exporter(source);

  const cible = await baseDeTest();
  await remplir(cible);
  await restaurer(cible, await verifierSauvegarde(cible, texte));
  assert.deepEqual(JSON.parse(await exporter(cible)).tables, JSON.parse(texte).tables);
});

test('sauvegarde : un mauvais fichier ne touche à rien', async () => {
  const db = await baseDeTest();
  await remplir(db);
  const avant = JSON.parse(await exporter(db));
  const mauvais = [
    'pas du json', 'null', '[]', '{}',
    JSON.stringify({ ...avant, app: 'autre' }),
    JSON.stringify({ ...avant, schema: 999 }),
    JSON.stringify({ ...avant, tables: { inconnue: [] } }),
    JSON.stringify({ ...avant, tables: { reglage: [{ 'cle") --': 'x' }] } }),
    JSON.stringify({ ...avant, tables: { reglage: [{ cle: { a: 1 }, valeur: 'x' }] } }),
  ];
  for (const m of mauvais) await assert.rejects(verifierSauvegarde(db, m), m.slice(0, 40));

  const orpheline = { ...avant, tables: { serie: [{ id: 1, exercice_realise_id: 42, position: 0, faite_a: 1 }] } };
  await assert.rejects(verifierSauvegarde(db, JSON.stringify(orpheline)).then((s) => restaurer(db, s)));
  assert.deepEqual(JSON.parse(await exporter(db)).tables, avant.tables);
});
