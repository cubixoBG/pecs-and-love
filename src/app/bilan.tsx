import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Carte, Ligne, Titre } from '@/components/ui';
import { lireBilan, lireObjectifSeances, type Bilan } from '@/db/motivation';
import type { Db } from '@/db/types';
import { Battement } from '@/dessins/Battement';
import { Liquide } from '@/dessins/Liquide';
import { ecrireHeures } from '@/domaine/corps';
import { ajouterJours, ecrireJour, jourLocal, lundiDe } from '@/domaine/dates';
import { compter, ecrireNombre } from '@/domaine/nombres';
import { useDonnees } from '@/hooks/useDonnees';
import { couleurs, polices } from '@/theme';

const lignes: { cle: keyof Bilan; libelle: string; ecrire: (v: number) => string }[] = [
  { cle: 'seances', libelle: 'Séances', ecrire: String },
  { cle: 'duree_ms', libelle: 'Temps d’entraînement', ecrire: (v) => ecrireHeures(Math.round(v / 60_000)) },
  { cle: 'records', libelle: 'Records battus', ecrire: String },
  { cle: 'sommeil_min', libelle: 'Sommeil moyen', ecrire: ecrireHeures },
  { cle: 'proteines', libelle: 'Protéines par jour noté', ecrire: (v) => `${Math.round(v)} g` },
  { cle: 'eau_ml', libelle: 'Eau par jour noté', ecrire: (v) => `${ecrireNombre(v / 1000)} L` },
  { cle: 'poids', libelle: 'Poids moyen', ecrire: (v) => `${ecrireNombre(Math.round(v * 10) / 10)} kg` },
  { cle: 'cheats', libelle: 'Cheat meals', ecrire: String },
];

export default function EcranBilan() {
  const [semaine, setSemaine] = useState(0);
  const lire = useCallback(
    async (db: Db) => {
      const lundi = ajouterJours(lundiDe(jourLocal(new Date())), semaine * 7);
      return {
        lundi,
        objectif: await lireObjectifSeances(db),
        bilan: await lireBilan(db, lundi),
        avant: await lireBilan(db, ajouterJours(lundi, -7)),
      };
    },
    [semaine]
  );
  const { donnees } = useDonnees(lire);
  if (!donnees) return <Ecran>{null}</Ecran>;
  const { lundi, objectif, bilan, avant } = donnees;
  const reste = objectif - bilan.seances;

  return (
    <Ecran>
      <Ligne>
        <Bouton icone="gauche" libelle="Semaine précédente" variante="secondaire" onPress={() => setSemaine(semaine - 1)} />
        <Bouton titre={semaine === 0 ? 'Cette semaine' : `Du ${ecrireJour(lundi)}`} variante="secondaire" onPress={() => setSemaine(0)} />
        <Bouton icone="droite" libelle="Semaine suivante" variante="secondaire" desactive={semaine === 0} onPress={() => setSemaine(semaine + 1)} />
      </Ligne>
      <Carte>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Battement fois={reste <= 0 ? 3 : 1} cle={lundi}>
            <Liquide forme="coeur" part={bilan.seances / objectif} taille={150} couleur={reste <= 0 ? couleurs.chaud : couleurs.accent} />
          </Battement>
          <Titre>
            {reste <= 0
              ? 'Semaine réussie, quel amour'
              : semaine === 0
                ? `Encore ${compter(reste, 'séance')} pour la réussir`
                : `${compter(bilan.seances, 'séance')} sur ${objectif}`}
          </Titre>
        </View>
        {lignes.map(({ cle, libelle, ecrire }) => {
          const v = bilan[cle];
          const a = avant[cle];
          return (
            <View key={cle} accessible style={{ gap: 2 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <Text style={{ flexShrink: 1, color: couleurs.texte, fontSize: 16, fontFamily: polices.texte }}>{libelle}</Text>
                <Text style={{ color: couleurs.texte, fontSize: 16, fontFamily: polices.gras }}>{v === null ? 'pas noté' : ecrire(v)}</Text>
              </View>
              {a !== null && <Text style={{ color: couleurs.texteSecondaire, fontSize: 14, fontFamily: polices.texte }}>Semaine d’avant : {ecrire(a)}</Text>}
            </View>
          );
        })}
      </Carte>
      {bilan.seances === 0 && semaine < 0 && <Texte>Semaine tranquille. Ça arrive, on reprend.</Texte>}
    </Ecran>
  );
}
