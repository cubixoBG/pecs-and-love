import { Directory, File, Paths } from 'expo-file-system';

import { supprimerPhoto, type Photo } from '@/db/corps';
import type { Db } from '@/db/types';

const MAX_EXPORT_MO = 60;

/** Ce dossier est exclu de la sauvegarde Android (ADR 0003). */
const dossier = () => new Directory(Paths.document, 'photos');
export const fichierPhoto = (nom: string) => new File(dossier(), nom);

/** Copie la photo dans l'app et rend son nom. */
export async function garderPhoto(uri: string): Promise<string> {
  dossier().create({ idempotent: true, intermediates: true });
  const nom = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  await new File(uri).copy(fichierPhoto(nom));
  return nom;
}

export async function effacerPhoto(db: Db, photo: Photo) {
  await supprimerPhoto(db, photo.id);
  const fichier = fichierPhoto(photo.fichier);
  if (fichier.exists) fichier.delete();
}

/** Contenu des photos en base64, pour l'export. */
export async function lirePhotos(photos: Photo[]): Promise<Record<string, string>> {
  const presentes = photos.filter((p) => fichierPhoto(p.fichier).exists);
  const mo = presentes.reduce((n, p) => n + (fichierPhoto(p.fichier).size ?? 0), 0) / 1e6;
  if (mo > MAX_EXPORT_MO) {
    throw new Error(`Tes photos pèsent ${Math.round(mo)} Mo, c’est trop pour un seul fichier (${MAX_EXPORT_MO} Mo maximum). Exporte sans les photos.`);
  }
  const contenu: Record<string, string> = {};
  for (const p of presentes) contenu[p.fichier] = await fichierPhoto(p.fichier).base64();
  return contenu;
}

/** Écrit les photos d'une sauvegarde déjà vérifiée. */
export function ecrirePhotos(photos: Record<string, string>) {
  dossier().create({ idempotent: true, intermediates: true });
  for (const [nom, base64] of Object.entries(photos)) {
    const fichier = fichierPhoto(nom);
    fichier.create({ overwrite: true });
    fichier.write(base64, { encoding: 'base64' });
  }
}
