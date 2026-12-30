import { memo } from 'react';
import { SvgXml } from 'react-native-svg';

import { avatars, type NomAvatar } from './avatars';

/** Décoratif : le nom de la personne, ou du perso, est toujours écrit à côté. */
export const Perso = memo(function Perso({ perso, taille }: { perso: NomAvatar; taille: number }) {
  return <SvgXml xml={avatars[perso].svg} width={taille} height={taille} />;
});
