import { useEffect, useState } from 'react';
import { StyleSheet, Text, Vibration, View } from 'react-native';

import { Texte } from '@/components/Ecran';
import { Bouton, Carte, Champ, Choix, Ligne } from '@/components/ui';
import { ecrireReglage, lireReglage } from '@/db/reglages';
import type { Db } from '@/db/types';
import { Anneau } from '@/dessins/Anneau';
import { Battement } from '@/dessins/Battement';
import { etatMinuteur, MAX_MINUTEUR_S, type Minuteur as TypeMinuteur } from '@/domaine/minuteur';
import { ecrireDuree, lireNombre } from '@/domaine/nombres';
import { useDonnees } from '@/hooks/useDonnees';
import { useMaintenant } from '@/hooks/useMaintenant';
import { annulerMinuteur, preparerAlertes, programmerMinuteur } from '@/repos/alertes';
import { couleurs, polices } from '@/theme';

const CLE = 'minuteur';
const VIBRATION = [0, 800, 400, 800, 400, 800];
const durees = [1, 2, 3, 5, 10].map((min) => ({ valeur: min * 60, libelle: `${min} min` }));

async function lire(db: Db): Promise<TypeMinuteur> {
  const texte = await lireReglage(db, CLE);
  return texte ? JSON.parse(texte) : { total_s: 60, fin: null, restant_ms: null };
}

/** Compte à rebours. Il continue si on quitte l'écran ou l'app : seule l'heure de fin compte. */
export function Minuteur() {
  const { donnees: minuteur, agir } = useDonnees(lire);
  if (!minuteur) return null;
  return <Contenu minuteur={minuteur} agir={agir} />;
}

function Contenu({ minuteur, agir }: { minuteur: TypeMinuteur; agir: (action: (db: Db) => Promise<unknown>) => void }) {
  const [min, setMin] = useState(String(Math.floor(minuteur.total_s / 60)));
  const [s, setS] = useState(String(minuteur.total_s % 60));
  const [bloque, setBloque] = useState(false);
  const maintenant = useMaintenant(minuteur.fin !== null);
  const { phase, restant_ms } = etatMinuteur(minuteur, maintenant);

  const total_s = Math.round((lireNombre(min) ?? 0) * 60 + (lireNombre(s) ?? 0));
  const valide = total_s > 0 && total_s <= MAX_MINUTEUR_S;

  const lancer = (total: number, reste_ms: number) =>
    agir(async (db) => {
      const fin = Date.now() + reste_ms;
      await ecrireReglage(db, CLE, JSON.stringify({ total_s: total, fin, restant_ms: null }));
      const autorise = await preparerAlertes();
      setBloque(!autorise);
      if (autorise) await programmerMinuteur(fin);
    });
  const arreter = (restant: number | null) =>
    agir(async (db) => {
      await ecrireReglage(db, CLE, JSON.stringify({ total_s: minuteur.total_s, fin: null, restant_ms: restant }));
      await annulerMinuteur();
    });

  // Notifications refusées : au moins, le téléphone vibre si l'écran est ouvert.
  useEffect(() => {
    if (phase === 'fini' && bloque) Vibration.vibrate(VIBRATION);
  }, [phase, bloque]);

  const affiche_ms = phase === 'pret' ? total_s * 1000 : restant_ms;
  const totalAnneau_ms = (phase === 'pret' ? total_s : minuteur.total_s) * 1000;
  const fini = phase === 'fini';

  return (
    <>
      <View style={{ alignItems: 'center', paddingVertical: 20 }}>
        <Battement fois={fini ? -1 : 0} cle={phase}>
          <Anneau
            part={totalAnneau_ms ? affiche_ms / totalAnneau_ms : 0}
            taille={290}
            epaisseur={16}
            couleur={fini || (phase === 'encours' && restant_ms < 10_000) ? couleurs.chaud : couleurs.accent}
            duree={300}>
            <Text accessibilityRole="timer" style={styles.temps} numberOfLines={1} adjustsFontSizeToFit>
              {ecrireDuree(phase === 'encours' ? affiche_ms + 999 : affiche_ms)}
            </Text>
            {phase !== 'pret' && <Text style={styles.phase}>{{ encours: 'C’est parti', pause: 'En pause', fini: 'C’est fini !' }[phase]}</Text>}
          </Anneau>
        </Battement>
      </View>
      {phase === 'pret' && (
        <>
          <Choix
            options={durees}
            choisis={[total_s]}
            onChoix={(d) => {
              setMin(String(d / 60));
              setS('0');
            }}
          />
          <Ligne>
            <Champ libelle="Minutes" keyboardType="decimal-pad" value={min} onChangeText={setMin} />
            <Champ libelle="Secondes" keyboardType="decimal-pad" value={s} onChangeText={setS} />
          </Ligne>
          <Bouton titre="Démarrer" icone="chrono" desactive={!valide} onPress={() => lancer(total_s, total_s * 1000)} />
        </>
      )}
      {phase === 'encours' && (
        <Ligne>
          <Bouton titre="Pause" onPress={() => arreter(Math.max(1, minuteur.fin! - Date.now()))} />
          <Bouton titre="Arrêter" variante="secondaire" onPress={() => arreter(null)} />
        </Ligne>
      )}
      {phase === 'pause' && (
        <Ligne>
          <Bouton titre="Reprendre" onPress={() => lancer(minuteur.total_s, restant_ms)} />
          <Bouton titre="Arrêter" variante="secondaire" onPress={() => arreter(null)} />
        </Ligne>
      )}
      {fini && (
        <Ligne>
          <Bouton titre="Recommencer" onPress={() => lancer(minuteur.total_s, minuteur.total_s * 1000)} />
          <Bouton titre="OK" variante="secondaire" onPress={() => arreter(null)} />
        </Ligne>
      )}
      {bloque && (
        <Carte>
          <Texte>Les notifications sont bloquées : tu n’auras le signal que si cet écran reste ouvert. Autorise-les dans les réglages du téléphone.</Texte>
        </Carte>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  temps: { color: couleurs.texte, fontSize: 66, lineHeight: 74, fontFamily: polices.gras, textAlign: 'center', fontVariant: ['tabular-nums'], maxWidth: 240 },
  phase: { color: couleurs.texte, fontSize: 22, fontFamily: polices.titre, textAlign: 'center' },
});
