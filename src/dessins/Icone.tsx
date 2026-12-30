import Svg, { Path } from 'react-native-svg';

import { couleurs } from '@/theme';

import { traces, type NomIcone } from './traces';

/** Décorative : le texte à côté, ou le libellé du bouton, porte le sens. */
export function Icone({ nom, taille = 24, couleur = couleurs.texte }: { nom: NomIcone; taille?: number; couleur?: string }) {
  const { fond, trait }: { fond?: string; trait: string } = traces[nom];
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24">
      {fond && <Path d={fond} fill={couleur} fillOpacity={0.24} />}
      <Path
        d={trait}
        fill="none"
        stroke={couleur}
        strokeWidth={nom === 'points' ? 3 : 1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
