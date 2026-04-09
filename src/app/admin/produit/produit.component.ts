
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProduitService } from '../../services/produit.service';

export interface Produit {
  id?: number;
  nom: string;
  description: string;
  reference:string;
}

@Component({
  selector: 'app-produit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './produit.component.html',
  styleUrl: './produit.component.css'
})
export class ProduitComponent implements OnInit {
  produits: Produit[] = [];
  showForm = false;
  isEditing = false;
  selectedProduit: Produit | null = null;
  
  constructor(private produitService: ProduitService) { }

  ngOnInit(): void {
    this.loadProduits();
  }

  loadProduits(): void {
    this.produitService.getAllProduits().subscribe({
      next: (produits) => this.produits = produits,
      error: (err) => console.error('Failed to load produits', err)
    });
  }

  openAddForm(): void {
    this.isEditing = false;
    this.selectedProduit = {
      nom: '',
      description: '',
      reference: ''
    };
    this.showForm = true;
  }

  openEditForm(produit: Produit): void {
    this.isEditing = true;
    this.selectedProduit = produit;
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.isEditing = false;
    this.selectedProduit = null;
  }

  saveProduit(produit: Produit): void {
    if (this.isEditing && this.selectedProduit) {
      this.produitService.updateProduit(produit).subscribe({
        next: (updatedProduit) => {
          const index = this.produits.findIndex(p => p.id === updatedProduit.id);
          if (index !== -1) {
            this.produits[index] = updatedProduit;
          }
          this.closeForm();
          this.loadProduits();
        },
        error: (err) => console.error('Failed to update produit', err)
      });
    } else {
      this.produitService.createProduit(produit).subscribe({
        next: (createdProduit) => {
          this.produits.push(createdProduit);
          this.closeForm();
          this.loadProduits();
        },
        error: (err) => console.error('Failed to create produit', err)
      });
    }
  }

  updateProduit(produit: Produit): void {
    this.produitService.updateProduit(produit).subscribe({
      next: (updatedProduit) => {
        const index = this.produits.findIndex(p => p.id === updatedProduit.id);
        if (index !== -1) {
          this.produits[index] = updatedProduit;
        }
      },
      error: (err) => console.error('Failed to update produit', err)
    });
  }

  deleteProduit(produit: Produit): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce produit?')) {
      this.produitService.deleteProduit(produit.id!).subscribe({
        next: () => this.produits = this.produits.filter(p => p.id !== produit.id),
        error: (err) => console.error('Failed to delete produit', err)
      });
    }
  }
}