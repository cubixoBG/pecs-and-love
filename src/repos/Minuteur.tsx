import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Texte } from '@/components/Ecran';
import { Bouton, Carte, Champ, Choix, Ligne } from '@/components/ui';
import { Anneau } from '@/dessins/Anneau';
import { Battement } from '@/dessins/Battement';
import { etatMinuteur, MAX_MINUTEUR_S } from '@/domaine/minuteur';
import { ecrireDuree, lireNombre } from '@/domaine/nombres';
import { useMaintenant } from '@/hooks/useMaintenant';
import { useChronos } from '@/repos/ChronoProvider';
import { couleurs, polices } from '@/theme';

const durees = [1, 2, 3, 5, 10].map((min) => ({ valeur: min * 60, libelle: `${min} min` }));

/** Compte à rebours. */
export function Minuteur() {
  const { minuteur, bloque, lancerMinuteur: lancer, arreterMinuteur: arreter } = useChronos();
  const [min, setMin] = useState(String(Math.floor(minuteur.total_s / 60)));
  const [s, setS] = useState(String(minuteur.total_s % 60));
  const maintenant = useMaintenant(minuteur.fin !== null);
  const { phase, restant_ms } = etatMinuteur(minuteur, maintenant);

  const total_s = Math.round((lireNombre(min) ?? 0) * 60 + (lireNombre(s) ?? 0));
  const valide = total_s > 0 && total_s <= MAX_MINUTEUR_S;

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
          <Texte>Les notifications sont bloquées : tu n’auras le signal que si l’app reste ouverte. Autorise-les dans les réglages du téléphone.</Texte>
        </Carte>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  temps: { color: couleurs.texte, fontSize: 66, lineHeight: 74, fontFamily: polices.gras, textAlign: 'center', fontVariant: ['tabular-nums'], maxWidth: 240 },
  phase: { color: couleurs.texte, fontSize: 22, fontFamily: polices.titre, textAlign: 'center' },
});
