import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Programme } from '@/components/Programme';
import { Bouton, Choix, Ligne } from '@/components/ui';
import { changerStatut, listerPlanifiees, synchroniserPlanning } from '@/db/planning';
import { listerSeances, programmeActif } from '@/db/programme';
import type { Db, Planifiee } from '@/db/types';
import { Icone } from '@/dessins/Icone';
import { ajouterJours, dateDe, ecrireJour, jourLocal, lundiDe } from '@/domaine/dates';
import { alerteErreur, useDonnees } from '@/hooks/useDonnees';
import { synchroniserRappels } from '@/rappels/rappels';
import { couleurs, polices } from '@/theme';

const DERNIERE_SEMAINE = 3; // le planning est rempli sur 4 semaines

export default function Planning() {
  const [vue, setVue] = useState<'semaine' | 'programme'>('semaine');
  const [semaine, setSemaine] = useState(0);
  const lire = useCallback(
    async (db: Db) => {
      await synchroniserPlanning(db);
      synchroniserRappels(db).catch(alerteErreur);
      const programme = await programmeActif(db);
      const lundi = ajouterJours(lundiDe(jourLocal(new Date())), semaine * 7);
      return {
        programme,
        lundi,
        seances: programme ? await listerSeances(db, programme.id, programme.mode) : [],
        planifiees: await listerPlanifiees(db, lundi, ajouterJours(lundi, 6)),
      };
    },
    [semaine]
  );
  const { donnees, agir } = useDonnees(lire);
  if (!donnees) return <Ecran titre="Planning">{null}</Ecran>;
  const { programme, seances, planifiees, lundi } = donnees;

  if (!programme) {
    return (
      <Ecran titre="Planning">
        <Texte>Tu n’as pas encore de programme.</Texte>
        <Bouton titre="Créer mon programme" onPress={() => router.push('/programme')} />
        <Bouton titre="Recevoir un programme" variante="secondaire" onPress={() => router.push('/recevoir')} />
      </Ecran>
    );
  }

  const aujourdhui = jourLocal(new Date());
  return (
    <Ecran titre="Planning">
      <Choix
        options={[
          { valeur: 'semaine', libelle: 'Ma semaine' },
          { valeur: 'programme', libelle: 'Mon programme' },
        ]}
        choisis={[vue]}
        onChoix={setVue}
      />
      {vue === 'programme' ? (
        <Programme programme={programme} seances={seances} agir={agir} />
      ) : (
        <>
          <Ligne>
            <Bouton icone="gauche" libelle="Semaine précédente" variante="secondaire" onPress={() => setSemaine(semaine - 1)} />
            <Bouton titre={semaine === 0 ? 'Cette semaine' : `Du ${ecrireJour(lundi)}`} variante="secondaire" onPress={() => setSemaine(0)} />
            <Bouton
              icone="droite"
              libelle="Semaine suivante"
              variante="secondaire"
              desactive={semaine >= DERNIERE_SEMAINE}
              onPress={() => setSemaine(semaine + 1)}
            />
          </Ligne>
          {seances.every((s) => s.nb_exercices === 0) && <Texte>Ajoute des exercices à tes séances pour remplir le planning.</Texte>}
          {Array.from({ length: 7 }, (_, n) => ajouterJours(lundi, n)).map((jour) => {
            const duJour = planifiees.filter((p) => p.jour === jour);
            return (
              <View key={jour} style={styles.jour}>
                <View accessible accessibilityLabel={ecrireJour(jour)} style={[styles.date, jour === aujourdhui && { backgroundColor: couleurs.accent }]}>
                  <Text style={[styles.nomJour, jour === aujourdhui && { color: couleurs.fond }]}>{ecrireJour(jour).slice(0, 3)}</Text>
                  <Text style={[styles.numero, jour === aujourdhui && { color: couleurs.fond }]}>{dateDe(jour).getDate()}</Text>
                </View>
                <View style={[styles.contenu, duJour.length > 0 && styles.plein]}>
                  {duJour.length === 0 && <Texte>Repos</Texte>}
                  {duJour.map((p) => (
                    <SeancePlanifiee key={p.id} p={p} agir={agir} />
                  ))}
                </View>
              </View>
            );
          })}
        </>
      )}
    </Ecran>
  );
}

function SeancePlanifiee({ p, agir }: { p: Planifiee; agir: (action: (db: Db) => Promise<unknown>) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {p.statut === 'faite' && <Icone nom="coche" couleur={couleurs.accent} />}
        <Text style={[styles.nom, p.statut === 'sautee' && { color: couleurs.texteSecondaire }]}>
          {p.nom}
          {p.statut === 'faite' ? ', faite' : p.statut === 'sautee' ? ', sautée' : ''}
        </Text>
      </View>
      {p.statut === 'prevue' && p.jour !== p.jour_origine && <Texte>Décalée, prévue {ecrireJour(p.jour_origine)}</Texte>}
      {p.statut === 'prevue' && (
        <Ligne>
          <Bouton titre="Décaler" variante="secondaire" onPress={() => router.push(`/decaler/${p.id}`)} />
          <Bouton titre="Sauter" variante="secondaire" onPress={() => agir((db) => changerStatut(db, p.id, 'sautee'))} />
        </Ligne>
      )}
      {p.statut === 'sautee' && p.jour >= jourLocal(new Date()) && (
        <Bouton titre="Remettre au planning" variante="secondaire" onPress={() => agir((db) => changerStatut(db, p.id, 'prevue'))} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  jour: { flexDirection: 'row', gap: 12 },
  date: { width: 54, height: 62, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.champ },
  nomJour: { color: couleurs.texteSecondaire, fontSize: 13, fontFamily: polices.gras },
  numero: { color: couleurs.texte, fontSize: 22, lineHeight: 26, fontFamily: polices.titre },
  contenu: { flex: 1, minHeight: 62, justifyContent: 'center', gap: 12 },
  plein: { padding: 16, borderRadius: 22, borderWidth: 1, borderColor: couleurs.bord, backgroundColor: couleurs.carte },
  nom: { color: couleurs.texte, fontSize: 18, fontFamily: polices.titre },
});
