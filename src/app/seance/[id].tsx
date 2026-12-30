import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Jauge } from '@/components/Jauge';
import { LigneSerie } from '@/components/LigneSerie';
import { Bouton, Carte, Ligne, Titre } from '@/components/ui';
import {
  annulerSerie,
  enregistrerSerie,
  lireExercicesRealises,
  lireSeanceRealisee,
  supprimerSeanceRealisee,
  terminerSeance,
} from '@/db/realise';
import { ecrireReglage, lireReglage } from '@/db/reglages';
import type { Db } from '@/db/types';
import { compter, ecrireDuree, ecrireNombre } from '@/domaine/nombres';
import { ecrireMesure, recordsBattus, suggererCharge } from '@/domaine/progression';
import { reposApres } from '@/domaine/seance';
import { alerteErreur, useDonnees } from '@/hooks/useDonnees';
import { useMaintenant } from '@/hooks/useMaintenant';
import { actualiserEnSilence } from '@/potes/synchro';
import { preparerAlertes } from '@/repos/alertes';
import { BarreRepos } from '@/repos/BarreRepos';
import { CLE_ALERTE, useRepos } from '@/repos/ReposProvider';

/** Explique l'autorisation une seule fois, à la première séance. */
async function proposerAlertes(db: Db) {
  if ((await lireReglage(db, CLE_ALERTE)) !== null) return;
  Alert.alert('Être prévenu à la fin du repos ?', 'Le téléphone sonnera même écran éteint. Tu peux changer d’avis dans les paramètres.', [
    { text: 'Non merci', onPress: () => ecrireReglage(db, CLE_ALERTE, '0').catch(alerteErreur) },
    {
      text: 'Oui',
      onPress: () =>
        preparerAlertes()
          .then((ok) => ecrireReglage(db, CLE_ALERTE, ok ? '1' : '0'))
          .catch(alerteErreur),
    },
  ]);
}

export default function EcranSeance() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const lire = useCallback(
    async (db: Db) => ({ seance: await lireSeanceRealisee(db, id), exercices: await lireExercicesRealises(db, id) }),
    [id]
  );
  const { db, donnees, agir } = useDonnees(lire);
  const { demarrer, arreter } = useRepos();
  const [chargesAcceptees, setChargesAcceptees] = useState<Record<number, number>>({});
  const [enPlus, setEnPlus] = useState<Record<number, number>>({});

  useEffect(() => {
    proposerAlertes(db).catch(alerteErreur);
  }, [db]);

  if (!donnees?.seance) return <Ecran>{null}</Ecran>;
  const { seance, exercices } = donnees;
  const nbFaites = exercices.reduce((n, e) => n + e.faites.length, 0);

  const quitter = (action: (db: Db) => Promise<unknown>, partir: () => void) =>
    agir(async (base) => {
      await action(base);
      arreter();
      partir();
    });
  const terminer = () =>
    nbFaites === 0
      ? Alert.alert('Aucune série validée', 'Abandonner cette séance ?', [
          { text: 'Continuer', style: 'cancel' },
          { text: 'Abandonner', style: 'destructive', onPress: () => quitter((d) => supprimerSeanceRealisee(d, id), router.back) },
        ])
      : Alert.alert('Terminer la séance ?', `${compter(nbFaites, 'série validée', 'séries validées')}.`, [
          { text: 'Continuer', style: 'cancel' },
          {
            text: 'Terminer',
            onPress: () =>
              quitter(
                (d) => terminerSeance(d, id),
                () => {
                  actualiserEnSilence(db);
                  router.replace(`/recap/${id}`);
                }
              ),
          },
        ]);

  return (
    <Ecran pied={<BarreRepos />}>
      <Stack.Screen options={{ title: seance.nom }} />
      <DureeSeance debut={seance.debut} />
      <Jauge libelle="Séries" valeur={nbFaites} objectif={exercices.reduce((n, e) => n + Math.max(e.series, e.faites.length), 0)} ecrire={String} />
      {exercices.map((e, i) => {
        const derniere = e.faites.at(-1)?.position ?? -1;
        const battus = recordsBattus(e.type, e.avant, e.faites);
        const suggestion = e.faites.length === 0 ? suggererCharge(e, e.precedentes) : null;
        const acceptee = chargesAcceptees[e.id] ?? null;
        const lignes = Math.max(e.series, derniere + 1) + (enPlus[e.id] ?? 0);
        return (
          <Carte key={e.id}>
            <Titre>{e.nom}</Titre>
            {e.enchaine_suivant === 1 && i < exercices.length - 1 && <Texte>Superset avec {exercices[i + 1].nom}</Texte>}
            {suggestion !== null && acceptee === null && (
              <Carte>
                <Texte>Toutes tes reps étaient là la dernière fois. Tu tentes {ecrireNombre(suggestion)} kg ?</Texte>
                <Bouton
                  titre={`Passer à ${ecrireNombre(suggestion)} kg`}
                  variante="secondaire"
                  onPress={() => setChargesAcceptees((x) => ({ ...x, [e.id]: suggestion }))}
                />
              </Carte>
            )}
            {Array.from({ length: lignes }, (_, position) => (
              <LigneSerie
                key={position}
                exercice={e}
                position={position}
                poidsPropose={acceptee}
                records={(battus.get(e.faites.find((s) => s.position === position)?.id ?? -1) ?? []).map(
                  (r) => `${r.mesure.libelle} : ${ecrireMesure(r.mesure, r.valeur)}`
                )}
                valider={(v) => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                  agir(async (d) => {
                    await enregistrerSerie(d, e.id, position, v);
                    const repos = reposApres(exercices, i);
                    if (repos !== null) demarrer(repos);
                  });
                }}
                annuler={(serieId) => agir((d) => annulerSerie(d, serieId))}
              />
            ))}
            <Ligne>
              <Bouton
                titre="Série"
                libelle="Ajouter une série"
                icone="plus"
                variante="secondaire"
                onPress={() => setEnPlus((x) => ({ ...x, [e.id]: (x[e.id] ?? 0) + 1 }))}
              />
              <Bouton titre="Fiche" variante="secondaire" onPress={() => router.push(`/exercice/${e.exercice_id}`)} />
            </Ligne>
          </Carte>
        );
      })}
      <Bouton titre="Chronos" icone="chrono" variante="secondaire" onPress={() => router.push('/chrono')} />
      <Bouton titre="Terminer la séance" onPress={terminer} />
    </Ecran>
  );
}

function DureeSeance({ debut }: { debut: number }) {
  return <Texte>Durée : {ecrireDuree(useMaintenant(true) - debut)}</Texte>;
}
