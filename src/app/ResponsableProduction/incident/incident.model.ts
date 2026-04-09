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
  ligneProduction?: string;
  machine?: string;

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
