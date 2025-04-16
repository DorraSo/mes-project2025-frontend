// reclamation.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReclamationService } from '../../services/reclamation.service';
import { FormsModule } from '@angular/forms';

interface Reclamation {
  id: number;
  description: string;
  prioriteDemande: boolean;
  type: string;
  statut: string;
  isDropdownVisible?: boolean;
}

@Component({
  selector: 'app-reclamation',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reclamation.component.html',
  styleUrls: ['./reclamation.component.css']
})
export class ReclamationComponent implements OnInit {
  reclamations: Reclamation[] = [];
  filteredReclamations: Reclamation[] = [];
  searchTerm: string = '';
  selectedType: string = '';
  selectedPriority: string = '';
  selectedStatus: string = '';

  constructor(private reclamationService: ReclamationService) {}

  statutLabels: { [key: string]: string } = {
    ENATTENTE: 'En attente',
    ENCOURS: 'En cours',
    TRAITEE: 'Traitée',
    REJETEE: 'Rejetée'
  };
  
  typeLabels: {[key:string]:string} = {
    PANNE: 'Panne',
    UN_FEU: 'Un feu',
    ACCIDENTS: 'Accident',
    AUTRE: 'Autre'
  };

  ngOnInit(): void {
    this.loadReclamations();
  }

  loadReclamations(): void {
    this.reclamationService.getReclamations().subscribe({
      next: (data) => {
        this.reclamations = data;
        this.applyFilters();
      },
      error: (error) => {
        console.error('Error fetching reclamations:', error);
      }
    });
  }

  // Toggle dropdown visibility
  toggleDropdown(reclamation: Reclamation): void {
    reclamation.isDropdownVisible = !reclamation.isDropdownVisible;
  }

  // Update the statut of the reclamation
  updateStatut(reclamation: Reclamation, newStatut: string): void {
    const updatedReclamation = {
      ...reclamation,
      statut: newStatut
    };

    this.reclamationService.updateReclamation(updatedReclamation).subscribe({
      next: (response: Reclamation) => {
        reclamation.statut = response.statut;
        reclamation.isDropdownVisible = false;
      },
      error: (error: any) => {
        console.error('Error updating reclamation statut', error);
      }
    });
  }

  // Filter methods
  applyFilters(): void {
    this.filteredReclamations = this.reclamations.filter(rec => {
      const matchesSearch = !this.searchTerm || 
        rec.description.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        this.typeLabels[rec.type].toLowerCase().includes(this.searchTerm.toLowerCase());
      
      const matchesType = !this.selectedType || rec.type === this.selectedType;
      
      const matchesPriority = !this.selectedPriority || 
        (this.selectedPriority === 'true' ? rec.prioriteDemande : !rec.prioriteDemande);
      
      const matchesStatus = !this.selectedStatus || rec.statut === this.selectedStatus;

      return matchesSearch && matchesType && matchesPriority && matchesStatus;
    });
  }

  // Reset filters
  resetFilters(): void {
    this.searchTerm = '';
    this.selectedType = '';
    this.selectedPriority = '';
    this.selectedStatus = '';
    this.applyFilters();
  }

  // Get unique types for filter
  get typeOptions(): string[] {
    return [...new Set(this.reclamations.map(rec => rec.type))];
  }

  // Get unique statuses for filter
  get statusOptions(): string[] {
    return [...new Set(this.reclamations.map(rec => rec.statut))];
  }
}
