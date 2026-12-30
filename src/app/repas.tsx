import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Carte, Champ, Choix, Ligne, Titre } from '@/components/ui';
import {
  alimentsRecents,
  enregistrerRepas,
  lireRepas,
  listerAliments,
  listerFavoris,
  listerProduits,
  supprimerFavori,
  supprimerRepas,
  type Favori,
  type Produit,
  type Repas,
} from '@/db/nutrition';
import type { Db } from '@/db/types';
import { Icone } from '@/dessins/Icone';
import { alimentLibre, apports, nomAuto, totalRepas, type AlimentChoisi } from '@/domaine/aliments';
import { jourLocal } from '@/domaine/dates';
import { ecrireNombre, lireNombre } from '@/domaine/nombres';
import { clesMacros, ecrireMacros, momentDe, moments, type Moment } from '@/domaine/nutrition';
import { useDonnees } from '@/hooks/useDonnees';
import { Apports } from '@/nutrition/Apports';
import { ChampsMacros, nombreInvalide, saisieInvalide, versMacros, versSaisie } from '@/nutrition/ChampsMacros';
import { ChoisirAliment, resumer } from '@/nutrition/ChoisirAliment';
import { couleurs, polices } from '@/theme';

const optionsMoments = (Object.entries(moments) as [Moment, string][]).map(([valeur, libelle]) => ({ valeur, libelle }));

export default function EcranRepas() {
  const params = useLocalSearchParams<{ id?: string; jour?: string }>();
  const id = params.id ? Number(params.id) : null;
  const lire = useCallback(
    async (db: Db) => ({
      repas: id === null ? null : await lireRepas(db, id),
      aliments: id === null ? [] : await listerAliments(db, 'repas_id', id),
      favoris: await listerFavoris(db),
      produits: await listerProduits(db),
      recents: await alimentsRecents(db),
    }),
    [id]
  );
  const { donnees, agir } = useDonnees(lire);
  if (!donnees || (id !== null && !donnees.repas)) return <Ecran>{null}</Ecran>;
  return (
    <Formulaire
      initial={donnees.repas}
      alimentsInitiaux={donnees.aliments}
      jour={params.jour ?? jourLocal(new Date())}
      favoris={donnees.favoris}
      produits={donnees.produits}
      recents={donnees.recents}
      agir={agir}
    />
  );
}

function Formulaire({
  initial,
  alimentsInitiaux,
  jour,
  favoris,
  produits,
  recents,
  agir,
}: {
  initial: Repas | null;
  alimentsInitiaux: AlimentChoisi[];
  jour: string;
  favoris: Favori[];
  produits: Produit[];
  recents: AlimentChoisi[];
  agir: (action: (db: Db) => Promise<unknown>) => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const [aliments, setAliments] = useState(alimentsInitiaux);
  // null : le formulaire. 'ajout' : la recherche. Un nombre : l'aliment à ajuster.
  const [choix, setChoix] = useState<'ajout' | number | null>(null);
  const compose = aliments.length > 0;
  // null : le nom suit les aliments choisis.
  const [nomSaisi, setNomSaisi] = useState(initial && initial.nom !== nomAuto(alimentsInitiaux) ? initial.nom : null);
  const nom = nomSaisi ?? nomAuto(aliments);
  const [moment, setMoment] = useState<Moment>(initial?.moment ?? momentDe(new Date()));
  const [quantite, setQuantite] = useState(ecrireNombre(initial?.quantite_g));
  const [saisie, setSaisie] = useState(versSaisie(initial && !compose ? initial : { kcal: null, proteines: null, glucides: null, lipides: null }));
  const [cheat, setCheat] = useState(initial?.cheat === 1);
  const [favori, setFavori] = useState(false);

  const enregistrer = () =>
    agir(async (db) => {
      const valeurs = compose ? totalRepas(aliments) : { quantite_g: lireNombre(quantite), ...versMacros(saisie) };
      const repas = { jour: initial?.jour ?? jour, moment, nom: nom.trim() || nomAuto(aliments), cheat: cheat ? 1 : 0, ...valeurs };
      await enregistrerRepas(db, repas, initial?.id ?? null, favori, aliments);
      router.back();
    });
  const ajouter = (a: AlimentChoisi) => {
    if (typeof choix === 'number') {
      setAliments(aliments.map((x, i) => (i === choix ? a : x)));
      setChoix(null);
      return;
    }
    // Des calories déjà tapées à la main deviennent un aliment comme les autres, pour ne pas les perdre.
    const macros = versMacros(saisie);
    if (!compose && !saisieInvalide(saisie) && clesMacros.some((m) => macros[m] !== null)) {
      setAliments([alimentLibre(nom.trim() || 'Saisie à la main', macros), a]);
      setNomSaisi(null);
      setSaisie(versSaisie({ kcal: null, proteines: null, glucides: null, lipides: null }));
      setQuantite('');
    } else setAliments((avant) => [...avant, a]);
  };
  const utiliserFavori = (f: Favori) =>
    agir(async (db) => {
      const siens = await listerAliments(db, 'favori_id', f.id);
      setAliments(siens);
      setNomSaisi(f.nom === nomAuto(siens) ? null : f.nom);
      if (siens.length === 0) setSaisie(versSaisie(f));
    });
  const retirerFavori = (f: Favori) =>
    Alert.alert(`Retirer « ${f.nom} » des favoris ?`, undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Retirer', style: 'destructive', onPress: () => agir((db) => supprimerFavori(db, f.id)) },
    ]);

  if (choix !== null) {
    return (
      <ChoisirAliment
        produits={produits}
        recents={recents}
        dejaChoisis={aliments}
        modifie={typeof choix === 'number' ? aliments[choix] : null}
        onChoix={ajouter}
        onRetirer={() => {
          setAliments(aliments.filter((_, i) => i !== choix));
          setChoix(null);
        }}
        onFermer={() => setChoix(null)}
      />
    );
  }

  return (
    <Ecran
      pied={
        <View style={[styles.pied, { paddingBottom: bottom + 12 }]}>
          {compose && <Apports lignes={aliments.map(apports)} />}
          <Ligne>
            <Bouton
              titre="Enregistrer"
              desactive={!compose && (!nom.trim() || saisieInvalide(saisie) || nombreInvalide(quantite))}
              onPress={enregistrer}
            />
          </Ligne>
        </View>
      }>
      <Stack.Screen options={{ title: initial ? 'Modifier le repas' : 'Ajouter un repas', headerBackVisible: true, headerLeft: undefined }} />
      <Choix options={optionsMoments} choisis={[moment]} onChoix={setMoment} />
      <Pressable accessibilityRole="button" accessibilityLabel="Ajouter un aliment" onPress={() => setChoix('ajout')} style={styles.recherche}>
        <Icone nom="loupe" couleur={couleurs.accent} />
        <Text style={styles.invite}>{compose ? 'Ajouter un autre aliment' : 'Chercher un aliment'}</Text>
      </Pressable>
      {compose && (
        <>
          <Carte>
            {aliments.map((a, i) => (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Modifier ${a.nom}, ${resumer(a)}`} onPress={() => setChoix(i)} style={styles.aliment}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.nom}>{a.nom}</Text>
                  <Text style={styles.detail}>{resumer(a)}</Text>
                </View>
                <Icone nom="droite" taille={20} couleur={couleurs.texteSecondaire} />
              </Pressable>
            ))}
          </Carte>
          <Champ
            libelle="Nom du repas"
            value={nom}
            onChangeText={setNomSaisi}
            onBlur={() => {
              if (!nom.trim()) setNomSaisi(null);
            }}
          />
          <Texte>Total estimé : la marque, la recette et la cuisson le font varier.</Texte>
        </>
      )}
      {!initial && !compose && favoris.length > 0 && (
        <>
          <Titre>Mes favoris</Titre>
          {favoris.map((f) => (
            <Carte key={f.id}>
              <Texte>{[f.nom, ecrireMacros(f)].filter(Boolean).join(' : ')}</Texte>
              <Ligne>
                <Bouton titre="Utiliser" libelle={`Utiliser ${f.nom}`} variante="secondaire" onPress={() => utiliserFavori(f)} />
                <Bouton titre="Retirer" libelle={`Retirer ${f.nom}`} variante="danger" onPress={() => retirerFavori(f)} />
              </Ligne>
            </Carte>
          ))}
        </>
      )}
      {!compose && (
        <>
          <Titre>Ou remplis à la main</Titre>
          <Champ libelle="Qu’est-ce que tu as mangé ?" value={nom} onChangeText={setNomSaisi} placeholder="Ex. poulet riz" />
          <Texte>Tout ce qui suit est facultatif.</Texte>
          <ChampsMacros saisie={saisie} onSaisie={setSaisie} />
          <Champ libelle="Quantité (g)" keyboardType="decimal-pad" value={quantite} onChangeText={setQuantite} />
        </>
      )}
      <Choix
        options={[
          { valeur: 'cheat', libelle: 'Cheat meal', icone: 'pizza' },
          { valeur: 'favori', libelle: 'Ajouter aux favoris', icone: 'coeur' },
        ]}
        choisis={[...(cheat ? ['cheat'] : []), ...(favori ? ['favori'] : [])]}
        onChoix={(v) => (v === 'cheat' ? setCheat(!cheat) : setFavori(!favori))}
      />
      {initial && (
        <Bouton
          titre="Supprimer le repas"
          variante="danger"
          onPress={() =>
            agir(async (db) => {
              await supprimerRepas(db, initial.id);
              router.back();
            })
          }
        />
      )}
    </Ecran>
  );
}

const styles = StyleSheet.create({
  pied: { paddingTop: 12, paddingHorizontal: 16, gap: 10, backgroundColor: couleurs.carte, borderTopWidth: 1, borderColor: couleurs.bord },
  recherche: {
    minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16,
    borderRadius: 16, borderWidth: 1.5, borderColor: couleurs.accentAttenue, backgroundColor: couleurs.champ,
  },
  invite: { color: couleurs.texte, fontSize: 17, fontFamily: polices.gras },
  aliment: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  nom: { color: couleurs.texte, fontSize: 16, lineHeight: 21, fontFamily: polices.gras },
  detail: { color: couleurs.texteSecondaire, fontSize: 14, lineHeight: 19, fontFamily: polices.texte },
});
