export interface User {
  id: number;
  nom?: string;
  prenom?: string;
}

export enum TypeRec {
  PANNE = 'PANNE',
  ACCIDENTS = 'ACCIDENTS',
  UN_FEU = 'UN_FEU',
  AUTRE = 'AUTRE'
}

export enum StatutRec {
  ENATTENTE = 'ENATTENTE',
  ENCOURS = 'ENCOURS',
  TRAITEE = 'TRAITEE',
  REJETEE = 'REJETEE'
}

import { LigneDeProduction } from '../../models/ligne-de-production.model';
import { Machine } from '../../models/machine.model';

export interface Incident {
  id?: number;
  titre: string;
  description: string;
  prioriteDemande: boolean;
  type: TypeRec;
  statut: StatutRec;
  dateCreation?: string; // ISO string from backend
  operateur?: User;
  responsable?: User;

  // PANNE
  ligneProduction?: LigneDeProduction;
  machine?: Machine;

  // ACCIDENTS
  lieu?: string;
  nature?: string;
  interventionMedicale?: boolean;
  evacuationUrgence?: boolean;
  nbVictimes?: number;
  gravite?: string;

  // FEU
  zone?: string;
  causeProbable?: string;
  alarmeDeclenchee?: boolean;
  interventionPompiers?: boolean;
  arretProduction?: boolean;
  niveauDegats?: string;
}
