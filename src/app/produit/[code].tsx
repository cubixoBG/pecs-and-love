import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Champ, Titre } from '@/components/ui';
import { enregistrerRepas, garderProduit, lireProduitLocal } from '@/db/nutrition';
import type { Db } from '@/db/types';
import { alimentProduit, choisir } from '@/domaine/aliments';
import { lireNombre } from '@/domaine/nombres';
import { ecrireMacros, momentDe, pourQuantite, type Macros } from '@/domaine/nutrition';
import { useDonnees } from '@/hooks/useDonnees';
import { ChampsMacros, nombreInvalide, saisieInvalide, versMacros, versSaisie } from '@/nutrition/ChampsMacros';
import { chercherProduit, rechercheEnLigne } from '@/nutrition/openFoodFacts';

const vide = { nom: '', kcal: null, proteines: null, glucides: null, lipides: null };

export default function EcranProduit() {
  const { code, jour } = useLocalSearchParams<{ code: string; jour: string }>();
  const lire = useCallback(
    async (db: Db): Promise<{ source: 'local' | 'ligne' | 'aucune'; produit: { nom: string } & Macros }> => {
      const local = await lireProduitLocal(db, code);
      if (local) return { source: 'local', produit: local };
      const enLigne = await chercherProduit(code);
      return enLigne ? { source: 'ligne', produit: enLigne } : { source: 'aucune', produit: vide };
    },
    [code]
  );
  const { donnees, agir } = useDonnees(lire);
  if (!donnees) {
    return (
      <Ecran>
        <Texte>Recherche du produit...</Texte>
      </Ecran>
    );
  }
  const { source, produit } = donnees;
  const messages = {
    local: 'Produit déjà enregistré sur ton téléphone.',
    ligne: 'Trouvé sur Open Food Facts. Vérifie avec l’étiquette avant d’enregistrer.',
    aucune: rechercheEnLigne
      ? 'Produit introuvable ou pas de réseau. Remplis ce que tu veux, il sera reconnu la prochaine fois.'
      : 'Nouveau produit. Remplis ce que tu veux, il sera reconnu la prochaine fois.',
  };
  return (
    <Formulaire
      message={messages[source]}
      initial={produit}
      enregistrer={(p, quantite_g) =>
        agir(async (db) => {
          await garderProduit(db, { ...p, code });
          await enregistrerRepas(
            db,
            { jour, moment: momentDe(new Date()), nom: p.nom, quantite_g, cheat: 0, ...pourQuantite(p, quantite_g) },
            null,
            false,
            // Sans quantité, on ne sait rien de ce qui a été mangé : le nom suffit.
            quantite_g ? [{ ...choisir(alimentProduit({ ...p, code })), grammes: quantite_g }] : []
          );
          router.back();
        })
      }
    />
  );
}

function Formulaire({
  message,
  initial,
  enregistrer,
}: {
  message: string;
  initial: { nom: string } & Macros;
  enregistrer: (p: { nom: string } & Macros, quantite_g: number | null) => void;
}) {
  const [nom, setNom] = useState(initial.nom);
  const [saisie, setSaisie] = useState(versSaisie(initial));
  const [quantite, setQuantite] = useState('');
  const pour100 = versMacros(saisie);
  const resultat = ecrireMacros(pourQuantite(pour100, lireNombre(quantite)));

  return (
    <Ecran>
      <Texte>{message}</Texte>
      <Champ libelle="Nom du produit" value={nom} onChangeText={setNom} />
      <Titre>Pour 100 g ou 100 ml (facultatif)</Titre>
      <ChampsMacros saisie={saisie} onSaisie={setSaisie} />
      <Titre>Combien tu en as pris ?</Titre>
      <Champ libelle="Quantité (g ou ml)" keyboardType="decimal-pad" value={quantite} onChangeText={setQuantite} />
      {resultat !== '' && <Texte>Ça fait {resultat}.</Texte>}
      <Bouton
        titre="Ajouter à ma journée"
        desactive={!nom.trim() || saisieInvalide(saisie) || nombreInvalide(quantite)}
        onPress={() => enregistrer({ nom: nom.trim(), ...pour100 }, lireNombre(quantite))}
      />
    </Ecran>
  );
}
