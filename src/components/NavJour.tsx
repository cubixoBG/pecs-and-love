import { Bouton, Ligne } from '@/components/ui';
import { ajouterJours, ecrireJour, jourLocal } from '@/domaine/dates';

/** Choix d'un jour passé ou d'aujourd'hui. */
export function NavJour({ jour, onJour }: { jour: string; onJour: (jour: string) => void }) {
  const aujourdhui = jourLocal(new Date());
  return (
    <Ligne>
      <Bouton icone="gauche" libelle="Jour précédent" variante="secondaire" onPress={() => onJour(ajouterJours(jour, -1))} />
      <Bouton titre={jour === aujourdhui ? 'Aujourd’hui' : ecrireJour(jour)} variante="secondaire" onPress={() => onJour(aujourdhui)} />
      <Bouton
        icone="droite"
        libelle="Jour suivant"
        variante="secondaire"
        desactive={jour >= aujourdhui}
        onPress={() => onJour(ajouterJours(jour, 1))}
      />
    </Ligne>
  );
}
