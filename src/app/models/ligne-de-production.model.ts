export enum StatutLP {
    EN_PRODUCTION = 'EN_PRODUCTION',
    ARRETEE = 'ARRETEE',
    EN_ATTENTE = 'EN_ATTENTE',
    EN_PANNE = 'EN_PANNE',
    EN_MAINTENANCE = 'EN_MAINTENANCE'
}

export interface LigneDeProduction {
    id?: number;
    nom: string;
    description: string;
    statut: StatutLP;
    dateMiseService: Date;
}