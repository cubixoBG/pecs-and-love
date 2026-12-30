/** Projet Supabase du coin potes, lu dans l'environnement (voir .env.example). Sans lui, tout le coin potes est masqué. */
export const URL_POTES = process.env.EXPO_PUBLIC_POTES_URL;
/** Clé publique (« publishable ») uniquement : jamais la clé secrète, elle serait lisible dans l'app. */
export const CLE_PUBLIQUE = process.env.EXPO_PUBLIC_POTES_CLE;
export const potesActifs = Boolean(URL_POTES && CLE_PUBLIQUE);
