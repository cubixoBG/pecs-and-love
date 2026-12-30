/**
 * Icônes de l'app, dessinées sur une grille de 24. `fond` : aplat léger. `trait` : contour.
 * Ajouter une icône ici suffit pour l'utiliser avec <Icone nom="…" />.
 */
type Trace = { fond?: string; trait: string };

const COEUR = 'M12 20.5C6.5 16.6 3 13.2 3 9.2C3 6.2 5.3 4 8 4C9.8 4 11.2 4.9 12 6.4C12.8 4.9 14.2 4 16 4C18.7 4 21 6.2 21 9.2C21 13.2 17.5 16.6 12 20.5Z';
const GOUTTE = 'M12 2.8C15.5 7 18.8 10.8 18.8 14.7A6.8 6.8 0 0 1 5.2 14.7C5.2 10.8 8.5 7 12 2.8Z';
const cercle = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`;

const disques =
  'M5.5 7H7A1 1 0 0 1 8 8V16A1 1 0 0 1 7 17H5.5A1 1 0 0 1 4.5 16V8A1 1 0 0 1 5.5 7ZM17 7H18.5A1 1 0 0 1 19.5 8V16A1 1 0 0 1 18.5 17H17A1 1 0 0 1 16 16V8A1 1 0 0 1 17 7Z';
const page = 'M5 5.5H19A2 2 0 0 1 21 7.5V18.5A2 2 0 0 1 19 20.5H5A2 2 0 0 1 3 18.5V7.5A2 2 0 0 1 5 5.5Z';
const pomme =
  'M12 8C10.5 6.8 8.8 6.5 7.3 7C4.9 7.8 3.8 10.2 4.2 13C4.7 17 7.3 20.8 9.6 20.8C10.6 20.8 11.1 20.3 12 20.3C12.9 20.3 13.4 20.8 14.4 20.8C16.7 20.8 19.3 17 19.8 13C20.2 10.2 19.1 7.8 16.7 7C15.2 6.5 13.5 6.8 12 8Z';
const flamme = 'M12 21C8 21 5 18.2 5 14.3C5 11.2 7 9.3 8.3 7.2C8.9 8.6 9.5 9.4 10.4 9.9C10.2 7 11.3 4.5 13.8 2.8C13.8 6.4 19 8.8 19 14.2C19 18.2 16 21 12 21Z';
const coupe = 'M7 4H17V10A5 5 0 0 1 7 10Z';
const couronne = 'M4 18L3 7.5L8 11.5L12 5L16 11.5L21 7.5L20 18Z';
const part = 'M3.5 7.5C8.5 4 15.5 4 20.5 7.5L12 21.5Z';
const lune = 'M20.5 14.2A8.8 8.8 0 1 1 10.2 3.4A7 7 0 0 0 20.5 14.2Z';
const eclair = 'M13.5 2.5L5 13.5H11L10 21.5L19 10H13Z';
const biceps =
  'M4 19.5C3.5 14 5.5 8.5 8 4.5C9 3.2 12 3.3 12.3 5C12.5 6.4 11 7.2 10 7.4L10.3 11C12.5 9.3 16 9.2 18.5 11C21.5 13.3 21 18 17.5 19.8C13.5 21.5 8 21 4 19.5Z';
const etoile = 'M11 4C11.7 9 14.2 11.6 19 12.5C14.2 13.4 11.7 16 11 21C10.3 16 7.8 13.4 3 12.5C7.8 11.6 10.3 9 11 4Z';
const coeurBas = 'M12 21.5C7.6 18.5 5 15.9 5 12.9C5 10.6 6.7 9 8.8 9C10.2 9 11.4 9.7 12 10.8C12.6 9.7 13.8 9 15.2 9C17.3 9 19 10.6 19 12.9C19 15.9 16.4 18.5 12 21.5Z';
const ailes =
  'M12 9.5C10.5 5.5 7 3.8 4.5 4.8C2 5.9 2.8 10.5 6 12C3.8 13.5 4 17.8 6.5 19C9 20 11.2 17.5 12 14.5C12.8 17.5 15 20 17.5 19C20 17.8 20.2 13.5 18 12C21.2 10.5 22 5.9 19.5 4.8C17 3.8 13.5 5.5 12 9.5Z';
const tete = 'M8 21C7.5 17 7 14.5 7 11.5A5 5 0 0 1 17 11C17 14.5 18.5 17.5 19.5 21Z';
const hibou = 'M5 4L8 6H16L19 4V14.5A7 7 0 0 1 5 14.5Z';
const carapace = 'M4 15.5C4 10.5 7.3 7 11 7C14.7 7 18 10.5 18 15.5Z';
const boitier = 'M4.5 7.5H7.5L9 5H15L16.5 7.5H19.5A1.5 1.5 0 0 1 21 9V18A1.5 1.5 0 0 1 19.5 19.5H4.5A1.5 1.5 0 0 1 3 18V9A1.5 1.5 0 0 1 4.5 7.5Z';

export const formes = { coeur: COEUR, goutte: GOUTTE };

export const traces = {
  // Onglets
  accueil: { fond: COEUR, trait: `${COEUR}M8.5 11H15.5M8.5 9V13M15.5 9V13` },
  calendrier: {
    fond: page,
    trait: `${page}M3 10H21M8 3V7M16 3V7M12 17.8C10.2 16.5 9.3 15.6 9.3 14.4C9.3 13.5 10 12.9 10.7 12.9C11.3 12.9 11.7 13.1 12 13.6C12.3 13.1 12.7 12.9 13.3 12.9C14 12.9 14.7 13.5 14.7 14.4C14.7 15.6 13.8 16.5 12 17.8Z`,
  },
  pomme: { fond: pomme, trait: `${pomme}M12 8C12 5.5 13 3.8 15 3` },
  courbe: { fond: 'M7 15L11 10.5L14 13L20 6.5V17H7Z', trait: 'M3.5 4V18A2 2 0 0 0 5.5 20H20.5M7 15L11 10.5L14 13L20 6.5M16 6H20.3V10.3' },
  reglages: { fond: cercle(14, 7, 3) + cercle(10, 17, 3), trait: `${cercle(14, 7, 3)}${cercle(10, 17, 3)}M4 7H11M17 7H20M4 17H7M13 17H20` },

  // Sport et santé
  coeur: { fond: COEUR, trait: COEUR },
  haltere: { fond: disques, trait: `${disques}M8 12H16M2 10.5V13.5M22 10.5V13.5` },
  goutte: { fond: GOUTTE, trait: `${GOUTTE}M8.6 15C8.6 16.8 9.8 18 11.3 18.3` },
  verre: { fond: 'M6.2 10H17.8L16.6 20.5H7.4Z', trait: 'M5.5 3.5H18.5L16.6 20.5H7.4ZM6.2 10C8.5 8.8 10 11.2 12 10C14 8.8 15.5 11.2 17.8 10' },
  gorgee: {
    fond: 'M3.5 12C6.5 8.5 9 8 12 9.7C15 8 17.5 8.5 20.5 12C17.5 17.5 6.5 17.5 3.5 12Z',
    trait: 'M3.5 12C6.5 8.5 9 8 12 9.7C15 8 17.5 8.5 20.5 12C17.5 17.5 6.5 17.5 3.5 12ZM3.5 12C8 12.8 16 12.8 20.5 12M12 2.5C13 3.8 13.5 4.4 13.5 5.1A1.5 1.5 0 0 1 10.5 5.1C10.5 4.4 11 3.8 12 2.5Z',
  },
  bouteille: {
    fond: 'M7.5 12.5H16.5V19.5A2 2 0 0 1 14.5 21.5H9.5A2 2 0 0 1 7.5 19.5Z',
    trait: 'M10 2.5H14V5.5C14 7.5 16.5 8 16.5 10.5V19.5A2 2 0 0 1 14.5 21.5H9.5A2 2 0 0 1 7.5 19.5V10.5C7.5 8 10 7.5 10 5.5ZM7.5 12.5H16.5',
  },
  gourde: {
    fond: 'M7 8.5H17V19A2.5 2.5 0 0 1 14.5 21.5H9.5A2.5 2.5 0 0 1 7 19Z',
    trait: 'M7 8.5H17V19A2.5 2.5 0 0 1 14.5 21.5H9.5A2.5 2.5 0 0 1 7 19ZM9 8.5V5.5H15V8.5M10.8 5.5V2.8H13.2V5.5M7 12H17M7 17.5H17',
  },
  lune: { fond: lune, trait: `${lune}M15.5 4H19L15.5 8H19` },
  pizza: { fond: part, trait: `${part}M5.2 10.3C9.3 7.7 14.7 7.7 18.8 10.3${cercle(10.3, 12.4, 1.1)}${cercle(13.2, 15.3, 1.1)}` },
  chrono: { fond: cercle(12, 13.5, 7.5), trait: `${cercle(12, 13.5, 7.5)}M12 13.5V9.5M10 2.8H14M12 2.8V6` },
  photo: { fond: boitier, trait: `${boitier}${cercle(12, 13, 3.4)}` },
  pilule: { fond: 'M12 7.5L16.5 12L11.3 17.2A3.2 3.2 0 0 1 6.8 12.7Z', trait: 'M12.7 6.8A3.2 3.2 0 0 1 17.2 11.3L11.3 17.2A3.2 3.2 0 0 1 6.8 12.7ZM9.8 9.8L14.3 14.3' },

  // Fête
  flamme: { fond: flamme, trait: `${flamme}M12 21C9.9 21 8.6 19.6 8.6 17.7C8.6 15.7 10.4 14.8 11.3 12.8C13.5 13.9 15.4 15.6 15.4 17.7C15.4 19.6 14.1 21 12 21Z` },
  trophee: {
    fond: coupe,
    trait: `${coupe}M7 5.5H3.8C3.8 8.6 5 10.3 7.2 10.8M17 5.5H20.2C20.2 8.6 19 10.3 16.8 10.8M12 15V17.5M7.5 20.5H16.5M9.5 20.5C9.5 18.8 10.5 17.5 12 17.5C13.5 17.5 14.5 18.8 14.5 20.5`,
  },
  eclair: { fond: eclair, trait: eclair },
  cupidon: { fond: coeurBas, trait: `${coeurBas}M3 5.5L8.2 9.6M15.6 15.5L20.8 19.6M20.8 19.6V16.6M20.8 19.6H17.8M5.4 7.4L2.6 7.6M5.4 7.4L5 4.6` },
  biceps: { fond: biceps, trait: `${biceps}M10.3 11C9.8 12.3 9.9 13.6 10.6 14.6` },
  bague: { fond: 'M9 3.5H15L17 6L12 10.5L7 6Z', trait: `${cercle(12, 15.2, 5.8)}M9 3.5H15L17 6L12 10.5L7 6ZM7 6H17` },
  alliances: {
    fond: cercle(8.5, 14.5, 5.5) + cercle(15.5, 14.5, 5.5),
    trait: `${cercle(8.5, 14.5, 5.5)}${cercle(15.5, 14.5, 5.5)}M12 7.4C10.2 6.1 9.3 5.2 9.3 4C9.3 3.1 10 2.5 10.7 2.5C11.3 2.5 11.7 2.7 12 3.2C12.3 2.7 12.7 2.5 13.3 2.5C14 2.5 14.7 3.1 14.7 4C14.7 5.2 13.8 6.1 12 7.4Z`,
  },
  etincelle: { fond: etoile, trait: `${etoile}M19 2.5V6.5M17 4.5H21` },
  passion: { fond: coeurBas, trait: `${coeurBas}M12 8C10 7.2 9.6 5.2 11 3.6C11.6 2.9 12 2.4 12 1.5C14 2.8 15.2 5.8 12 8Z` },
  volcan: {
    fond: 'M3 20.5L8.5 10H15.5L21 20.5Z',
    trait: 'M3 20.5L8.5 10C9.3 11.5 10 13.8 11 13.8C12 13.8 12 11.8 13 11.8C14 11.8 14.5 13 15.5 10L21 20.5ZM12 7V3M8.5 7L7 4.5M15.5 7L17 4.5',
  },
  couronne: { fond: couronne, trait: `${couronne}M4.5 21H19.5` },
  papillon: { fond: ailes, trait: `${ailes}M12 9V16M12 9L10.8 5M12 9L13.2 5` },
  coq: { fond: tete, trait: `${tete}M8.5 7.5C7.3 6 8.3 4 10 4.8C10.5 3 13 3 13.5 4.8C15.3 4 16.3 6 15.3 7.6M7 10.5L3.5 12.2L7 13.5M7.5 14C6 15 6.3 17.3 7.6 17.3M10.6 10.6V10.7` },
  hibou: { fond: hibou, trait: `${hibou}${cercle(9, 11, 2.3)}${cercle(15, 11, 2.3)}M9 11V11.1M15 11V11.1M11 14L12 15.6L13 14` },
  tortue: {
    fond: carapace,
    trait: `${carapace}M18 13.5C18.5 11.5 19.3 10.5 20.5 10.5C22 10.5 22.4 12 21.7 13.2C21 14.5 19.5 15.5 18 15.5M6.5 15.5V18.5M14.5 15.5V18.5M8.5 15.5L9.5 11H13L14 15.5M9.5 11L8.2 7.8M13 11L14 7.9`,
  },

  // Commandes
  annuler: { trait: 'M8 5L4 9L8 13M4 9H14A5.5 5.5 0 0 1 14 20H9' },
  cadenas: { fond: 'M6 10.5H18V20.5H6Z', trait: 'M6 10.5H18V20.5H6ZM8.5 10.5V7.5A3.5 3.5 0 0 1 15.5 7.5V10.5M12 14.5V16.5' },
  coche: { trait: 'M5 12.5L10 17.5L19.5 7' },
  plus: { trait: 'M12 5V19M5 12H19' },
  moins: { trait: 'M5 12H19' },
  croix: { trait: 'M6 6L18 18M18 6L6 18' },
  pause: { trait: 'M8.5 5.5V18.5M15.5 5.5V18.5' },
  lecture: { fond: 'M8 5.5L18.5 12L8 18.5Z', trait: 'M8 5.5L18.5 12L8 18.5Z' },
  loupe: { fond: cercle(10.5, 10.5, 6.5), trait: `${cercle(10.5, 10.5, 6.5)}M15.3 15.3L20.5 20.5` },
  points: { trait: 'M5.5 12V12.1M12 12V12.1M18.5 12V12.1' },
  gauche: { trait: 'M14.5 5L7.5 12L14.5 19' },
  droite: { trait: 'M9.5 5L16.5 12L9.5 19' },
  haut: { trait: 'M5 14.5L12 7.5L19 14.5' },
  partage: { fond: cercle(18, 5.5, 2.5) + cercle(6, 12, 2.5) + cercle(18, 18.5, 2.5), trait: `${cercle(18, 5.5, 2.5)}${cercle(6, 12, 2.5)}${cercle(18, 18.5, 2.5)}M8.2 10.8L15.8 6.7M8.2 13.2L15.8 17.3` },
  scan: { trait: 'M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4H18.5A1.5 1.5 0 0 1 20 5.5V8M20 16V18.5A1.5 1.5 0 0 1 18.5 20H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M8 8.5V15.5M11 8.5V15.5M13.5 8.5V15.5M16 8.5V15.5' },
} as const satisfies Record<string, Trace>;

export type NomIcone = keyof typeof traces;
