import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { migrer, VERSION_SCHEMA } from '../src/db/migrations.ts';
import * as N from '../src/db/nutrition.ts';
import { exporter, restaurer, verifierSauvegarde } from '../src/db/sauvegarde.ts';
import type { Db } from '../src/db/types';
import {
  alimentLibre, alimentProduit, aliments, apports, chercher, choisir, ecrireQuantite, indexer, nomAuto, totalRepas, type AlimentChoisi,
} from '../src/domaine/aliments.ts';
import { clesMacros } from '../src/domaine/nutrition.ts';
import { baseDeTest } from './base.ts';

const jour = '2026-12-29';
const vide = { kcal: null, proteines: null, glucides: null, lipides: null };
const index = indexer(aliments);
const premiers = (saisie: string, n = 1) => chercher(index, saisie).slice(0, n).map((a) => a.nom);
const prendre = (saisie: string, grammes?: number): AlimentChoisi => {
  const a = choisir(chercher(index, saisie)[0]);
  return grammes === undefined ? a : { ...a, grammes, portion: null, portion_g: null };
};
const repas = (choisis: AlimentChoisi[], r: Partial<N.Repas> = {}) => ({
  jour, moment: 'midi' as const, nom: nomAuto(choisis), cheat: 0, ...totalRepas(choisis), ...r,
});

test('table : clés et noms uniques, bornes, portions et cohérence des calories', () => {
  assert.ok(aliments.length >= 350);
  assert.equal(new Set(aliments.map((a) => a.cle)).size, aliments.length);
  assert.equal(new Set(aliments.map((a) => a.nom)).size, aliments.length);
  for (const a of aliments) {
    assert.match(a.cle, /^[cu]\d+$/);
    assert.ok(a.nom.length > 1 && a.nom.length <= 50, a.nom);
    for (const m of clesMacros) assert.ok(a[m] === null || (a[m]! >= 0 && a[m]! <= (m === 'kcal' ? 900 : 100)), `${a.nom} ${m}`);
    assert.ok((a.proteines ?? 0) + (a.glucides ?? 0) + (a.lipides ?? 0) <= 101, a.nom);
    for (const p of a.portions) assert.ok(p.nom && p.g > 0 && p.g <= 1000, `${a.nom} ${p.nom}`);
    if (clesMacros.some((m) => a[m] === null) || a.synonymes.includes('alcool')) continue;
    // Les fibres (2 kcal/g) et les acides ne sont pas dans la table : ils expliquent l'écart vers le haut.
    const ecart = a.kcal! - (4 * a.proteines! + 4 * a.glucides! + 9 * a.lipides!);
    const fibres = /légum|fruit|Artichaut|chia|lin$/i.test(a.nom + a.synonymes) ? 75 : 0;
    assert.ok(ecart > -8 - a.kcal! * 0.05 && ecart < 10 + a.kcal! * 0.1 + fibres, `${a.nom} : écart de ${ecart}`);
  }
});

test('recherche : accents, casse, pluriel, ordre des mots et synonymes', () => {
  assert.equal(premiers('BŒUF hache steak')[0], 'Steak haché 5 % MG, cuit');
  assert.equal(premiers('blanc de poulet')[0], 'Poulet, filet sans peau, cuit');
  assert.equal(premiers('pdt')[0], 'Pommes de terre, cuites à l’eau');
  assert.equal(premiers('oeufs')[0], 'Œuf entier, cru');
  assert.deepEqual(premiers('riz', 2), ['Riz blanc, cuit', 'Riz blanc, cru']);
  assert.equal(premiers('haricot vert')[0], 'Haricots verts, cuits');
  assert.deepEqual(premiers('cuit basmati', 9), ['Riz basmati, cuit']);
  assert.ok(premiers('pat', 9).includes('Pâtes, cuites'), 'mot en cours de frappe');
  assert.deepEqual([premiers('  '), premiers('de'), premiers('xyzzy')], [[], [], []]);
  const avecProduit = indexer([alimentProduit({ code: '1', nom: 'Skyr vanille', ...vide, kcal: 60 }), ...aliments]);
  assert.equal(chercher(avecProduit, 'skyr')[0].cle, 'p1');
});

test('quantités : portions, grammes, et inconnu qui reste inconnu', () => {
  const jambon = choisir({ cle: 'c1', nom: 'Jambon', portions: [{ nom: 'tranche', g: 40 }], synonymes: '', kcal: 100, proteines: 20, glucides: null, lipides: 0 });
  assert.equal(ecrireQuantite(jambon), '1 tranche (40 g)');
  const deux = { ...jambon, grammes: 100 };
  assert.equal(ecrireQuantite(deux), '2,5 tranches (100 g)');
  assert.deepEqual(apports(deux), { kcal: 100, proteines: 20, glucides: null, lipides: 0 });
  assert.equal(ecrireQuantite({ ...jambon, portion: 'petite boîte', grammes: 80 }), '2 petites boîtes (80 g)');
  assert.equal(ecrireQuantite({ ...jambon, portion: 'morceau', grammes: 80 }), '2 morceaux (80 g)');
  assert.equal(ecrireQuantite({ ...jambon, portion: 'cuillère à soupe', grammes: 80 }), '2 cuillères à soupe (80 g)');
  assert.equal(ecrireQuantite({ ...jambon, portion: null, portion_g: null, grammes: 150 }), '150 g');
  assert.equal(ecrireQuantite(alimentLibre('Tacos', vide)), '1 portion', 'poids inconnu : pas affiché');
});

test('total du repas : somme de ce qui est connu, null si rien ne l’est', () => {
  const a = { ...prendre('riz blanc cuit', 200) };
  const b = { ...alimentLibre('Sauce maison', { ...vide, kcal: 90 }) };
  assert.deepEqual(totalRepas([a, b]), {
    kcal: Math.round(a.kcal! * 2) + 90, proteines: a.proteines! * 2, glucides: a.glucides! * 2, lipides: a.lipides! * 2, quantite_g: null,
  });
  assert.deepEqual(totalRepas([alimentLibre('Tacos', vide)]), { ...vide, quantite_g: null });
  assert.equal(totalRepas([a, prendre('banane')]).quantite_g, 320);
});

test('nom du repas', () => {
  assert.equal(nomAuto([prendre('filet poulet cuit'), prendre('riz blanc'), prendre('brocoli')]), 'Poulet, riz blanc, brocoli');
  assert.equal(nomAuto([prendre('steak haché 5'), prendre('fromage blanc 0'), prendre('steak haché 5')]), 'Steak haché, fromage blanc');
  const cinq = ['poulet', 'riz blanc', 'brocoli', 'banane', 'kiwi'].map((m) => prendre(m));
  assert.equal(nomAuto(cinq), 'Poulet, riz blanc, brocoli et 2 autres');
  assert.equal(nomAuto([prendre('riz blanc'), choisir(alimentProduit({ code: '1', nom: 'BN, choco 30%', ...vide }))]), 'Riz blanc, BN, choco 30%');
  assert.equal(nomAuto([]), '');
});

test('repas composé : relu, modifié, compté dans le jour, effacé avec ses aliments', async () => {
  const db = await baseDeTest();
  const choisis = [prendre('filet poulet cuit'), prendre('riz blanc cuit', 200)];
  await N.enregistrerRepas(db, repas(choisis), null, false, choisis);
  await N.enregistrerRepas(db, repas([], { nom: 'Pomme', kcal: 80 }), null, false);
  const [r] = await N.listerRepas(db, jour);
  assert.equal(r.partiel, 0);
  assert.deepEqual(await N.listerAliments(db, 'repas_id', r.id), choisis);
  let total = await N.totalDuJour(db, jour);
  assert.ok(Math.abs(total.kcal.valeur - r.kcal! - 80) < 0.01);
  assert.deepEqual([total.kcal.partiel, total.proteines.partiel], [false, true], 'la pomme n’a pas de protéines connues');

  const autres = [choisis[1], alimentLibre('Sauce', { ...vide, proteines: 1 })];
  await N.enregistrerRepas(db, { ...repas(autres), nom: 'Mon plat' }, r.id, false, autres);
  assert.deepEqual(await N.listerAliments(db, 'repas_id', r.id), autres);
  total = await N.totalDuJour(db, jour);
  assert.equal(total.kcal.partiel, true, 'la sauce sans calories rend le total partiel');
  assert.equal((await N.listerRepas(db, jour))[0].partiel, 1);

  await N.supprimerRepas(db, r.id);
  assert.equal((await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM aliment_repas'))!.n, 0);
});

test('récents : une fois chacun, le dernier d’abord, avec sa dernière quantité', async () => {
  const db = await baseDeTest();
  for (const choisis of [[prendre('banane', 100)], [prendre('kiwi')], [prendre('banane', 90), alimentLibre('Tacos', vide), alimentLibre('Gratin', vide)]]) {
    await N.enregistrerRepas(db, repas(choisis), null, true, choisis);
  }
  assert.deepEqual((await N.alimentsRecents(db)).map((a) => [a.nom, a.grammes]), [['Gratin', 100], ['Tacos', 100], ['Banane', 90], ['Kiwi', 80]]);
});

test('favori composé : gardé avec ses aliments, indépendant du repas', async () => {
  const db = await baseDeTest();
  const choisis = [prendre('skyr'), prendre('banane')];
  await N.enregistrerRepas(db, repas(choisis), null, true, choisis);
  await N.supprimerRepas(db, (await N.listerRepas(db, jour))[0].id);
  const [f] = await N.listerFavoris(db);
  assert.deepEqual(await N.listerAliments(db, 'favori_id', f.id), choisis);
  assert.deepEqual(await N.alimentsRecents(db), [], 'un favori n’est pas un aliment mangé');
  await N.supprimerFavori(db, f.id);
  assert.equal((await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM aliment_repas'))!.n, 0);
});

test('migration depuis la version 5 : repas et favoris intacts', async () => {
  const neuve = await baseDeTest();
  const sqlite = new DatabaseSync(':memory:');
  // Base de la version d'avant : le schéma actuel sans la table des aliments.
  const schema = await neuve.getAllAsync<{ sql: string }>("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND tbl_name <> 'aliment_repas' ORDER BY type DESC");
  for (const { sql } of schema) sqlite.exec(sql);
  sqlite.exec(`PRAGMA user_version = 5;
    INSERT INTO repas (jour, moment, nom, quantite_g, kcal) VALUES ('${jour}', 'midi', 'Kebab', 350, 700);
    INSERT INTO favori (nom, proteines) VALUES ('Shaker', 25);`);
  const db = {
    execAsync: async (sql: string) => sqlite.exec(sql),
    getAllAsync: async (sql: string, p: any[] = []) => sqlite.prepare(sql).all(...p).map((l) => ({ ...l })),
    getFirstAsync: async (sql: string, p: any[] = []) => sqlite.prepare(sql).get(...p) ?? null,
    withTransactionAsync: async (tache: () => Promise<void>) => tache(),
  } as unknown as Db;
  await migrer(db);
  assert.equal((await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version, VERSION_SCHEMA);
  const [r] = await N.listerRepas(db, jour);
  assert.deepEqual([r.nom, r.quantite_g, r.kcal, r.partiel], ['Kebab', 350, 700, 0]);
  assert.deepEqual(await N.listerAliments(db, 'repas_id', r.id), []);
  assert.deepEqual((await N.listerFavoris(db)).map((f) => [f.nom, f.proteines]), [['Shaker', 25]]);
  assert.deepEqual((await N.totalDuJour(db, jour)).kcal, { valeur: 700, partiel: false });
});

test('sauvegarde : aller-retour des aliments, et une ancienne sauvegarde passe toujours', async () => {
  const db = await baseDeTest();
  const choisis = [prendre('banane'), prendre('riz blanc', 150)];
  await N.enregistrerRepas(db, repas(choisis), null, true, choisis);
  const texte = await exporter(db);
  const cible = await baseDeTest();
  await restaurer(cible, await verifierSauvegarde(cible, texte));
  assert.deepEqual(JSON.parse(await exporter(cible)).tables, JSON.parse(texte).tables);

  const ancienne = JSON.parse(texte);
  delete ancienne.tables.aliment_repas;
  ancienne.schema = 5;
  await restaurer(cible, await verifierSauvegarde(cible, JSON.stringify(ancienne)));
  const [r] = await N.listerRepas(cible, jour);
  assert.equal(r.nom, 'Banane, riz blanc');
  assert.deepEqual(await N.listerAliments(cible, 'repas_id', r.id), []);
  assert.ok(Math.abs((await N.totalDuJour(cible, jour)).kcal.valeur - r.kcal!) < 0.01);
});
