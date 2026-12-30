import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { afterEach, test } from 'node:test';

import { ecrireObjectifSeances } from '../src/db/motivation.ts';
import { ecrireReglage } from '../src/db/reglages.ts';
import { preparerPartage } from '../src/db/partage.ts';
import * as P from '../src/db/programme.ts';
import { demarrerSeance, enregistrerSerie, lireExercicesRealises, terminerSeance } from '../src/db/realise.ts';
import type { Db } from '../src/db/types';
import { ajouterJours, jourLocal, lundiDe } from '../src/domaine/dates.ts';
import { classer, ecrireVu, maPlaceForce, type Pote } from '../src/domaine/potes.ts';
import { baseDeTest } from './base.ts';

// Fausse configuration : les tests ne visent jamais le vrai projet, et marchent avec ou sans clé dans l'app.
registerHooks({
  load: (url, contexte, suivant) =>
    url.endsWith('/src/potes/config.ts')
      ? {
          format: 'module',
          shortCircuit: true,
          source: "export const URL_POTES = 'https://test.invalid'; export const CLE_PUBLIQUE = 'sb_publishable_test'; export const potesActifs = true;",
        }
      : suivant(url, contexte),
});
const D = await import('../src/db/potes.ts');
const { exporter, restaurer, verifierSauvegarde } = await import('../src/db/sauvegarde.ts');

type Appel = { fonction: string; corps: any; init: any };
const vraiFetch = globalThis.fetch;
afterEach(() => void (globalThis.fetch = vraiFetch));

/** Remplace le réseau. `repondre` renvoie la réponse, ou lève une erreur pour simuler une coupure. */
function reseau(repondre: (a: Appel) => Response | Promise<Response>) {
  const appels: Appel[] = [];
  globalThis.fetch = (async (url: string, init: any) => {
    assert.ok(url.startsWith('https://test.invalid/rest/v1/rpc/'));
    const appel = { fonction: url.split('/').at(-1)!, corps: JSON.parse(init.body), init };
    appels.push(appel);
    return repondre(appel);
  }) as typeof fetch;
  return appels;
}

const lundi = lundiDe(jourLocal(new Date()));
const ligne = (x: object = {}) => ({ id: 'a', nom: 'Léo', perso: 'lion', semaine: lundi, seances: 3, serie: 4, kilos: 0, developpe_couche: 62.5, squat: null, souleve_de_terre: 100, vu_le: 1, moi: false, ...x });
const sansRecord = { developpe_couche: null, squat: null, souleve_de_terre: null };
const serveur = (lignes: object[] = [ligne()]) => (a: Appel) =>
  a.fonction === 'potes_classement' ? Response.json(lignes) : new Response(null, { status: 204 });
const coupure = () => {
  throw new TypeError('Network request failed');
};
const noms = (appels: Appel[]) => appels.map((a) => a.fonction);

async function inscrit() {
  const db = await baseDeTest();
  await D.ecrireProfil(db, { nom: ' Sam ', perso: 'ours' });
  return db;
}
const identite = async (db: Db) => (await db.getFirstAsync<{ valeur: string }>("SELECT valeur FROM reglage WHERE cle = 'potes_profil'"))?.valeur;

test('classer : ex æquo au même rang, affichés par nom', () => {
  const p = (nom: string, seances: number) => ({ id: nom, nom, seances }) as Pote;
  const r = classer([p('Zoé', 2), p('Tom', 1), p('Élie', 2), p('Max', 5)], 'seances');
  assert.deepEqual(r.map((x) => [x.rang, x.nom]), [[1, 'Max'], [2, 'Élie'], [2, 'Zoé'], [4, 'Tom']]);
});

test('force : sans record en dernier, et ma meilleure place parmi les trois exercices', () => {
  const p = (nom: string, developpe_couche: number | null, squat: number | null, moi = false) =>
    ({ id: nom, nom, moi, developpe_couche, squat, souleve_de_terre: null }) as Pote;
  const potes = [p('Ana', null, 80), p('Moi', 62.5, 100, true), p('Max', 65, null), p('Zoé', 62.5, 100)];
  assert.deepEqual(classer(potes, 'developpe_couche').map((x) => [x.rang, x.nom]), [[1, 'Max'], [2, 'Moi'], [2, 'Zoé'], [4, 'Ana']]);
  const place = maPlaceForce(potes)!;
  assert.deepEqual([place.exo.valeur, place.rang, place.kg], ['squat', 1, 100]);
  assert.equal(maPlaceForce([p('Moi', null, null, true), p('Max', 65, null)]), null);
  assert.equal(maPlaceForce([]), null);
});

test('ecrireVu', () => {
  const t = new Date(2026, 11, 29, 15);
  const vu = (...a: [number, number, number, number, number?]) => ecrireVu(new Date(...a).getTime(), t);
  assert.equal(vu(2026, 11, 29, 15), 'vu à l’instant');
  assert.equal(vu(2026, 11, 29, 16), 'vu à l’instant', 'téléphone en retard');
  assert.equal(vu(2026, 11, 29, 14, 48), 'vu il y a 12 min');
  assert.equal(vu(2026, 11, 29, 12), 'vu il y a 3 h');
  assert.equal(vu(2026, 11, 28, 23), 'vu hier');
  assert.equal(vu(2026, 11, 25, 20), 'vu il y a 4 jours');
});

test('score : semaine du lundi au dimanche, sans échauffement ni séance vide', async () => {
  const db = await baseDeTest();
  await ecrireObjectifSeances(db, 1);
  await P.creerProgramme(db, 'Test', 'fixe', []);
  const modele = await P.creerSeance(db, 1, 'Push', 1);
  await P.ajouterExercice(db, modele, { id: 'developpe-couche', type: 'charge' });
  const faire = async (quand: Date, series: [string, number | null, number | null][], finir = true) => {
    const id = await demarrerSeance(db, modele, null, quand);
    const [e] = await lireExercicesRealises(db, id);
    for (const [i, [type, poids, reps]] of series.entries()) {
      await enregistrerSerie(db, e.id, i, { type: type as 'normale', poids, reps, duree_s: null, distance_m: null, rpe: null, note: null });
    }
    if (finir) await terminerSeance(db, id);
  };
  await faire(new Date(2026, 11, 27, 10), [['normale', 100, 10]]); // dimanche d'avant
  await faire(new Date(2026, 11, 28, 10), [['echauffement', 20, 10], ['normale', 62.5, 8], ['dropset', 40, 10], ['normale', null, 15]]);
  await faire(new Date(2026, 11, 29, 10), []);
  await faire(new Date(2026, 11, 30, 10), [['normale', 500, 10]], false); // pas terminée
  const records = { ...sansRecord, developpe_couche: 100 };
  assert.deepEqual(await D.lireScore(db, new Date(2026, 11, 30, 12)), { semaine: '2026-12-28', seances: 1, serie: 2, records });
  assert.deepEqual(await D.lireScore(db, new Date(2027, 0, 4, 12)), { semaine: '2027-01-04', seances: 0, serie: 2, records });
});

test('records : charge la plus lourde vraiment soulevée, variantes exclues', async () => {
  const db = await baseDeTest();
  await P.creerProgramme(db, 'Test', 'fixe', []);
  const modele = await P.creerSeance(db, 1, 'Full', 1);
  for (const id of ['developpe-couche', 'squat', 'squat-avant', 'souleve-de-terre']) await P.ajouterExercice(db, modele, { id, type: 'charge' });
  const series: Record<string, [string, number | null, number | null][]> = {
    'developpe-couche': [['echauffement', 90, 5], ['normale', 62.5, 1], ['dropset', 40, 10], ['normale', 95, 0], ['normale', 95, null]],
    squat: [['echauffement', 60, 10], ['normale', null, 10]],
    'squat-avant': [['normale', 80, 5]],
    'souleve-de-terre': [['normale', 100, 5], ['dropset', 101.25, 2]],
  };
  const id = await demarrerSeance(db, modele, null, new Date(2026, 0, 5, 10));
  for (const e of await lireExercicesRealises(db, id)) {
    for (const [i, [type, poids, reps]] of series[e.exercice_id].entries()) {
      await enregistrerSerie(db, e.id, i, { type: type as 'normale', poids, reps, duree_s: null, distance_m: null, rpe: null, note: null });
    }
  }
  assert.deepEqual((await D.lireScore(db)).records, sansRecord, 'séance pas terminée');
  await terminerSeance(db, id);
  assert.deepEqual((await D.lireScore(db)).records, { developpe_couche: 62.5, squat: null, souleve_de_terre: 101.25 });
});

test('profil : identité créée une fois, ancien refus redemandé', async () => {
  const db = await baseDeTest();
  assert.equal(await D.aRepondu(db), false);
  await ecrireReglage(db, D.CLE_PROFIL, D.REFUS);
  assert.equal(await D.aRepondu(db), false);
  assert.equal(await D.lireProfil(db), null);
  await D.ecrireProfil(db, { nom: ' Sam ', perso: 'ours' });
  assert.deepEqual(await D.lireProfil(db), { nom: 'Sam', perso: 'ours' });
  const avant = JSON.parse((await identite(db))!);
  assert.match(avant.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.match(avant.secret, /^[0-9a-f]{64}$/);
  await D.ecrireProfil(db, { nom: 'Samy', perso: 'lion' });
  assert.equal(await D.aRepondu(db), true);
  assert.deepEqual(JSON.parse((await identite(db))!), { ...avant, nom: 'Samy', perso: 'lion' });
});

test('synchroniser : n’envoie que le résumé, puis garde le classement', async () => {
  const appels = reseau(serveur([ligne(), ligne({ id: 'b', perso: 'licorne' }), ligne({ id: 'c', perso: 'toString' })]));
  const vide = await baseDeTest();
  assert.equal(await D.synchroniser(vide), 'inactif');
  assert.equal(appels.length, 0);

  const db = await inscrit();
  assert.equal(await D.lireClassement(db), null);
  assert.equal(await D.synchroniser(db), 'ok');
  assert.deepEqual(noms(appels), ['potes_envoyer', 'potes_classement']);
  const { id, secret } = JSON.parse((await identite(db))!);
  assert.deepEqual(appels[0].corps, {
    p_id: id, p_secret: secret, p_nom: 'Sam', p_perso: 'ours', p_semaine: lundi, p_seances: 0, p_serie: 0, p_kilos: 0, p_records: sansRecord,
  });
  assert.deepEqual(appels[0].init.headers, { apikey: 'sb_publishable_test', 'Content-Type': 'application/json' });
  const { potes, maj } = (await D.lireClassement(db))!;
  assert.deepEqual(potes.map((p) => p.perso), ['lion', 'colosse', 'colosse'], 'perso inconnu remplacé');
  assert.ok(Date.now() - maj < 5000);
});

test('classement : scores périmés remis à zéro, records gardés, champs absents tolérés', async () => {
  const { developpe_couche, squat, souleve_de_terre, ...ancienne } = ligne({ semaine: ajouterJours(lundi, -14) });
  reseau(serveur([ligne({ semaine: ajouterJours(lundi, -7) }), ancienne]));
  const db = await inscrit();
  await D.synchroniser(db);
  const { potes } = (await D.lireClassement(db))!;
  assert.deepEqual(potes.map((p) => [p.seances, p.serie, p.developpe_couche, p.squat]), [[0, 4, 62.5, null], [0, 0, null, null]]);
});

test('sans réseau, refus ou réponse étrange : le dernier classement reste', async () => {
  reseau(serveur());
  const db = await inscrit();
  await D.synchroniser(db);
  const avant = await D.lireClassement(db);
  const cas: [(a: Appel) => Response, string][] = [
    [coupure, 'hors-ligne'],
    [() => new Response('', { status: 503 }), 'hors-ligne'],
    [() => new Response('', { status: 429 }), 'hors-ligne'],
    [() => new Response('<html>Wi-Fi</html>'), 'hors-ligne'],
    [() => Response.json({ message: 'secret refusé' }, { status: 400 }), 'refuse'],
    [(a) => (a.fonction === 'potes_classement' ? coupure() : new Response(null, { status: 204 })), 'hors-ligne'],
  ];
  for (const [repondre, attendu] of cas) {
    reseau(repondre);
    assert.equal(await D.synchroniser(db), attendu);
    assert.deepEqual(await D.lireClassement(db), avant);
  }
});

test('appels simultanés : un seul échange, plus un pour les changements arrivés pendant', async () => {
  const db = await inscrit();
  const appels = reseau(serveur());
  assert.deepEqual(await Promise.all([D.synchroniser(db), D.synchroniser(db), D.synchroniser(db)]), ['ok', 'ok', 'ok']);
  assert.equal(appels.length, 2);

  let suite: Promise<unknown> | null = null;
  const autres = reseau(async (a) => {
    if (!suite) {
      await D.ecrireProfil(db, { nom: 'Nouveau', perso: 'ours' });
      suite = Promise.all([D.synchroniser(db), D.synchroniser(db)]);
    }
    return serveur()(a);
  });
  await D.synchroniser(db);
  await suite;
  assert.deepEqual(autres.filter((a) => a.fonction === 'potes_envoyer').map((a) => a.corps.p_nom), ['Sam', 'Nouveau']);
});

test('quitter : rien n’est effacé sans confirmation, et une synchronisation en cours ne réinscrit pas', async () => {
  const db = await inscrit();
  reseau(serveur());
  await D.synchroniser(db);
  for (const repondre of [coupure, () => new Response('<html>Wi-Fi</html>')]) {
    reseau(repondre);
    assert.equal(await D.quitter(db), false);
    assert.ok(await D.lireProfil(db));
    assert.ok(await D.lireClassement(db));
  }

  const appels = reseau(async (a) => {
    await new Promise((r) => setTimeout(r, 5));
    return serveur()(a);
  });
  const resultats = await Promise.all([D.synchroniser(db), D.quitter(db), new Promise((r) => setTimeout(r, 2)).then(() => D.synchroniser(db))]);
  assert.deepEqual(resultats, ['ok', true, 'inactif']);
  assert.deepEqual(noms(appels), ['potes_envoyer', 'potes_classement', 'potes_quitter']);
  assert.equal(await D.lireProfil(db), null);
  assert.equal(await D.lireClassement(db), null);
  assert.equal(await D.aRepondu(db), true);
});

test('sauvegarde : l’identité suit, et la réponse donnée sur ce téléphone n’est pas perdue', async () => {
  const db = await inscrit();
  const moi = await identite(db);
  const mienne = await exporter(db);
  const ancienne = await exporter(await baseDeTest());
  const remettre = async (d: Db, texte: string) => restaurer(d, await verifierSauvegarde(d, texte));

  const neuf = await baseDeTest();
  await ecrireReglage(neuf, D.CLE_PROFIL, D.REFUS);
  await remettre(neuf, mienne);
  assert.equal(await identite(neuf), moi, 'nouveau téléphone');

  await remettre(db, ancienne);
  assert.equal(await identite(db), moi, 'sauvegarde d’avant l’inscription');

  reseau(serveur());
  await D.quitter(db);
  await remettre(db, mienne);
  assert.equal(await D.lireProfil(db), null, 'personne retirée');
});

test('le partage de programme ne contient ni identifiant ni secret', async () => {
  const db = await inscrit();
  await P.creerProgramme(db, 'Test', 'fixe', []);
  const seance = await P.creerSeance(db, 1, 'Push', 1);
  await P.ajouterExercice(db, seance, { id: 'developpe-couche', type: 'charge' });
  const texte = JSON.stringify(await preparerPartage(db, (await P.programmeActif(db))!, [seance]));
  const { id, secret } = JSON.parse((await identite(db))!);
  assert.ok(texte.includes('developpe-couche'));
  assert.ok(!texte.includes(id) && !texte.includes(secret));
});
