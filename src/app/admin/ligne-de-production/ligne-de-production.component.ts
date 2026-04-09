import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LigneDeProductionService } from '../../services/ligne-de-production.service';
import { LigneDeProduction, StatutLP } from '../../models/ligne-de-production.model';

@Component({
  selector: 'app-ligne-de-production',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ligne-de-production.component.html',
  styleUrl: './ligne-de-production.component.css'
})
export class LigneDeProductionComponent implements OnInit {
  lignesDeProduction: LigneDeProduction[] = [];
  showForm = false;
  isEditing = false;
  selectedLigne: LigneDeProduction | null = null;
  statutsLP = Object.values(StatutLP);
  
  constructor(private ligneDeProductionService: LigneDeProductionService) { }

  ngOnInit(): void {
    this.loadLignesDeProduction();
  }

  loadLignesDeProduction(): void {
    this.ligneDeProductionService.getAllLignesDeProduction().subscribe({
      next: (lignes) => this.lignesDeProduction = lignes,
      error: (err) => console.error('Failed to load lignes de production', err)
    });
  }

  openAddForm(): void {
    this.isEditing = false;
    this.selectedLigne = {
      nom: '',
      description: '',
      statut: StatutLP.ARRETEE,
      dateMiseService: new Date()
    };
    this.showForm = true;
  }

  openEditForm(ligne: LigneDeProduction): void {
    this.isEditing = true;
    this.selectedLigne = {...ligne};
    if (ligne.dateMiseService && typeof ligne.dateMiseService === 'string') {
      this.selectedLigne.dateMiseService = new Date(ligne.dateMiseService);
    }
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.isEditing = false;
    this.selectedLigne = null;
  }

  saveLigneDeProduction(): void {
    if (!this.selectedLigne) return;
    
    if (this.isEditing && this.selectedLigne.id) {
      this.ligneDeProductionService.updateLigneDeProduction(this.selectedLigne).subscribe({
        next: (updatedLigne) => {
          const index = this.lignesDeProduction.findIndex(l => l.id === updatedLigne.id);
          if (index !== -1) {
            this.lignesDeProduction[index] = updatedLigne;
          }
          this.closeForm();
          this.loadLignesDeProduction();
        },
        error: (err) => console.error('Failed to update ligne de production', err)
      });
    } else {
      this.ligneDeProductionService.createLigneDeProduction(this.selectedLigne).subscribe({
        next: (createdLigne) => {
          this.lignesDeProduction.push(createdLigne);
          this.closeForm();
          this.loadLignesDeProduction();
        },
        error: (err) => console.error('Failed to create ligne de production', err)
      });
    }
  }

  deleteLigneDeProduction(ligne: LigneDeProduction): void {
    if (!ligne.id) return;
    
    if (confirm('Êtes-vous sûr de vouloir supprimer cette ligne de production?')) {
      this.ligneDeProductionService.deleteLigneDeProduction(ligne.id).subscribe({
        next: () => {
          this.lignesDeProduction = this.lignesDeProduction.filter(l => l.id !== ligne.id);
        },
        error: (err) => console.error('Failed to delete ligne de production', err)
      });
    }
  }
}