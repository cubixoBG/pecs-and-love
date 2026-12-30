import { router, useLocalSearchParams } from 'expo-router';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Carte, Choix, Titre } from '@/components/ui';
import { Corps } from '@/corps/Corps';
import { Sommeil } from '@/corps/Sommeil';
import { exercicesPratiques } from '@/db/progression';
import { historique } from '@/db/realise';
import type { Db } from '@/db/types';
import { compter, ecrireDuree, ecrireNombre } from '@/domaine/nombres';
import { useDonnees } from '@/hooks/useDonnees';
import { Trophees } from '@/motivation/Trophees';

const lire = async (db: Db) => ({ seances: await historique(db), exercices: await exercicesPratiques(db) });
const ecrireDate = (jour: string) => jour.split('-').reverse().join('/');

type Vue = 'seances' | 'exercices' | 'corps' | 'sommeil' | 'trophees';

export default function Suivi() {
  const { donnees } = useDonnees(lire);
  // Dans l'adresse, pour que l'accueil puisse ouvrir directement une vue.
  const { vue = 'seances' } = useLocalSearchParams<{ vue?: Vue }>();
  if (!donnees) return <Ecran titre="Suivi">{null}</Ecran>;
  const { seances, exercices } = donnees;

  return (
    <Ecran titre="Suivi">
      <Choix
        options={[
          { valeur: 'seances', libelle: 'Séances' },
          { valeur: 'exercices', libelle: 'Exercices' },
          { valeur: 'corps', libelle: 'Corps' },
          { valeur: 'sommeil', libelle: 'Sommeil' },
          { valeur: 'trophees', libelle: 'Trophées' },
        ]}
        choisis={[vue]}
        onChoix={(v: Vue) => router.setParams({ vue: v })}
      />
      {vue === 'corps' && <Corps />}
      {vue === 'sommeil' && <Sommeil />}
      {vue === 'trophees' && <Trophees />}
      {(vue === 'seances' || vue === 'exercices') && seances.length === 0 && <Texte>Tes séances terminées et tes progrès s’afficheront ici.</Texte>}
      {vue === 'seances' &&
        seances.map((s) => (
          <Carte key={s.id}>
            <Titre>{s.nom}</Titre>
            <Texte>
              {ecrireDate(s.jour)}, {ecrireDuree(s.fin! - s.debut)}
            </Texte>
            <Texte>
              {compter(s.nb_series, 'série')}
              {s.poids_moyen ? `, ${ecrireNombre(Math.round(s.poids_moyen * 10) / 10)} kg en moyenne par rep` : ''}
            </Texte>
            <Bouton titre="Détails" libelle={`Détails de ${s.nom}`} variante="secondaire" onPress={() => router.push(`/historique/${s.id}`)} />
          </Carte>
        ))}
      {vue === 'exercices' &&
        exercices.map((e) => (
          <Carte key={e.exercice_id}>
            <Titre>{e.nom}</Titre>
            <Texte>
              {compter(e.nb_seances, 'séance')}, dernière le {ecrireDate(e.dernier_jour)}
            </Texte>
            <Bouton
              titre="Progression"
              libelle={`Progression de ${e.nom}`}
              variante="secondaire"
              onPress={() => router.push(`/exercice/${e.exercice_id}`)}
            />
          </Carte>
        ))}
    </Ecran>
  );
}
