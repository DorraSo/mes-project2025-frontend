import { LigneDeProduction } from './ligne-de-production.model';

export interface Machine {
    id?: number;
    nom: string;
    role: string;
    modele: string;
    marque: string;
    numDeSerie: string;
    ordre: number;
    ligneDeProduction?: LigneDeProduction;
}