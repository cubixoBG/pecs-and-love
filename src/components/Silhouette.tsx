import { View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';

import { muscles, type Exercice, type Muscle } from '@/domaine/exercices';
import { arriere, avant, corps } from '@/domaine/silhouette';
import { couleurs } from '@/theme';

const GRIS_CORPS = '#2F4246';
const GRIS_MUSCLE = '#46595D';

export function Silhouette({ exercice, hauteur }: { exercice: Pick<Exercice, 'principaux' | 'secondaires'>; hauteur: number }) {
  const { principaux, secondaires } = exercice;
  const couleur = (m: Muscle) =>
    principaux.includes(m) ? couleurs.accent : secondaires.includes(m) ? couleurs.accentAttenue : GRIS_MUSCLE;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Muscles travaillés : ${principaux.map((m) => muscles[m]).join(', ')}`}
      style={{ flexDirection: 'row', justifyContent: 'center', gap: hauteur / 20 }}>
      {[avant, arriere].map((face, i) => (
        <Svg key={i} viewBox="5 0 90 206" height={hauteur} width={(hauteur * 90) / 206}>
          {['translate(0 0)', 'translate(100 0) scale(-1 1)'].map((transform) => (
            <G key={transform} transform={transform}>
              <Path d={corps} fill={GRIS_CORPS} />
              {(Object.entries(face) as [Muscle, string][]).map(([m, d]) => (
                <Path key={m} d={d} fill={couleur(m)} />
              ))}
            </G>
          ))}
          <Ellipse cx={50} cy={15} rx={9} ry={12} fill={GRIS_CORPS} />
        </Svg>
      ))}
    </View>
  );
}
