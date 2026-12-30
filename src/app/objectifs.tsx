import { router } from 'expo-router';
import { useState } from 'react';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Champ, Choix, Ligne, Titre } from '@/components/ui';
import { ecrireReglagesNutrition, lireReglagesNutrition, type ReglagesNutrition } from '@/db/nutrition';
import type { Db } from '@/db/types';
import { dernierPoids } from '@/db/corps';
import { ecrireNombre, lireNombre } from '@/domaine/nombres';
import { activites, buts, calculerObjectifs, contenants, type Contenances, type Profil } from '@/domaine/nutrition';
import { useDonnees } from '@/hooks/useDonnees';
import { ChampsMacros, nombreInvalide, saisieInvalide, versMacros, versSaisie } from '@/nutrition/ChampsMacros';

const options = <T extends string>(o: Record<T, string>) => (Object.entries(o) as [T, string][]).map(([valeur, libelle]) => ({ valeur, libelle }));
const lire = async (db: Db) => ({ reglages: await lireReglagesNutrition(db), poids: await dernierPoids(db) });

export default function EcranObjectifs() {
  const { donnees, agir } = useDonnees(lire);
  if (!donnees) return <Ecran>{null}</Ecran>;
  return (
    <Formulaire
      initial={donnees.reglages}
      poidsActuel={donnees.poids}
      enregistrer={(r) =>
        agir(async (db) => {
          await ecrireReglagesNutrition(db, r);
          router.back();
        })
      }
    />
  );
}

function Formulaire({
  initial,
  poidsActuel,
  enregistrer,
}: {
  initial: ReglagesNutrition;
  poidsActuel: number | null;
  enregistrer: (r: ReglagesNutrition) => void;
}) {
  const p = initial.profil;
  const [sexe, setSexe] = useState<Profil['sexe'] | null>(p?.sexe ?? null);
  const [activite, setActivite] = useState<Profil['activite']>(p?.activite ?? 'moyenne');
  const [but, setBut] = useState<Profil['but']>(p?.but ?? 'maintien');
  const [age, setAge] = useState(ecrireNombre(p?.age));
  const [taille, setTaille] = useState(ecrireNombre(p?.taille_cm));
  const [poids, setPoids] = useState(ecrireNombre(poidsActuel ?? p?.poids_kg));
  const [objectifs, setObjectifs] = useState(versSaisie(initial.objectifs));
  const [eau, setEau] = useState(ecrireNombre(initial.objectifs.eau_ml));
  const [eaux, setEaux] = useState(contenants.map((c) => String(initial.contenances[c.cle])));
  const [quota, setQuota] = useState(initial.quotaCheat);
  const [message, setMessage] = useState('');

  const [a, t, k] = [lireNombre(age), lireNombre(taille), lireNombre(poids)];
  const profil: Profil | null = sexe && a && t && k ? { sexe, age: a, taille_cm: t, poids_kg: k, activite, but } : null;

  const calculer = () => {
    const o = calculerObjectifs(profil!);
    if (!o) return setMessage('Ce calcul est prévu pour les adultes, avec une taille en cm et un poids en kg. Tu peux saisir tes objectifs à la main.');
    setObjectifs(versSaisie(o));
    setEau(ecrireNombre(o.eau_ml));
    setMessage('Objectifs calculés plus bas. Ajuste-les si tu veux, puis enregistre.');
  };

  return (
    <Ecran>
      <Titre>Mon profil</Titre>
      <Choix
        options={[
          { valeur: 'homme', libelle: 'Homme' },
          { valeur: 'femme', libelle: 'Femme' },
        ]}
        choisis={sexe ? [sexe] : []}
        onChoix={setSexe}
      />
      <Ligne>
        <Champ libelle="Âge" keyboardType="decimal-pad" value={age} onChangeText={setAge} />
        <Champ libelle="Taille (cm)" keyboardType="decimal-pad" value={taille} onChangeText={setTaille} />
        <Champ libelle="Poids (kg)" keyboardType="decimal-pad" value={poids} onChangeText={setPoids} />
      </Ligne>
      <Choix options={options(activites)} choisis={[activite]} onChoix={setActivite} />
      <Choix options={options(buts)} choisis={[but]} onChoix={setBut} />
      <Bouton titre="Calculer mes objectifs" variante="secondaire" desactive={!profil} onPress={calculer} />
      {message !== '' && <Texte>{message}</Texte>}

      <Titre>Mes objectifs du jour</Titre>
      <ChampsMacros saisie={objectifs} onSaisie={setObjectifs} />
      <Champ libelle="Eau (ml)" keyboardType="decimal-pad" value={eau} onChangeText={setEau} />
      <Texte>Ce sont des estimations de départ, pas un avis médical. Laisse vide ce que tu ne suis pas.</Texte>

      <Titre>Mes contenants d’eau (ml)</Titre>
      <Ligne>
        {eaux.map((b, i) => (
          <Champ
            key={i}
            libelle={contenants[i].nom}
            keyboardType="decimal-pad"
            value={b}
            onChangeText={(v) => setEaux(eaux.map((x, j) => (i === j ? v : x)))}
          />
        ))}
      </Ligne>

      <Titre>Cheat meals par semaine</Titre>
      <Choix options={[0, 1, 2, 3].map((n) => ({ valeur: n, libelle: String(n) }))} choisis={[quota]} onChoix={setQuota} />

      <Bouton
        titre="Enregistrer"
        desactive={saisieInvalide(objectifs) || nombreInvalide(eau) || eaux.some((b) => !lireNombre(b))}
        onPress={() =>
          enregistrer({
            profil: profil ?? initial.profil,
            objectifs: { ...versMacros(objectifs), eau_ml: lireNombre(eau) },
            contenances: Object.fromEntries(contenants.map((c, i) => [c.cle, Math.round(lireNombre(eaux[i])!)])) as Contenances,
            quotaCheat: quota,
          })
        }
      />
    </Ecran>
  );
}
