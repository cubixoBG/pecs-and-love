import { codeBarresValide, lireProduit } from '@/domaine/nutrition';

/**
 * Adresse de contact dédiée, exigée par Open Food Facts et visible dans chaque requête (ADR 0008).
 * Tant qu'elle est vide, aucune requête ne part : seuls les produits déjà enregistrés sont reconnus.
 */
const CONTACT = process.env.EXPO_PUBLIC_CONTACT_OFF;

export const rechercheEnLigne = Boolean(CONTACT);

/** null : produit introuvable, pas de réseau ou recherche désactivée. La saisie manuelle prend le relais. */
export async function chercherProduit(code: string) {
  if (!CONTACT || !codeBarresValide(code)) return null;
  const arret = new AbortController();
  const minuterie = setTimeout(() => arret.abort(), 8000);
  try {
    const reponse = await fetch(
      `https://world.openfoodfacts.org/api/v3/product/${code}?fields=product_name,product_name_fr,nutriments`,
      { headers: { 'User-Agent': `PecsAndLove/1.0 (${CONTACT})` }, signal: arret.signal }
    );
    return reponse.ok ? lireProduit(await reponse.json()) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(minuterie);
  }
}
