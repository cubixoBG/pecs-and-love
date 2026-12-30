import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as C from '../src/db/corps.ts';
import { exporter, restaurer, verifierSauvegarde } from '../src/db/sauvegarde.ts';
import { dureeNuit, ecrireHeures, moyenne7Jours } from '../src/domaine/corps.ts';
import { baseDeTest } from './base.ts';

test('nuit : passage de minuit et durées', () => {
  assert.equal(dureeNuit('23:30', '07:15'), 465);
  assert.equal(dureeNuit('01:00', '08:00'), 420);
  assert.equal(ecrireHeures(465), '7 h 45');
});

test('moyenne du poids : seulement les 7 derniers jours', () => {
  const m = moyenne7Jours([{ jour: '2026-12-01', kg: 90 }, { jour: '2026-12-08', kg: 80 }, { jour: '2026-12-14', kg: 82 }]);
  assert.deepEqual(m.map((p) => p.kg), [90, 80, 81]);
});

test('poids, mensurations et nuits : une valeur par jour, remplacée', async () => {
  const db = await baseDeTest();
  await C.enregistrerPesee(db, '2026-12-01', 80);
  await C.enregistrerPesee(db, '2026-12-01', 81);
  assert.deepEqual(await C.listerPesees(db), [{ jour: '2026-12-01', kg: 81 }]);
  await C.enregistrerMensuration(db, { jour: '2026-12-01', zone: 'bras', cm: 38 });
  await C.enregistrerMensuration(db, { jour: '2026-12-01', zone: 'taille', cm: 80 });
  await C.supprimerMensuration(db, '2026-12-01', 'bras');
  assert.equal((await C.listerMensurations(db)).length, 1);
  await C.enregistrerNuit(db, { jour: '2026-12-01', coucher: '23:00', lever: '07:00', qualite: 4 });
  assert.equal((await C.lireNuit(db, '2026-12-01'))?.qualite, 4);
});

test('compléments : cochés par jour, retirés sans perdre l’historique', async () => {
  const db = await baseDeTest();
  await C.ajouterComplement(db, 'Créatine');
  const [c] = await C.listerComplements(db, '2026-12-01');
  await C.basculerComplement(db, c, '2026-12-01');
  assert.equal((await C.listerComplements(db, '2026-12-01'))[0].pris, 1);
  assert.equal((await C.listerComplements(db, '2026-12-02'))[0].pris, 0);
  await C.retirerComplement(db, c.id);
  assert.equal((await C.listerComplements(db, '2026-12-01')).length, 0);
  assert.equal((await db.getAllAsync('SELECT * FROM complement_pris')).length, 1);
});

test('export : photos seulement sur demande', async () => {
  const db = await baseDeTest();
  await C.ajouterPhoto(db, '2026-12-01', 'a-1.jpg');
  const sans = await exporter(db);
  assert.ok(!sans.includes('a-1.jpg'));

  // Restaurer un export sans photos ne touche pas à celles du téléphone.
  await restaurer(db, await verifierSauvegarde(db, sans));
  assert.equal((await C.listerPhotos(db)).length, 1);

  const avec = await exporter(db, { 'a-1.jpg': 'QUJD' });
  const autre = await baseDeTest();
  const lue = await verifierSauvegarde(autre, avec);
  assert.equal(lue.photos?.['a-1.jpg'], 'QUJD');
  await restaurer(autre, lue);
  assert.equal((await C.listerPhotos(autre))[0].fichier, 'a-1.jpg');
});

test('import : un nom de photo piégé est refusé', async () => {
  const db = await baseDeTest();
  const base = JSON.parse(await exporter(db, {}));
  for (const nom of ['../../a.jpg', 'a/b.jpg', 'a.exe']) {
    await assert.rejects(verifierSauvegarde(db, JSON.stringify({ ...base, photos: { [nom]: '' } })));
  }
  const orpheline = { ...base, tables: { ...base.tables, photo: [{ id: 1, jour: '2026-12-01', fichier: '../x.jpg' }] } };
  await assert.rejects(verifierSauvegarde(db, JSON.stringify(orpheline)));
});

test('compléments : « C’est pris » coche tout, sans doublon', async () => {
  const db = await baseDeTest();
  await C.ajouterComplement(db, 'Créatine');
  await C.ajouterComplement(db, 'Whey');
  const [c] = await C.listerComplements(db, '2026-12-01');
  await C.basculerComplement(db, c, '2026-12-01');
  await C.prendreComplements(db, '2026-12-01');
  assert.deepEqual((await C.listerComplements(db, '2026-12-01')).map((x) => x.pris), [1, 1]);
});
