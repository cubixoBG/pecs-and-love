import { useState } from 'react';

import { Texte } from '@/components/Ecran';
import { Bouton, Carte, Champ, Choix, Ligne, Titre } from '@/components/ui';
import { ajouterComplement, basculerComplement, retirerComplement, type Complement } from '@/db/corps';
import type { Db } from '@/db/types';
import { alerteErreur } from '@/hooks/useDonnees';
import { synchroniserRappels } from '@/rappels/rappels';

export function CarteComplements({
  jour,
  complements,
  detail = false,
  agir,
}: {
  jour: string;
  complements: Complement[];
  /** Ajoute la gestion de la liste. */
  detail?: boolean;
  agir: (action: (db: Db) => Promise<unknown>) => void;
}) {
  const [nom, setNom] = useState('');
  const [gerer, setGerer] = useState(false);
  // Le rappel suit la liste : il cite ce qui reste, et se tait quand tout est pris.
  const changer = (action: (db: Db) => Promise<unknown>) =>
    agir(async (db) => {
      await action(db);
      synchroniserRappels(db).catch(alerteErreur);
    });
  const pris = complements.filter((c) => c.pris);
  return (
    <Carte>
      <Titre>
        Compléments{complements.length > 0 ? ` : ${pris.length} / ${complements.length}` : ''}
      </Titre>
      {complements.length > 0 && (
        <Choix
          options={complements.map((c) => ({ valeur: c.id, libelle: c.nom, icone: c.pris ? 'coche' : 'pilule' }))}
          choisis={pris.map((c) => c.id)}
          onChoix={(id) => changer((db) => basculerComplement(db, complements.find((c) => c.id === id)!, jour))}
        />
      )}
      {detail && !gerer && <Bouton titre="Gérer ma liste" variante="secondaire" onPress={() => setGerer(true)} />}
      {detail && gerer && (
        <>
          <Ligne>
            <Champ libelle="Nouveau complément" placeholder="Ex. Créatine" value={nom} onChangeText={setNom} />
            <Bouton
              titre="Ajouter"
              desactive={!nom.trim()}
              onPress={() => {
                changer((db) => ajouterComplement(db, nom.trim()));
                setNom('');
              }}
            />
          </Ligne>
          {complements.map((c) => (
            <Ligne key={c.id}>
              <Texte>{c.nom}</Texte>
              <Bouton titre="Retirer" libelle={`Retirer ${c.nom}`} variante="danger" onPress={() => changer((db) => retirerComplement(db, c.id))} />
            </Ligne>
          ))}
          <Bouton titre="Fini" variante="secondaire" onPress={() => setGerer(false)} />
        </>
      )}
    </Carte>
  );
}
