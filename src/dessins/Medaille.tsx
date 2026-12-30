import type { NomIcone } from '@/dessins/traces';
import { couleurs } from '@/theme';

import { Icone } from './Icone';
import { Liquide } from './Liquide';

/** Badge en forme de cœur. Il se remplit avec l'avancement et devient doré une fois gagné. */
export function Medaille({ nom, part, taille }: { nom: NomIcone; part: number; taille: number }) {
  const gagne = part >= 1;
  return (
    <Liquide forme="coeur" part={part} taille={taille} couleur={gagne ? couleurs.chaud : couleurs.accentAttenue} anime={false}>
      <Icone nom={nom} taille={taille * 0.42} couleur={gagne ? couleurs.fond : couleurs.texteSecondaire} />
    </Liquide>
  );
}
