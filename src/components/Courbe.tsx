import { useEffect, useId, useState } from 'react';
import { Text, View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Polyline, Stop, Text as TexteSvg } from 'react-native-svg';

import { graduations } from '@/domaine/graphique';
import { ecrireJour } from '@/domaine/dates';
import { compter } from '@/domaine/nombres';
import { couleurs, polices } from '@/theme';

export type Point = { id: number; jour: string; date: number; valeur: number };

const LigneAnimee = Animated.createAnimatedComponent(Polyline);
const HAUTEUR = 200;
const MARGE = { haut: 10, bas: 24, gauche: 48, droite: 10 };
const MAX_POINTS_VISIBLES = 20;

/** Courbe d'une seule mesure. Toucher ou glisser affiche la valeur du point le plus proche. */
export function Courbe({ titre, points, ecrire }: { titre: string; points: Point[]; ecrire: (valeur: number) => string }) {
  const [largeur, setLargeur] = useState(0);
  const [choisi, setChoisi] = useState<number | null>(null);
  const actif = points.find((p) => p.id === choisi) ?? points.at(-1);
  if (!actif) return null;

  const valeurs = points.map((p) => p.valeur);
  const lignes = graduations(Math.min(...valeurs), Math.max(...valeurs));
  const [bas, haut] = [lignes[0], lignes.at(-1)!];
  const [debut, fin] = [points[0].date, points.at(-1)!.date];
  const zone = largeur - MARGE.gauche - MARGE.droite;
  const x = (p: Point) => MARGE.gauche + (fin === debut ? zone / 2 : ((p.date - debut) / (fin - debut)) * zone);
  const y = (v: number) => MARGE.haut + (1 - (v - bas) / (haut - bas)) * (HAUTEUR - MARGE.haut - MARGE.bas);

  const viser = (e: GestureResponderEvent) => {
    const px = e.nativeEvent.locationX;
    setChoisi(points.reduce((a, b) => (Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a)).id);
  };

  return (
    <View
      accessible
      accessibilityLabel={`${titre} : ${compter(points.length, 'mesure')}, dernière valeur ${ecrire(points.at(-1)!.valeur)}`}
      style={{ gap: 8 }}>
      <View>
        <Text style={{ color: couleurs.texte, fontSize: 28, fontFamily: polices.titre }}>{ecrire(actif.valeur)}</Text>
        <Text style={{ color: couleurs.texteSecondaire, fontSize: 15, fontFamily: polices.texte }}>
          {titre}, {ecrireJour(actif.jour)}
        </Text>
      </View>
      {points.length > 1 && (
        <View
          onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onResponderGrant={viser}
          onResponderMove={viser}
          style={{ height: HAUTEUR }}>
          {largeur > 0 && (
            // Le SVG ne reçoit pas le toucher : la position reste relative au graphique entier.
            <View pointerEvents="none">
              <Svg width={largeur} height={HAUTEUR}>
                {lignes.map((v) => (
                  <G key={v}>
                    <Line x1={MARGE.gauche} x2={largeur - MARGE.droite} y1={y(v)} y2={y(v)} stroke={couleurs.champ} strokeWidth={1} />
                    <TexteSvg x={MARGE.gauche - 8} y={y(v) + 4} fill={couleurs.texteSecondaire} fontSize={12} fontFamily={polices.texte} textAnchor="end">
                      {ecrire(v).replace(/ (kg|reps|km|cm)$/, '')}
                    </TexteSvg>
                  </G>
                ))}
                <Line x1={x(actif)} x2={x(actif)} y1={MARGE.haut} y2={HAUTEUR - MARGE.bas} stroke={couleurs.texteSecondaire} strokeWidth={1} />
                <Trace points={points.map((p) => ({ x: x(p), y: y(p.valeur) }))} bas={HAUTEUR - MARGE.bas} />
                {points
                  .filter((p) => p === actif || points.length <= MAX_POINTS_VISIBLES)
                  .map((p) => (
                    <Circle
                      key={p.id}
                      cx={x(p)}
                      cy={y(p.valeur)}
                      r={p === actif ? 7 : 5}
                      fill={couleurs.accent}
                      stroke={couleurs.carte}
                      strokeWidth={2}
                    />
                  ))}
                <TexteSvg x={MARGE.gauche} y={HAUTEUR - 4} fill={couleurs.texteSecondaire} fontSize={12} fontFamily={polices.texte}>
                  {dateCourte(points[0].jour)}
                </TexteSvg>
                <TexteSvg x={largeur - MARGE.droite} y={HAUTEUR - 4} fill={couleurs.texteSecondaire} fontSize={12} fontFamily={polices.texte} textAnchor="end">
                  {dateCourte(points.at(-1)!.jour)}
                </TexteSvg>
              </Svg>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/** La ligne se dessine de gauche à droite, au-dessus d'un voile dégradé. */
function Trace({ points, bas }: { points: { x: number; y: number }[]; bas: number }) {
  const id = `voile${useId().replace(/\W/g, '')}`;
  const longueur = points.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [t]);
  const proprietes = useAnimatedProps(() => ({ strokeDashoffset: longueur * (1 - t.value) }));
  const ligne = points.map((p) => `${p.x},${p.y}`).join(' ');
  return (
    <>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={couleurs.accent} stopOpacity={0.28} />
          <Stop offset="1" stopColor={couleurs.accent} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={`M${points[0].x},${bas} L${ligne} L${points.at(-1)!.x},${bas}Z`} fill={`url(#${id})`} />
      <LigneAnimee
        animatedProps={proprietes}
        points={ligne}
        fill="none"
        stroke={couleurs.accent}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeDasharray={`${longueur} ${longueur}`}
      />
    </>
  );
}

const dateCourte = (jour: string) => jour.split('-').reverse().join('/');
