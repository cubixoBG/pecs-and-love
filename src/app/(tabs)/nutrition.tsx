import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Jauge } from '@/components/Jauge';
import { NavJour } from '@/components/NavJour';
import { AvecIcone, Bouton, Carte, Ligne, Titre } from '@/components/ui';
import { CarteComplements } from '@/corps/CarteComplements';
import { listerComplements } from '@/db/corps';
import { cheatsDeLaSemaine, lireReglagesNutrition, listerRepas, totalDuJour, totalEau } from '@/db/nutrition';
import type { Db } from '@/db/types';
import { Icone } from '@/dessins/Icone';
import { jourLocal } from '@/domaine/dates';
import { ecrireNombre } from '@/domaine/nombres';
import { clesMacros, ecrireMacros, macros, moments, uniteMacro } from '@/domaine/nutrition';
import { useDonnees } from '@/hooks/useDonnees';
import { CarteEau } from '@/nutrition/CarteEau';
import { couleurs } from '@/theme';

export default function Nutrition() {
  // null : aujourd'hui, même si l'app reste ouverte après minuit.
  const [choisi, setChoisi] = useState<string | null>(null);
  // Change quand on répond à un rappel, pour relire la base même si l'onglet est déjà ouvert.
  const { maj } = useLocalSearchParams<{ maj?: string }>();
  const lire = useCallback(
    async (db: Db) => {
      const jour = choisi ?? jourLocal(new Date());
      return {
        jour,
        eau: await totalEau(db, jour),
        repas: await listerRepas(db, jour),
        total: await totalDuJour(db, jour),
        cheats: await cheatsDeLaSemaine(db, jour),
        complements: await listerComplements(db, jour),
        reglages: await lireReglagesNutrition(db),
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [choisi, maj]
  );
  const { donnees, agir } = useDonnees(lire);
  if (!donnees) return <Ecran titre="Nutrition">{null}</Ecran>;
  const { jour, eau, repas, total, cheats, complements, reglages } = donnees;
  const { objectifs, quotaCheat } = reglages;

  return (
    <Ecran titre="Nutrition">
      <NavJour jour={jour} onJour={(j) => setChoisi(j === jourLocal(new Date()) ? null : j)} />
      <CarteEau jour={jour} ml={eau} objectif={objectifs.eau_ml} contenances={reglages.contenances} detail agir={agir} />
      <Carte>
        {clesMacros.map((m) => (
          <Jauge
            key={m}
            libelle={macros[m]}
            valeur={total[m].valeur}
            objectif={objectifs[m]}
            partiel={total[m].partiel}
            ecrire={(v) => `${ecrireNombre(Math.round(v))} ${uniteMacro(m)}`}
          />
        ))}
        {objectifs.kcal === null && objectifs.proteines === null && <Texte>Calcule tes objectifs pour voir ton avancement.</Texte>}
        <Bouton titre="Mes objectifs" variante="secondaire" onPress={() => router.push('/objectifs')} />
      </Carte>
      <Ligne>
        <Bouton titre="Ajouter un repas" icone="plus" onPress={() => router.push(`/repas?jour=${jour}`)} />
        <Bouton titre="Scanner" icone="scan" variante="secondaire" onPress={() => router.push(`/scan?jour=${jour}`)} />
      </Ligne>
      {repas.map((r) => (
        <Carte key={r.id}>
          {r.cheat ? (
            <AvecIcone nom="pizza" couleur={couleurs.chaud}>
              <Titre>{r.nom}</Titre>
            </AvecIcone>
          ) : (
            <Titre>{r.nom}</Titre>
          )}
          <Texte>
            {[moments[r.moment], r.quantite_g !== null ? `${ecrireNombre(r.quantite_g)} g` : '', ecrireMacros(r)].filter(Boolean).join(', ')}
            {r.partiel === 1 && ' (au moins)'}
          </Texte>
          <Bouton titre="Modifier" libelle={`Modifier ${r.nom}`} variante="secondaire" onPress={() => router.push(`/repas?id=${r.id}`)} />
        </Carte>
      ))}
      <CarteComplements jour={jour} complements={complements} detail agir={agir} />
      <Carte>
        <Titre>
          Cheat meals : {cheats} sur {quotaCheat} cette semaine
        </Titre>
        {/* Une part par cheat meal prévu, colorée quand elle est mangée. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {Array.from({ length: Math.max(cheats, quotaCheat) }, (_, i) => (
            <Icone key={i} nom="pizza" taille={44} couleur={i < cheats ? couleurs.chaud : '#4A5E62'} />
          ))}
        </View>
        <Texte>{cheats > quotaCheat ? 'Petit extra, la semaine prochaine repart à zéro.' : 'L’amour, c’est aussi une pizza.'}</Texte>
      </Carte>
    </Ecran>
  );
}
