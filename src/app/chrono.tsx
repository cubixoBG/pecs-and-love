import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, Vibration, View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Champ, Choix, Ligne } from '@/components/ui';
import { lireReglage } from '@/db/reglages';
import type { Db } from '@/db/types';
import { Anneau } from '@/dessins/Anneau';
import { etatIntervalles, type ConfigIntervalles } from '@/domaine/intervalles';
import { ecrireDuree, lireNombre } from '@/domaine/nombres';
import { useDonnees } from '@/hooks/useDonnees';
import { useMaintenant } from '@/hooks/useMaintenant';
import { sonner } from '@/repos/alertes';
import { Minuteur } from '@/repos/Minuteur';
import { CLE_ALERTE } from '@/repos/ReposProvider';
import { couleurs, polices } from '@/theme';

const modes = [
  { valeur: 'minuteur', libelle: 'Minuteur' },
  { valeur: 'libre', libelle: 'Chronomètre' },
  { valeur: 'tabata', libelle: 'Tabata' },
  { valeur: 'emom', libelle: 'EMOM' },
  { valeur: 'amrap', libelle: 'AMRAP' },
] as const;
type Mode = (typeof modes)[number]['valeur'];

const explications: Record<Mode, string> = {
  minuteur: 'Choisis une durée. À zéro, ton téléphone vibre et t’envoie une notification, même écran éteint.',
  libre: 'Pour le gainage, le cardio ou ce que tu veux.',
  tabata: 'Alterne effort et repos pendant plusieurs tours.',
  emom: 'Une série à faire au début de chaque minute.',
  amrap: 'Le plus de tours possible dans le temps donné.',
};
const phases = { travail: 'Effort', repos: 'Repos', fini: 'Terminé' } as const;

const lireAlerte = async (db: Db) => (await lireReglage(db, CLE_ALERTE)) === '1';

export default function Chrono() {
  useKeepAwake();
  const { donnees: alerte } = useDonnees(lireAlerte);
  const [mode, setMode] = useState<Mode>('minuteur');
  const [champs, setChamps] = useState({ travail: '20', repos: '10', tours: '8', minutes: '10' });
  // Temps déjà écoulé avant la dernière pause, et heure de la dernière reprise.
  const [cumul, setCumul] = useState(0);
  const [reprise, setReprise] = useState<number | null>(null);
  const maintenant = useMaintenant(reprise !== null);
  const ecoule = cumul + (reprise === null ? 0 : Math.max(0, maintenant - reprise));

  const entier = (cle: keyof typeof champs) => Math.round(lireNombre(champs[cle]) ?? 0);
  const config: ConfigIntervalles | null =
    mode === 'libre' || mode === 'minuteur'
      ? null
      : mode === 'tabata'
        ? { mode, travail_s: entier('travail'), repos_s: entier('repos'), tours: entier('tours') }
        : { mode, minutes: entier('minutes') };
  const valide = !config || (config.mode === 'tabata' ? config.travail_s > 0 && config.tours > 0 : config.minutes > 0);
  const etat = config && valide ? etatIntervalles(config, ecoule) : null;
  const fini = etat?.phase === 'fini';

  // Signal à chaque changement de phase ou de tour, sauf au départ.
  const repere = etat && reprise !== null ? `${etat.phase}-${etat.tour}` : null;
  const precedent = useRef<string | null>(null);
  useEffect(() => {
    if (repere && precedent.current && repere !== precedent.current && alerte) {
      Vibration.vibrate(400);
      sonner(repere.startsWith('repos') ? 'Repos' : repere.startsWith('fini') ? 'Terminé' : 'Effort');
    }
    precedent.current = repere;
  }, [repere, alerte]);

  const remettreAZero = () => {
    setCumul(0);
    setReprise(null);
  };
  const basculer = () => {
    if (reprise === null) setReprise(Date.now());
    else {
      setCumul(cumul + Date.now() - reprise);
      setReprise(null);
    }
  };
  const champ = (cle: keyof typeof champs, libelle: string) => (
    <Champ
      libelle={libelle}
      keyboardType="decimal-pad"
      value={champs[cle]}
      onChangeText={(t) => setChamps((c) => ({ ...c, [cle]: t }))}
    />
  );
  // Part restante de la phase. En chronomètre libre, l'anneau fait un tour par minute.
  const dureePhase = !config || !etat ? 0 : config.mode === 'tabata' ? (etat.phase === 'repos' ? config.repos_s : config.travail_s) : config.mode === 'emom' ? 60 : config.minutes * 60;
  const part = etat ? (fini || dureePhase === 0 ? 0 : etat.restant_ms / (dureePhase * 1000)) : (ecoule % 60_000) / 60_000;
  const enPause = ecoule === 0 && reprise === null;

  const choixMode = (
    <>
      <Choix
        options={[...modes]}
        choisis={[mode]}
        onChoix={(m) => {
          remettreAZero();
          setMode(m);
        }}
      />
      <Texte>{explications[mode]}</Texte>
    </>
  );
  if (mode === 'minuteur') {
    return (
      <Ecran>
        {choixMode}
        <Minuteur />
      </Ecran>
    );
  }

  return (
    <Ecran>
      {choixMode}
      {enPause && mode === 'tabata' && (
        <Ligne>
          {champ('travail', 'Effort (s)')}
          {champ('repos', 'Repos (s)')}
          {champ('tours', 'Tours')}
        </Ligne>
      )}
      {enPause && (mode === 'emom' || mode === 'amrap') && <Ligne>{champ('minutes', 'Minutes')}</Ligne>}
      <View style={{ alignItems: 'center', paddingVertical: 20 }}>
        <Anneau part={part} taille={290} epaisseur={16} couleur={etat?.phase === 'repos' ? couleurs.chaud : couleurs.accent} duree={300}>
          <Text accessibilityRole="timer" style={styles.temps}>
            {ecrireDuree(etat ? (fini ? 0 : etat.restant_ms + 999) : ecoule)}
          </Text>
          {etat && <Text style={styles.phase}>{phases[etat.phase]}</Text>}
          {etat && etat.tours > 1 && (
            <Text style={styles.tour}>
              Tour {etat.tour} sur {etat.tours}
            </Text>
          )}
        </Anneau>
      </View>
      <Ligne>
        {!fini && <Bouton titre={reprise !== null ? 'Pause' : ecoule > 0 ? 'Reprendre' : 'Démarrer'} desactive={!valide} onPress={basculer} />}
        {ecoule > 0 && <Bouton titre="Remettre à zéro" variante="secondaire" onPress={remettreAZero} />}
      </Ligne>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  temps: { color: couleurs.texte, fontSize: 66, lineHeight: 74, fontFamily: polices.gras, textAlign: 'center', fontVariant: ['tabular-nums'] },
  phase: { color: couleurs.texte, fontSize: 22, fontFamily: polices.titre, textAlign: 'center' },
  tour: { color: couleurs.texteSecondaire, fontSize: 16, fontFamily: polices.texte, textAlign: 'center' },
});
