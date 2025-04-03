// reclamation.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common'; // Import CommonModule

interface Reclamation {
  id: number;
  description: string;
  priorite: boolean;
  type: string;
  statut: string; // Statut represents if the reclamation is handled or not
}

@Component({
  selector: 'app-reclamation',
  standalone: true, // Make it a standalone component
  imports: [CommonModule], // Import CommonModule
  templateUrl: './reclamation.component.html',
  styleUrls: ['./reclamation.component.css']
})
export class ReclamationComponent {
  reclamations: Reclamation[] = [
    { id: 1, description: 'Panne', priorite: true, type: 'Technique', statut: 'En attente' },
    { id: 2, description: 'Repture en stock', priorite: false, type: 'Financier', statut: 'Traitée' },
    { id: 3, description: 'Bug dans l\'application', priorite: true, type: 'Logiciel', statut: 'En cours' }
  ];
}
