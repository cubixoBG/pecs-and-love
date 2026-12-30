import type { Exercice, Muscle, TypeExercice } from './exercices';

type Ligne = [id: string, nom: string, type: TypeExercice, materiel: string, principaux: Muscle[], secondaires: Muscle[], consigne: string];

// Un identifiant publié n'est jamais supprimé ni réutilisé (ADR 0007).
const lignes: Ligne[] = [
  // Pectoraux
  ['developpe-couche', 'Développé couché', 'charge', 'Barre', ['pectoraux'], ['triceps', 'epaules'], 'Omoplates serrées, pieds au sol. Descends la barre au milieu des pecs, puis pousse.'],
  ['developpe-couche-halteres', 'Développé couché haltères', 'charge', 'Haltères', ['pectoraux'], ['triceps', 'epaules'], 'Descends les haltères de chaque côté de la poitrine, coudes légèrement rentrés.'],
  ['developpe-incline', 'Développé incliné', 'charge', 'Barre', ['pectoraux'], ['epaules', 'triceps'], 'Banc à environ 30°. Descends la barre vers le haut des pecs.'],
  ['developpe-incline-halteres', 'Développé incliné haltères', 'charge', 'Haltères', ['pectoraux'], ['epaules', 'triceps'], 'Banc à environ 30°. Contrôle la descente, pousse sans claquer les haltères.'],
  ['presse-pectoraux', 'Presse pectoraux', 'charge', 'Machine', ['pectoraux'], ['triceps', 'epaules'], 'Règle le siège pour avoir les poignées à hauteur de poitrine.'],
  ['ecarte-poulie', 'Écarté à la poulie', 'charge', 'Poulie', ['pectoraux'], ['epaules'], 'Coudes légèrement fléchis et fixes. Ramène les mains devant toi.'],
  ['ecarte-machine', 'Pec deck', 'charge', 'Machine', ['pectoraux'], ['epaules'], 'Dos collé au dossier. Serre les pecs une seconde en fin de geste.'],
  ['pompes', 'Pompes', 'poids_du_corps', 'Aucun', ['pectoraux'], ['triceps', 'epaules', 'abdos'], 'Corps aligné de la tête aux talons. Descends la poitrine près du sol.'],
  ['dips', 'Dips', 'poids_du_corps', 'Barres parallèles', ['pectoraux', 'triceps'], ['epaules'], 'Buste un peu penché en avant. Descends sans forcer sur les épaules.'],
  // Dos
  ['tractions', 'Tractions', 'poids_du_corps', 'Barre fixe', ['dorsaux'], ['biceps', 'avant_bras', 'trapezes'], 'Pars bras tendus, tire les coudes vers le bas, menton au-dessus de la barre.'],
  ['tractions-supination', 'Tractions supination', 'poids_du_corps', 'Barre fixe', ['dorsaux', 'biceps'], ['avant_bras'], 'Paumes vers toi, mains à largeur d’épaules. Monte sans balancer.'],
  ['tirage-vertical', 'Tirage vertical', 'charge', 'Poulie', ['dorsaux'], ['biceps', 'trapezes'], 'Tire la barre vers le haut de la poitrine, buste presque droit.'],
  ['tirage-horizontal', 'Tirage horizontal', 'charge', 'Poulie', ['dorsaux', 'trapezes'], ['biceps', 'epaules_arriere'], 'Dos droit. Ramène la poignée au nombril en serrant les omoplates.'],
  ['rowing-barre', 'Rowing barre', 'charge', 'Barre', ['dorsaux', 'trapezes'], ['biceps', 'lombaires', 'epaules_arriere'], 'Buste penché, dos plat. Tire la barre vers le bas du ventre.'],
  ['rowing-haltere', 'Rowing haltère', 'charge', 'Haltères', ['dorsaux'], ['biceps', 'trapezes'], 'Un genou sur le banc. Tire le coude vers la hanche, sans tourner le buste.'],
  ['souleve-de-terre', 'Soulevé de terre', 'charge', 'Barre', ['fessiers', 'ischios', 'lombaires'], ['dorsaux', 'trapezes', 'quadriceps', 'avant_bras'], 'Barre contre les tibias, dos plat. Pousse dans le sol et garde la barre près de toi.'],
  ['extension-lombaires', 'Extension lombaires', 'poids_du_corps', 'Banc à lombaires', ['lombaires'], ['fessiers', 'ischios'], 'Remonte jusqu’à aligner le corps, sans cambrer en haut.'],
  ['pullover-poulie', 'Pull-over à la poulie', 'charge', 'Poulie', ['dorsaux'], ['triceps'], 'Bras presque tendus. Ramène la barre vers les cuisses.'],
  // Épaules
  ['developpe-militaire', 'Développé militaire', 'charge', 'Barre', ['epaules'], ['triceps', 'trapezes', 'abdos'], 'Abdos et fessiers serrés. Pousse la barre au-dessus de la tête sans cambrer.'],
  ['developpe-epaules-halteres', 'Développé épaules haltères', 'charge', 'Haltères', ['epaules'], ['triceps'], 'Assis, dos calé. Pousse les haltères au-dessus des épaules.'],
  ['elevations-laterales', 'Élévations latérales', 'charge', 'Haltères', ['epaules'], ['trapezes'], 'Monte les bras sur les côtés jusqu’à hauteur d’épaules, sans élan.'],
  ['oiseau', 'Oiseau', 'charge', 'Haltères', ['epaules_arriere'], ['trapezes'], 'Buste penché, dos plat. Ouvre les bras sur les côtés.'],
  ['face-pull', 'Face pull', 'charge', 'Poulie', ['epaules_arriere', 'trapezes'], ['biceps'], 'Tire la corde vers le visage, coudes hauts.'],
  ['shrugs', 'Haussements d’épaules', 'charge', 'Haltères', ['trapezes'], ['avant_bras'], 'Monte les épaules vers les oreilles, sans les faire rouler.'],
  // Bras
  ['curl-barre', 'Curl barre', 'charge', 'Barre', ['biceps'], ['avant_bras'], 'Coudes fixes contre le corps. Contrôle la descente.'],
  ['curl-halteres', 'Curl haltères', 'charge', 'Haltères', ['biceps'], ['avant_bras'], 'Tourne les paumes vers le haut en montant, sans balancer.'],
  ['curl-marteau', 'Curl marteau', 'charge', 'Haltères', ['biceps', 'avant_bras'], [], 'Paumes face à face pendant tout le geste.'],
  ['curl-pupitre', 'Curl pupitre', 'charge', 'Barre', ['biceps'], ['avant_bras'], 'Bras posés sur le pupitre. Ne verrouille pas brusquement en bas.'],
  ['extension-triceps-poulie', 'Extension triceps poulie', 'charge', 'Poulie', ['triceps'], [], 'Coudes collés au corps. Tends les bras complètement.'],
  ['barre-front', 'Barre au front', 'charge', 'Barre', ['triceps'], [], 'Descends la barre vers le front, coudes fixes et serrés.'],
  ['extension-triceps-nuque', 'Extension triceps nuque', 'charge', 'Haltères', ['triceps'], [], 'Haltère derrière la tête, coudes vers le haut. Tends les bras.'],
  ['developpe-serre', 'Développé couché serré', 'charge', 'Barre', ['triceps'], ['pectoraux', 'epaules'], 'Mains à largeur d’épaules, coudes près du corps.'],
  // Jambes
  ['squat', 'Squat', 'charge', 'Barre', ['quadriceps', 'fessiers'], ['ischios', 'lombaires', 'adducteurs', 'abdos'], 'Dos gainé, genoux dans l’axe des pieds. Descends aussi bas que tu contrôles.'],
  ['squat-avant', 'Squat avant', 'charge', 'Barre', ['quadriceps'], ['fessiers', 'abdos'], 'Coudes hauts, buste droit pendant tout le mouvement.'],
  ['goblet-squat', 'Goblet squat', 'charge', 'Haltères', ['quadriceps', 'fessiers'], ['adducteurs', 'abdos'], 'Tiens l’haltère contre la poitrine et garde le buste droit.'],
  ['squat-poids-du-corps', 'Squat au poids du corps', 'poids_du_corps', 'Aucun', ['quadriceps', 'fessiers'], ['adducteurs'], 'Talons au sol, genoux dans l’axe des pieds.'],
  ['presse-cuisses', 'Presse à cuisses', 'charge', 'Machine', ['quadriceps', 'fessiers'], ['ischios', 'adducteurs'], 'Bas du dos collé au siège. Ne verrouille pas les genoux.'],
  ['fentes', 'Fentes', 'charge', 'Haltères', ['quadriceps', 'fessiers'], ['ischios', 'adducteurs'], 'Grand pas, genou arrière près du sol, buste droit.'],
  ['squat-bulgare', 'Squat bulgare', 'charge', 'Haltères', ['quadriceps', 'fessiers'], ['ischios', 'adducteurs'], 'Pied arrière sur un banc. Descends à la verticale.'],
  ['leg-extension', 'Leg extension', 'charge', 'Machine', ['quadriceps'], [], 'Tends les jambes, marque un temps, redescends lentement.'],
  ['leg-curl', 'Leg curl', 'charge', 'Machine', ['ischios'], ['mollets'], 'Ramène les talons vers les fesses sans décoller le bassin.'],
  ['souleve-roumain', 'Soulevé de terre roumain', 'charge', 'Barre', ['ischios', 'fessiers'], ['lombaires'], 'Genoux peu fléchis. Recule les hanches, dos plat, barre contre les jambes.'],
  ['hip-thrust', 'Hip thrust', 'charge', 'Barre', ['fessiers'], ['ischios'], 'Dos sur le banc. Monte le bassin et serre les fessiers en haut.'],
  ['adducteurs-machine', 'Machine adducteurs', 'charge', 'Machine', ['adducteurs'], [], 'Serre les jambes sans à-coup et contrôle le retour.'],
  ['mollets-debout', 'Mollets debout', 'charge', 'Machine', ['mollets'], [], 'Descends les talons bas, monte le plus haut possible.'],
  ['mollets-assis', 'Mollets assis', 'charge', 'Machine', ['mollets'], [], 'Genoux fléchis. Marque un temps en haut.'],
  // Abdos
  ['crunch', 'Crunch', 'poids_du_corps', 'Aucun', ['abdos'], [], 'Enroule le haut du dos sans tirer sur la nuque.'],
  ['releve-de-jambes', 'Relevé de jambes', 'poids_du_corps', 'Barre fixe', ['abdos'], ['obliques', 'avant_bras'], 'Monte les jambes en enroulant le bassin, sans balancer.'],
  ['planche', 'Planche', 'duree', 'Aucun', ['abdos'], ['obliques', 'lombaires', 'epaules'], 'Sur les avant-bras, corps droit, fessiers serrés. Respire.'],
  ['planche-laterale', 'Planche latérale', 'duree', 'Aucun', ['obliques'], ['abdos', 'epaules'], 'Bassin haut, corps aligné. Même durée de chaque côté.'],
  ['rotation-russe', 'Rotation russe', 'poids_du_corps', 'Aucun', ['obliques'], ['abdos'], 'Buste incliné, dos droit. Tourne les épaules, pas seulement les bras.'],
  ['roue-abdos', 'Roue abdominale', 'poids_du_corps', 'Roue', ['abdos'], ['dorsaux', 'epaules'], 'Avance sans creuser le bas du dos, puis reviens.'],
  // Cardio
  ['course', 'Course à pied', 'cardio', 'Aucun', ['quadriceps', 'mollets'], ['ischios', 'fessiers'], 'Commence doucement et garde une foulée légère.'],
  ['tapis', 'Tapis de course', 'cardio', 'Machine', ['quadriceps', 'mollets'], ['ischios', 'fessiers'], 'Ne te tiens pas aux barres pendant l’effort.'],
  ['velo', 'Vélo', 'cardio', 'Vélo', ['quadriceps'], ['fessiers', 'ischios', 'mollets'], 'Règle la selle pour garder la jambe presque tendue en bas.'],
  ['rameur', 'Rameur', 'cardio', 'Machine', ['dorsaux', 'quadriceps'], ['ischios', 'biceps', 'lombaires'], 'Pousse avec les jambes, puis tire avec les bras.'],
  ['elliptique', 'Vélo elliptique', 'cardio', 'Machine', ['quadriceps', 'fessiers'], ['ischios', 'epaules'], 'Buste droit, pousse et tire avec les bras.'],
  ['marche', 'Marche', 'cardio', 'Aucun', ['quadriceps', 'mollets'], ['fessiers'], 'Pas dynamique et épaules relâchées.'],
  // HIIT
  ['circuit-hiit', 'Circuit HIIT', 'intervalles', 'Aucun', ['quadriceps', 'abdos'], ['epaules', 'fessiers', 'pectoraux'], 'Lance le minuteur Tabata, EMOM ou AMRAP. Note tes exercices dans la série.'],
  ['corde-a-sauter', 'Corde à sauter', 'intervalles', 'Corde', ['mollets'], ['quadriceps', 'avant_bras', 'epaules'], 'Petits sauts, la corde tourne avec les poignets.'],
  ['burpees', 'Burpees', 'poids_du_corps', 'Aucun', ['quadriceps', 'pectoraux'], ['epaules', 'triceps', 'abdos'], 'Enchaîne squat, planche, pompe et saut à ton rythme.'],
  ['mountain-climbers', 'Mountain climbers', 'duree', 'Aucun', ['abdos'], ['epaules', 'quadriceps'], 'En position de pompe, ramène les genoux l’un après l’autre.'],
  ['kettlebell-swing', 'Swing kettlebell', 'charge', 'Kettlebell', ['fessiers', 'ischios'], ['lombaires', 'epaules', 'abdos'], 'L’élan vient des hanches, pas des bras. Dos plat.'],
];

export const catalogue: Exercice[] = lignes.map(
  ([id, nom, type, materiel, principaux, secondaires, consigne]) => ({ id, nom, type, materiel, principaux, secondaires, consigne })
);
