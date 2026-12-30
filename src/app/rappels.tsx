import { useState } from 'react';
import { Linking, Switch, Text, View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Carte, Champ, Choix, Ligne } from '@/components/ui';
import type { Db } from '@/db/types';
import { joursSemaine } from '@/domaine/dates';
import { lireHeure, type ReglagesRappels, type TypeRappel } from '@/domaine/rappels';
import { useDonnees } from '@/hooks/useDonnees';
import { autoriserRappels, enregistrerRappels, lireRappels, nomsRappels, rappelsAutorises } from '@/rappels/rappels';
import { couleurs, polices } from '@/theme';

const lire = async (db: Db) => ({ reglages: await lireRappels(db), autorises: await rappelsAutorises() });
const optionsJours = joursSemaine.map((j, i) => ({ valeur: i + 1, libelle: j.slice(0, 3) }));

export default function EcranRappels() {
  const { donnees, agir } = useDonnees(lire);
  if (!donnees) return <Ecran>{null}</Ecran>;
  const { reglages: r, autorises } = donnees;

  const modifier = <T extends TypeRappel>(type: T, m: Partial<ReglagesRappels[T]>) =>
    agir((db) => enregistrerRappels(db, { ...r, [type]: { ...r[type], ...m } }));
  const autoriser = () =>
    agir(async (db) => {
      if (await autoriserRappels()) await enregistrerRappels(db, r);
      else await Linking.openSettings();
    });

  return (
    <Ecran>
      {!autorises && (
        <Carte>
          <Texte>Les notifications sont bloquées : aucun rappel ne peut s’afficher.</Texte>
          <Bouton titre="Autoriser les notifications" onPress={autoriser} />
        </Carte>
      )}
      {(Object.keys(nomsRappels) as TypeRappel[]).map((type) => (
        <Carte key={type}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
            <Text style={{ flex: 1, color: couleurs.texte, fontSize: 17, fontFamily: polices.gras }}>{nomsRappels[type]}</Text>
            <Switch
              accessibilityLabel={nomsRappels[type]}
              value={r[type].actif}
              onValueChange={(actif) => modifier(type, { actif })}
              trackColor={{ true: couleurs.accentAttenue, false: couleurs.champ }}
              thumbColor={r[type].actif ? couleurs.accent : couleurs.texteSecondaire}
            />
          </View>
          {r[type].actif && type === 'eau' && (
            <>
              <Ligne>
                <ChampHeure libelle="De" valeur={r.eau.debut} onHeure={(debut) => modifier('eau', { debut })} />
                <ChampHeure libelle="À" valeur={r.eau.fin} onHeure={(fin) => modifier('eau', { fin })} />
              </Ligne>
              <Choix
                options={[1, 2, 3, 4].map((h) => ({ valeur: h, libelle: h === 1 ? 'Chaque heure' : `Toutes les ${h} h` }))}
                choisis={[r.eau.intervalle_h]}
                onChoix={(intervalle_h) => modifier('eau', { intervalle_h })}
              />
            </>
          )}
          {r[type].actif && type !== 'eau' && (
            <ChampHeure libelle="Heure" valeur={r[type].heure} onHeure={(heure) => modifier(type, { heure })} />
          )}
          {r.complements.actif && type === 'complements' && (
            <Texte>Cite les compléments pas encore cochés. Ta liste se remplit dans l’onglet Nutrition.</Texte>
          )}
          {r.pesee.actif && type === 'pesee' && (
            <Choix options={optionsJours} choisis={[r.pesee.jour]} onChoix={(jour) => modifier('pesee', { jour })} />
          )}
        </Carte>
      ))}
      <Texte>Les rappels sont prévus 14 jours à l’avance et se prolongent chaque fois que tu ouvres l’app.</Texte>
    </Ecran>
  );
}

function ChampHeure({ libelle, valeur, onHeure }: { libelle: string; valeur: string; onHeure: (h: string) => void }) {
  const [texte, setTexte] = useState(valeur);
  return (
    <Champ
      libelle={libelle}
      value={texte}
      placeholder="18:30"
      onChangeText={(t) => {
        setTexte(t);
        // Seulement les heures complètes, pour ne pas enregistrer « 1 » en tapant « 18:30 ».
        const heure = /\d{1,2}\s*[:h]\s*\d{2}$/i.test(t) ? lireHeure(t) : null;
        if (heure) onHeure(heure);
      }}
      onBlur={() => {
        const heure = lireHeure(texte) ?? valeur;
        setTexte(heure);
        if (heure !== valeur) onHeure(heure);
      }}
    />
  );
}
