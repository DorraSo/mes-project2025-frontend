export interface OrdreDeMaintenance {
  id?: number;
  panne: any; // Should be replaced with Panne type if available
  techniciens: any[]; // Should be replaced with User[] if available
  dateDebutEstime: string;
  dateFinEstime: string;
  dateDebut?: string;
  dateFin?: string;
  statut: string;
  dateCreation?: string;
  priorite: string;
  commentaire?: string;
}
