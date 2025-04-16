export interface LigneDeProduction {
    id?: number;
    nom: string;
    description?: string;
    capacite?: number;
    statut?: string;
    equipements?: number[]; // IDs des équipements associés
}