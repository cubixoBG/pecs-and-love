import { Champ, Ligne } from '@/components/ui';
import { ecrireNombre, lireNombre } from '@/domaine/nombres';
import { clesMacros, macros, uniteMacro, type Macro, type Macros } from '@/domaine/nutrition';

export type SaisieMacros = Record<Macro, string>;

export const versSaisie = (m: Macros): SaisieMacros => ({
  kcal: ecrireNombre(m.kcal),
  proteines: ecrireNombre(m.proteines),
  glucides: ecrireNombre(m.glucides),
  lipides: ecrireNombre(m.lipides),
});

export const versMacros = (s: SaisieMacros): Macros => ({
  kcal: lireNombre(s.kcal),
  proteines: lireNombre(s.proteines),
  glucides: lireNombre(s.glucides),
  lipides: lireNombre(s.lipides),
});

/** Vide est accepté, du texte illisible non. */
export const nombreInvalide = (t: string) => t.trim() !== '' && lireNombre(t) === null;
export const saisieInvalide = (s: SaisieMacros) => clesMacros.some((m) => nombreInvalide(s[m]));

export function ChampsMacros({ saisie, onSaisie }: { saisie: SaisieMacros; onSaisie: (s: SaisieMacros) => void }) {
  return (
    <>
      {[clesMacros.slice(0, 2), clesMacros.slice(2)].map((paire) => (
        <Ligne key={paire[0]}>
          {paire.map((m) => (
            <Champ
              key={m}
              libelle={`${macros[m]} (${uniteMacro(m)})`}
              keyboardType="decimal-pad"
              value={saisie[m]}
              onChangeText={(t) => onSaisie({ ...saisie, [m]: t })}
            />
          ))}
        </Ligne>
      ))}
    </>
  );
}
