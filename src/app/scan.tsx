import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Ecran, Texte } from '@/components/Ecran';
import { Scanner } from '@/components/Scanner';
import { Bouton, Champ, Titre } from '@/components/ui';
import { codeBarresValide } from '@/domaine/nutrition';

export default function Scan() {
  const { jour } = useLocalSearchParams<{ jour: string }>();
  const [saisie, setSaisie] = useState('');
  const [essai, setEssai] = useState(0);
  const [invalide, setInvalide] = useState(false);
  const ouvrir = (code: string) => {
    if (codeBarresValide(code)) router.replace(`/produit/${code}?jour=${jour}`);
    else {
      setInvalide(true);
      setEssai(essai + 1);
    }
  };

  return (
    <Ecran>
      <Scanner
        key={essai}
        types={['ean13', 'ean8', 'upc_a', 'upc_e']}
        raison="La caméra sert à lire le code-barres. Aucune photo n’est prise."
        onCode={ouvrir}
      />
      <Texte>{invalide ? 'Code illisible, réessaie.' : 'Place le code-barres du produit devant la caméra.'}</Texte>
      <Titre>Ou tape le code</Titre>
      <Champ libelle="Code-barres" keyboardType="number-pad" value={saisie} onChangeText={setSaisie} />
      <Bouton titre="Continuer" desactive={!codeBarresValide(saisie.trim())} onPress={() => ouvrir(saisie.trim())} />
    </Ecran>
  );
}
