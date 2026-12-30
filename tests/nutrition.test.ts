import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as N from '../src/db/nutrition.ts';
import { exporter, restaurer, verifierSauvegarde } from '../src/db/sauvegarde.ts';
import { calculerObjectifs, codeBarresValide, ecrireMacros, lireProduit, momentDe, pourQuantite, totaux, type Profil } from '../src/domaine/nutrition.ts';
import { baseDeTest } from './base.ts';

const vide = { kcal: null, proteines: null, glucides: null, lipides: null };
const repas = (r: Partial<N.Repas>) => ({ jour: '2026-12-29', moment: 'midi' as const, nom: 'Repas', quantite_g: null, cheat: 0, ...vide, ...r });
const profil: Profil = { sexe: 'homme', age: 25, taille_cm: 180, poids_kg: 80, activite: 'moyenne', but: 'maintien' };

test('objectifs : formule, cohérence et garde-fous', () => {
  // 10×80 + 6,25×180 − 5×25 + 5 = 1805 ; × 1,55 = 2798
  const o = calculerObjectifs(profil)!;
  assert.deepEqual([o.kcal, o.proteines, o.eau_ml], [2800, 144, 2800]);
  assert.ok(Math.abs(o.proteines! * 4 + o.glucides! * 4 + o.lipides! * 9 - o.kcal!) < 15);
  assert.equal(calculerObjectifs({ ...profil, sexe: 'femme' })!.kcal, 2540);
  assert.ok(calculerObjectifs({ ...profil, but: 'perte' })!.kcal! < 2800);
  assert.ok(calculerObjectifs({ ...profil, but: 'prise' })!.kcal! > 2800);
  // Jamais sous le métabolisme de base, ni de déficit en sous-poids.
  assert.equal(calculerObjectifs({ ...profil, activite: 'faible', but: 'perte' })!.kcal, 1840);
  assert.ok(calculerObjectifs({ ...profil, age: 60, activite: 'faible', but: 'perte' })!.kcal! >= 1630);
  const maigre = { ...profil, poids_kg: 55 };
  assert.deepEqual(calculerObjectifs({ ...maigre, but: 'perte' }), calculerObjectifs(maigre));
  for (const p of [{ age: 17 }, { age: 0 }, { taille_cm: 18 }, { poids_kg: 8 }]) assert.equal(calculerObjectifs({ ...profil, ...p }), null);
});

test('totaux : une valeur manquante rend le total partiel, pas nul', () => {
  const t = totaux([{ ...vide, proteines: 30, kcal: 500 }, { ...vide, proteines: 20 }]);
  assert.deepEqual(t.proteines, { valeur: 50, partiel: false });
  assert.deepEqual(t.kcal, { valeur: 500, partiel: true });
  assert.deepEqual(totaux([]).kcal, { valeur: 0, partiel: false });
});

test('quantité : inconnu reste inconnu, zéro reste zéro', () => {
  assert.deepEqual(pourQuantite({ kcal: 539, proteines: 6.3, glucides: 0, lipides: null }, 15), {
    kcal: 80.85, proteines: 0.95, glucides: 0, lipides: null,
  });
  assert.deepEqual(pourQuantite({ ...vide, kcal: 539 }, null), vide);
  assert.equal(ecrireMacros({ ...vide, kcal: 80.85, glucides: 0 }), '81 kcal, 0 g glucides');
  assert.equal(ecrireMacros(vide), '');
});

test('Open Food Facts : réponses réelles et douteuses', () => {
  const n = { 'energy-kcal_100g': 539, 'energy-kj_100g': 2252, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 };
  assert.deepEqual(lireProduit({ status: 'success', product: { product_name: 'Nutella', product_name_fr: ' ', nutriments: n } }), {
    nom: 'Nutella', kcal: 539, proteines: 6.3, glucides: 57.5, lipides: 30.9,
  });
  assert.deepEqual(lireProduit({ product: { nutriments: { 'energy-kj_100g': 418.4, proteins_100g: '12', fat_100g: 500, carbohydrates_100g: -1 } } }), {
    nom: '', kcal: 100, proteines: null, glucides: null, lipides: null,
  });
  for (const r of [null, 'x', [], {}, { status: 'failure' }, { product: null }]) assert.equal(lireProduit(r), null);
  assert.ok(codeBarresValide('3017620422003') && codeBarresValide('96385074'));
  assert.ok(!codeBarresValide('123') && !codeBarresValide('../../x') && !codeBarresValide('301762042200A'));
});

test('moments de la journée', () => {
  const a = (h: number) => momentDe(new Date(2026, 11, 29, h));
  assert.deepEqual([8, 12, 16, 20, 23, 2].map(a), ['matin', 'midi', 'collation', 'soir', 'collation', 'collation']);
});

test('eau : somme par jour, annuler retire le dernier', async () => {
  const db = await baseDeTest();
  await N.ajouterEau(db, '2026-12-28', 500);
  await N.ajouterEau(db, '2026-12-29', 250);
  await N.ajouterEau(db, '2026-12-29', 750);
  assert.equal(await N.totalEau(db, '2026-12-29'), 1000);
  await N.annulerDerniereEau(db, '2026-12-29');
  await N.annulerDerniereEau(db, '2026-12-30');
  assert.equal(await N.totalEau(db, '2026-12-29'), 250);
  assert.equal(await N.totalEau(db, '2026-12-28'), 500);
});

test('repas : sans aucun chiffre, modifié, favori et cheat meals', async () => {
  const db = await baseDeTest();
  await N.enregistrerRepas(db, repas({ nom: 'Kebab', cheat: 1 }), null, false);
  await N.enregistrerRepas(db, repas({ nom: 'Skyr', moment: 'matin', proteines: 20 }), null, true);
  await N.enregistrerRepas(db, repas({ nom: 'Pizza', cheat: 1, jour: '2027-01-03' }), null, false);
  await N.enregistrerRepas(db, repas({ nom: 'Raclette', cheat: 1, jour: '2027-01-04' }), null, false);
  const [skyr, kebab] = await N.listerRepas(db, '2026-12-29');
  assert.deepEqual([skyr.nom, kebab.nom, kebab.kcal], ['Skyr', 'Kebab', null]);
  assert.equal(await N.cheatsDeLaSemaine(db, '2026-12-29'), 2, 'du lundi au dimanche');
  await N.enregistrerRepas(db, { ...skyr, proteines: 25 }, skyr.id, false);
  assert.equal((await N.lireRepas(db, skyr.id))?.proteines, 25);
  assert.deepEqual((await N.listerFavoris(db)).map((f) => [f.nom, f.proteines]), [['Skyr', 20]], 'le favori garde ses valeurs');
});

test('produit : retrouvé hors ligne, le corriger ne change pas les repas passés', async () => {
  const db = await baseDeTest();
  const p = { code: '3017620422003', nom: 'Pâte', ...vide, kcal: 539 };
  await N.garderProduit(db, p);
  await N.enregistrerRepas(db, repas({ nom: p.nom, quantite_g: 20, ...pourQuantite(p, 20) }), null, false);
  await N.garderProduit(db, { ...p, kcal: 100 });
  assert.equal((await N.lireProduitLocal(db, p.code))?.kcal, 100);
  assert.equal((await N.listerRepas(db, '2026-12-29'))[0].kcal, 107.8);
});

test('réglages et sauvegarde de la nutrition', async () => {
  const db = await baseDeTest();
  const eau = async () => (await N.lireReglagesNutrition(db)).contenances;
  assert.deepEqual(await eau(), { gorgee: 30, verre: 250, bouteille: 500, gourde: 750 });
  await db.runAsync("INSERT INTO reglage (cle, valeur) VALUES ('nutrition', ?)", ['{"boutonsEau":[200,1000]}']);
  assert.deepEqual(await eau(), { gorgee: 30, verre: 200, bouteille: 500, gourde: 1000 }, 'anciens réglages repris');
  await N.ecrireReglagesNutrition(db, { ...(await N.lireReglagesNutrition(db)), quotaCheat: 2, profil });
  await N.ajouterEau(db, '2026-12-29', 250);
  await N.enregistrerRepas(db, repas({ proteines: 30 }), null, true);
  const texte = await exporter(db);
  const cible = await baseDeTest();
  await restaurer(cible, await verifierSauvegarde(cible, texte));
  assert.deepEqual(JSON.parse(await exporter(cible)).tables, JSON.parse(texte).tables);
  assert.equal((await N.lireReglagesNutrition(cible)).quotaCheat, 2);
});
