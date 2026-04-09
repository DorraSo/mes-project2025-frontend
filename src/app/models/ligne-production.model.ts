export interface LigneProduction {
  id: number;
  nom: string;
  description?: string;
  statut: 'ACTIVE' | 'INACTIVE' | 'EN_MAINTENANCE';
  capaciteProduction?: number;
  dateCreation: Date;
  derniereMaintenance?: Date;
}