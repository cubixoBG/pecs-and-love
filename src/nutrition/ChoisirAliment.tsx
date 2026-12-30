import { Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Champ, Choix, Titre } from '@/components/ui';
import type { Produit } from '@/db/nutrition';
import { Icone } from '@/dessins/Icone';
import {
  alimentLibre,
  alimentProduit,
  aliments,
  apports,
  chercher,
  choisir,
  ecrireQuantite,
  indexer,
  LIBRE,
  nomAuto,
  totalRepas,
  type Aliment,
  type AlimentChoisi,
  type Portion,
} from '@/domaine/aliments';
import { compter, ecrireNombre, lireNombre } from '@/domaine/nombres';
import { ecrireMacros } from '@/domaine/nutrition';
import { couleurs, polices } from '@/theme';

import { Apports } from './Apports';
import { ChampsMacros, saisieInvalide, versMacros, versSaisie } from './ChampsMacros';

const GRAMMES = 'g';
const portionsDe = new Map(aliments.map((a) => [a.cle, a.portions]));

/**
 * Remplace le formulaire du repas le temps de choisir : pas une route à part, sinon le repas en cours
 * devrait voyager d'un écran à l'autre. Le retour ramène au formulaire.
 */
export function ChoisirAliment({
  produits,
  recents,
  dejaChoisis,
  modifie,
  onChoix,
  onRetirer,
  onFermer,
}: {
  produits: Produit[];
  recents: AlimentChoisi[];
  dejaChoisis: AlimentChoisi[];
  /** Aliment du repas à ajuster. null : on en ajoute. */
  modifie: AlimentChoisi | null;
  onChoix: (a: AlimentChoisi) => void;
  onRetirer: () => void;
  onFermer: () => void;
}) {
  const [recherche, setRecherche] = useState('');
  const [choisi, setChoisi] = useState(modifie);
  const [aLaMain, setALaMain] = useState(false);

  const retour = () => {
    if (modifie || (!choisi && !aLaMain)) onFermer();
    setChoisi(null);
    setALaMain(false);
  };
  useEffect(() => {
    const abonnement = BackHandler.addEventListener('hardwareBackPress', () => {
      retour();
      return true;
    });
    return () => abonnement.remove();
  });
  const ajouter = (a: AlimentChoisi) => {
    onChoix(a);
    if (modifie) return;
    setRecherche('');
    setChoisi(null);
    setALaMain(false);
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: modifie ? 'Modifier l’aliment' : 'Ajouter un aliment',
          headerBackVisible: false,
          headerLeft: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Retour" hitSlop={12} onPress={retour} style={styles.retour}>
              <Icone nom="gauche" />
            </Pressable>
          ),
        }}
      />
      {choisi ? (
        <Quantite initial={choisi} modifie={modifie !== null} onValider={ajouter} onRetirer={onRetirer} />
      ) : aLaMain ? (
        <ALaMain nom={recherche.trim()} onAjouter={ajouter} />
      ) : (
        <Recherche
          produits={produits}
          recents={recents}
          dejaChoisis={dejaChoisis}
          recherche={recherche}
          onRecherche={setRecherche}
          onOuvrir={setChoisi}
          onAjouter={ajouter}
          onALaMain={() => setALaMain(true)}
          onFermer={onFermer}
        />
      )}
    </>
  );
}

function Recherche({
  produits,
  recents,
  dejaChoisis,
  recherche,
  onRecherche,
  onOuvrir,
  onAjouter,
  onALaMain,
  onFermer,
}: {
  produits: Produit[];
  recents: AlimentChoisi[];
  dejaChoisis: AlimentChoisi[];
  recherche: string;
  onRecherche: (t: string) => void;
  onOuvrir: (a: AlimentChoisi) => void;
  onAjouter: (a: AlimentChoisi) => void;
  onALaMain: () => void;
  onFermer: () => void;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const { index, parCle } = useMemo(() => {
    const tous = [...produits.map(alimentProduit), ...aliments];
    return { index: indexer(tous), parCle: new Map(tous.map((a) => [a.cle, a])) };
  }, [produits]);
  const vide = recherche.trim() === '';
  const visibles = useMemo((): AlimentChoisi[] => {
    // On repropose la dernière quantité, avec les valeurs à jour (un produit scanné a pu être corrigé).
    const reprendre = (a: Aliment, r: AlimentChoisi) => ({ ...choisir(a), grammes: r.grammes, portion: r.portion, portion_g: r.portion_g });
    if (vide) return recents.map((r) => (parCle.has(r.cle) ? reprendre(parCle.get(r.cle)!, r) : r));
    const derniers = new Map(recents.map((r) => [r.cle, r]));
    return chercher(index, recherche).map((a) => (derniers.has(a.cle) ? reprendre(a, derniers.get(a.cle)!) : choisir(a)));
  }, [index, parCle, recents, recherche, vide]);
  const total = totalRepas(dejaChoisis);

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top + 56} style={styles.fond}>
      <View style={styles.recherche}>
        <Champ libelle="Chercher un aliment" value={recherche} onChangeText={onRecherche} placeholder="Ex. blanc de poulet" autoFocus autoCorrect={false} />
      </View>
      <FlatList
        data={visibles}
        keyExtractor={(a) => a.cle + a.nom}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.liste}
        ListHeaderComponent={vide && recents.length > 0 ? <Titre>Récents</Titre> : undefined}
        ListEmptyComponent={
          <Texte>{vide ? 'Tape un aliment ou un plat : poulet, riz, yaourt, lasagnes...' : 'Rien trouvé. Essaie un mot plus court, ou ajoute-le à la main.'}</Texte>
        }
        ListFooterComponent={
          <View style={{ gap: 12 }}>
            <Bouton titre="Ajouter à la main" variante="secondaire" onPress={onALaMain} />
            <Text style={styles.source}>
              Estimations pour des aliments types, portions indicatives. Valeurs : table Ciqual 2025 de l’Anses (CC BY 4.0, arrondies) et USDA FoodData Central.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.aliment}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Choisir la quantité, ${item.nom}`} onPress={() => onOuvrir(item)} style={{ flex: 1, gap: 2 }}>
              <Text style={styles.nom}>{item.nom}</Text>
              <Text style={styles.detail}>{resumer(item)}</Text>
            </Pressable>
            <View>
              <Bouton icone="plus" libelle={`Ajouter ${item.nom}`} variante="secondaire" onPress={() => onAjouter(item)} />
            </View>
          </View>
        )}
      />
      {dejaChoisis.length > 0 && (
        <View style={[styles.pied, { paddingBottom: bottom + 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nom} numberOfLines={1}>
              {nomAuto(dejaChoisis)}
            </Text>
            <Text style={styles.detail} numberOfLines={1}>
              {compter(dejaChoisis.length, 'aliment')}
              {total.kcal !== null && `, ${dejaChoisis.some((a) => a.kcal === null) ? 'au moins ' : ''}${ecrireNombre(Math.round(total.kcal))} kcal`}
            </Text>
          </View>
          <View>
            <Bouton titre="Terminé" onPress={onFermer} />
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

/** « 1 filet (120 g) : 174 kcal, 37 g protéines ». */
export const resumer = (a: AlimentChoisi) =>
  `${ecrireQuantite(a)} : ${ecrireMacros({ ...apports(a), glucides: null, lipides: null }) || 'valeurs inconnues'}`;

function Quantite({
  initial,
  modifie,
  onValider,
  onRetirer,
}: {
  initial: AlimentChoisi;
  modifie: boolean;
  onValider: (a: AlimentChoisi) => void;
  onRetirer: () => void;
}) {
  const connues = portionsDe.get(initial.cle) ?? [];
  const sienne: Portion[] =
    initial.portion && initial.portion_g && !connues.some((p) => p.nom === initial.portion && p.g === initial.portion_g)
      ? [{ nom: initial.portion, g: initial.portion_g }]
      : [];
  const portions = [...sienne, ...connues];
  const [unite, setUnite] = useState(initial.portion ?? GRAMMES);
  const [saisie, setSaisie] = useState(ecrireNombre(initial.grammes / (initial.portion_g ?? 1)));

  const portion = portions.find((p) => p.nom === unite) ?? null;
  const pas = !portion ? 10 : portion.g < 15 ? 1 : 0.5;
  const nombre = lireNombre(saisie);
  const grammes = nombre === null ? 0 : nombre * (portion?.g ?? 1);
  const valide = grammes > 0 && grammes <= 5000;
  const choisi: AlimentChoisi = { ...initial, grammes: Math.round(grammes * 10) / 10, portion: portion?.nom ?? null, portion_g: portion?.g ?? null };

  const changerUnite = (u: string) => {
    const p = portions.find((x) => x.nom === u);
    // On garde à peu près le même poids, arrondi à une demi-portion.
    setSaisie(ecrireNombre(p ? Math.max(0.5, Math.round((grammes / p.g) * 2) / 2) : grammes || 100));
    setUnite(u);
  };
  // Au plus près du multiple suivant : 125 g donne 130 puis 140.
  const bouger = (sens: 1 | -1) => {
    const n = nombre ?? 0;
    setSaisie(ecrireNombre(Math.max(pas, sens === 1 ? (Math.floor(n / pas + 1e-9) + 1) * pas : (Math.ceil(n / pas - 1e-9) - 1) * pas)));
  };

  return (
    <Ecran>
      <Titre>{initial.nom}</Titre>
      <Choix
        options={[
          ...portions.map((p) => ({ valeur: p.nom, libelle: p.nom[0].toUpperCase() + p.nom.slice(1) + (initial.cle === LIBRE ? '' : ` (${ecrireNombre(p.g)} g)`) })),
          ...(initial.cle === LIBRE && portions.length > 0 ? [] : [{ valeur: GRAMMES, libelle: 'Grammes' }]),
        ]}
        choisis={[unite]}
        onChoix={changerUnite}
      />
      <View style={styles.compteur}>
        <Bouton icone="moins" libelle="Diminuer la quantité" variante="secondaire" desactive={nombre === null || nombre <= pas} onPress={() => bouger(-1)} />
        <Champ libelle={portion ? 'Combien ?' : 'Grammes'} keyboardType="decimal-pad" value={saisie} onChangeText={setSaisie} style={styles.nombre} />
        <Bouton icone="plus" libelle="Augmenter la quantité" variante="secondaire" onPress={() => bouger(1)} />
      </View>
      <Texte>{valide ? ecrireQuantite(choisi) : 'Entre une quantité jusqu’à 5 kg.'}</Texte>
      <Apports lignes={[apports(choisi)]} />
      <Bouton titre={modifie ? 'Valider' : 'Ajouter au repas'} desactive={!valide} onPress={() => onValider(choisi)} />
      {modifie && <Bouton titre="Retirer du repas" variante="danger" onPress={onRetirer} />}
    </Ecran>
  );
}

function ALaMain({ nom: propose, onAjouter }: { nom: string; onAjouter: (a: AlimentChoisi) => void }) {
  const [nom, setNom] = useState(propose);
  const [saisie, setSaisie] = useState(versSaisie({ kcal: null, proteines: null, glucides: null, lipides: null }));
  return (
    <Ecran>
      <Champ libelle="Nom" value={nom} onChangeText={setNom} placeholder="Ex. tacos" />
      <Texte>Pour ta portion entière. Tout est facultatif.</Texte>
      <ChampsMacros saisie={saisie} onSaisie={setSaisie} />
      <Bouton titre="Ajouter au repas" desactive={!nom.trim() || saisieInvalide(saisie)} onPress={() => onAjouter(alimentLibre(nom.trim(), versMacros(saisie)))} />
    </Ecran>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: couleurs.fond },
  retour: { width: 40, height: 40, justifyContent: 'center' },
  recherche: { padding: 16, paddingBottom: 8 },
  liste: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, gap: 10 },
  aliment: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: couleurs.carte },
  nom: { color: couleurs.texte, fontSize: 16, lineHeight: 21, fontFamily: polices.gras },
  detail: { color: couleurs.texteSecondaire, fontSize: 14, lineHeight: 19, fontFamily: polices.texte },
  source: { color: couleurs.texteSecondaire, fontSize: 13, lineHeight: 18, fontFamily: polices.texte },
  pied: { flexDirection: 'row', alignItems: 'center', paddingTop: 12, paddingHorizontal: 16, gap: 12, backgroundColor: couleurs.carte, borderTopWidth: 1, borderColor: couleurs.bord },
  compteur: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  nombre: {
    minHeight: 50, borderRadius: 16, paddingHorizontal: 12, textAlign: 'center',
    backgroundColor: couleurs.champ, color: couleurs.texte, fontSize: 24, fontFamily: polices.gras,
  },
});
