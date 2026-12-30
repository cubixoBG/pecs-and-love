import { router } from 'expo-router';
import { View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { AnneauStat } from '@/components/AnneauStat';
import { SeanceDuJour } from '@/components/SeanceDuJour';
import { AvecIcone, Bouton, Carte, Ligne, Titre } from '@/components/ui';
import { CarteComplements } from '@/corps/CarteComplements';
import { lireNuit, listerComplements } from '@/db/corps';
import { lireSerie } from '@/db/motivation';
import { lireReglagesNutrition, totalDuJour, totalEau } from '@/db/nutrition';
import { appliquerDecalage, changerStatut, listerPrevues, listerPlanifiees, preparerDecalage, prevueAAvancer, synchroniserPlanning } from '@/db/planning';
import { listerExercices, listerExercicesModele, listerSeances, programmeActif } from '@/db/programme';
import { demarrerSeance, seanceEnCours } from '@/db/realise';
import { ecrireReglage, lireReglage } from '@/db/reglages';
import type { Db } from '@/db/types';
import { dureeNuit, ecrireHeures, SOMMEIL_VISE_MIN } from '@/domaine/corps';
import { ecrireJour, jourLocal } from '@/domaine/dates';
import type { Muscle } from '@/domaine/exercices';
import { compter } from '@/domaine/nombres';
import { nouveautes } from '@/domaine/nouveautes';
import { alerteErreur, useDonnees } from '@/hooks/useDonnees';
import { CoeurSemaine } from '@/motivation/CoeurSemaine';
import { CarteEau } from '@/nutrition/CarteEau';
import { CartePotes } from '@/potes/CartePotes';
import { potesActifs } from '@/potes/config';
import { autoriserRappels, rappelsAutorises, synchroniserRappels } from '@/rappels/rappels';
import { BoutonChrono } from '@/repos/BoutonChrono';
import { couleurs } from '@/theme';


/** Muscles d'une séance : principal pour un exercice l'emporte sur secondaire pour un autre. */
async function musclesDe(db: Db, modeleId: number) {
  const exercices = new Map((await listerExercices(db)).map((e) => [e.id, e]));
  const siens = (await listerExercicesModele(db, modeleId)).flatMap((l) => exercices.get(l.exercice_id) ?? []);
  return { principaux: siens.flatMap((e): Muscle[] => e.principaux), secondaires: siens.flatMap((e): Muscle[] => e.secondaires) };
}

const CLE_NOUVEAUTES = 'nouveautes_vues';
const CLE_PROPOSES = 'rappels_proposes';

async function lire(db: Db) {
  await synchroniserPlanning(db);
  synchroniserRappels(db).catch(alerteErreur);
  const programme = await programmeActif(db);
  const jour = jourLocal(new Date());
  const enCours = await seanceEnCours(db);
  const duJour = await listerPlanifiees(db, jour, jour);
  const muscles = new Map<number, Awaited<ReturnType<typeof musclesDe>>>();
  for (const p of duJour) muscles.set(p.seance_modele_id, await musclesDe(db, p.seance_modele_id));
  // Absente si la séance a été retirée du programme entre-temps.
  const modeleEnCours = enCours?.seance_modele_id;
  if (modeleEnCours) muscles.set(modeleEnCours, await musclesDe(db, modeleEnCours));
  return {
    jour,
    // Une app toute neuve n'a rien de « nouveau » à annoncer.
    annoncer: programme !== null && (await lireReglage(db, CLE_NOUVEAUTES)) !== nouveautes.id,
    serie: await lireSerie(db),
    eau: await totalEau(db, jour),
    total: await totalDuJour(db, jour),
    nutrition: await lireReglagesNutrition(db),
    nuit: await lireNuit(db, jour),
    complements: await listerComplements(db, jour),
    programme,
    enCours,
    seances: programme ? await listerSeances(db, programme.id, programme.mode) : [],
    duJour,
    muscles,
    oubliees: enCours ? [] : (await listerPrevues(db)).filter((p) => p.jour < jour),
    proposerRappels: (await lireReglage(db, CLE_PROPOSES)) === null && !(await rappelsAutorises()),
  };
}

export default function Aujourdhui() {
  const { donnees, agir } = useDonnees(lire);
  if (!donnees) return <Ecran titre="Aujourd'hui" action={<BoutonChrono />}>{null}</Ecran>;
  const { programme, enCours, seances, duJour, oubliees, proposerRappels } = donnees;
  const { jour, muscles, annoncer, serie, eau, total, nutrition, nuit, complements } = donnees;

  const lancer = (modeleId: number, planifieeId?: number) =>
    agir(async (db) => {
      const planifiee = planifieeId ?? (await prevueAAvancer(db, modeleId, programme!.mode));
      router.push(`/seance/${await demarrerSeance(db, modeleId, planifiee)}`);
    });
  const repondreRappels = (oui: boolean) =>
    agir(async (db) => {
      if (oui) await autoriserRappels();
      await ecrireReglage(db, CLE_PROPOSES, '1');
    });
  const prevues = duJour.filter((p) => p.statut === 'prevue');
  const faites = duJour.filter((p) => p.statut === 'faite');
  const autres = seances.filter((s) => !prevues.some((p) => p.seance_modele_id === s.id));

  return (
    <Ecran titre="Aujourd'hui" action={<BoutonChrono />}>
      {annoncer && !enCours && (
        <Carte>
          <AvecIcone nom="etincelle" couleur={couleurs.chaud}>
            <Titre>Nouveautés</Titre>
          </AvecIcone>
          <Texte>{nouveautes.lignes.map((l) => `• ${l}`).join('\n')}</Texte>
          <Bouton titre="Compris" onPress={() => agir((db) => ecrireReglage(db, CLE_NOUVEAUTES, nouveautes.id))} />
        </Carte>
      )}
      {enCours && (
        <SeanceDuJour
          surtitre="Séance en cours"
          nom={enCours.nom}
          detail="Tes séries sont enregistrées"
          {...(muscles.get(enCours.seance_modele_id ?? -1) ?? { principaux: [], secondaires: [] })}
          bouton="Reprendre"
          lancer={() => router.push(`/seance/${enCours.id}`)}
        />
      )}
      {!programme && (
        <Carte>
          <Titre>Bienvenue sur Pecs & Love</Titre>
          <Texte>Commence par créer ton programme.</Texte>
          <Bouton titre="Créer mon programme" onPress={() => router.push('/programme')} />
          <Bouton titre="Recevoir celui d’un pote" variante="secondaire" onPress={() => router.push('/recevoir')} />
        </Carte>
      )}
      {oubliees.length > 0 && (
        <Carte>
          <Titre>Tu m’as posé un lapin ?</Titre>
          {oubliees.map((p) => (
            <Carte key={p.id}>
              <Texte>
                {p.nom}, prévue {ecrireJour(p.jour)}
              </Texte>
              <Ligne>
                <Bouton
                  titre="Aujourd’hui"
                  onPress={() =>
                    agir(async (db) => appliquerDecalage(db, await preparerDecalage(db, p.id, jourLocal(new Date()), false), 'garder'))
                  }
                />
                <Bouton titre="Décaler" variante="secondaire" onPress={() => router.push(`/decaler/${p.id}`)} />
                <Bouton titre="Sauter" variante="secondaire" onPress={() => agir((db) => changerStatut(db, p.id, 'sautee'))} />
              </Ligne>
            </Carte>
          ))}
        </Carte>
      )}
      {!enCours &&
        prevues.map((p) => (
          <SeanceDuJour
            key={p.id}
            nom={p.nom}
            surtitre="Ton rencard du jour"
            detail={compter(seances.find((s) => s.id === p.seance_modele_id)?.nb_exercices ?? 0, 'exercice')}
            {...muscles.get(p.seance_modele_id)!}
            bouton="C’est parti"
            lancer={() => lancer(p.seance_modele_id, p.id)}
            decaler={() => router.push(`/decaler/${p.id}`)}
          />
        ))}
      {faites.map((p) => (
        <Carte key={p.id}>
          <AvecIcone nom="coche">
            <Titre>{p.nom}, c’est fait</Titre>
          </AvecIcone>
          <Texte>Bien joué, tes pecs te disent merci.</Texte>
        </Carte>
      ))}
      {programme && !enCours && prevues.length === 0 && faites.length === 0 && (
        <Carte>
          <Titre>Pas de séance prévue</Titre>
          <Texte>Repose-toi, ou choisis une séance plus bas.</Texte>
        </Carte>
      )}
      {programme && (
        <Carte>
          <CoeurSemaine serie={serie} />
          <Ligne>
            <Bouton titre="Bilan" icone="courbe" variante="secondaire" onPress={() => router.push('/bilan')} />
            <Bouton titre="Trophées" icone="trophee" variante="secondaire" onPress={() => router.navigate('/suivi?vue=trophees')} />
          </Ligne>
        </Carte>
      )}
      {potesActifs && <CartePotes />}
      {complements.length > 0 && <CarteComplements jour={jour} complements={complements} agir={agir} />}
      {programme && proposerRappels && (
        <Carte>
          <Titre>Je te rappelle tout ça ?</Titre>
          <Texte>Séance du jour, eau, compléments, protéines, coucher, pesée et bilan. Chaque rappel se règle ou se coupe dans les paramètres.</Texte>
          <Ligne>
            <Bouton titre="Oui, rappelle-moi" onPress={() => repondreRappels(true)} />
            <Bouton titre="Non merci" variante="secondaire" onPress={() => repondreRappels(false)} />
          </Ligne>
        </Carte>
      )}
      <CarteEau jour={jour} ml={eau} objectif={nutrition.objectifs.eau_ml} contenances={nutrition.contenances} agir={agir} />
      <Carte>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <AnneauStat
            icone="biceps"
            libelle="Protéines"
            valeur={`${total.proteines.partiel ? '≥ ' : ''}${Math.round(total.proteines.valeur)} g`}
            part={nutrition.objectifs.proteines ? total.proteines.valeur / nutrition.objectifs.proteines : 0}
            onPress={() => router.navigate('/nutrition')}
          />
          <AnneauStat
            icone="pomme"
            libelle="Calories"
            valeur={`${total.kcal.partiel ? '≥ ' : ''}${Math.round(total.kcal.valeur)}`}
            part={nutrition.objectifs.kcal ? total.kcal.valeur / nutrition.objectifs.kcal : 0}
            onPress={() => router.navigate('/nutrition')}
          />
          <AnneauStat
            icone="lune"
            libelle="Sommeil"
            valeur={nuit ? ecrireHeures(dureeNuit(nuit.coucher, nuit.lever)) : 'À noter'}
            part={nuit ? dureeNuit(nuit.coucher, nuit.lever) / SOMMEIL_VISE_MIN : 0}
            onPress={() => router.navigate('/suivi?vue=sommeil')}
          />
        </View>
      </Carte>
      {!enCours && autres.length > 0 && (
        <>
          <Titre>Faire une autre séance</Titre>
          {autres.map((s) => (
            <Bouton key={s.id} titre={s.nom} variante="secondaire" desactive={s.nb_exercices === 0} onPress={() => lancer(s.id)} />
          ))}
        </>
      )}
    </Ecran>
  );
}
