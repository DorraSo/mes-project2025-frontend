import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrdreProductionService } from '../../services/ordre-production.service';
import { ProduitService } from '../../services/produit.service';
import { UserService } from '../../services/user.service';
import { Produit } from '../../models/produit.model';
import { User } from '../../services/user.service';

@Component({
  selector: 'app-ordre-production',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ordre-production.component.html',
  styleUrls: ['./ordre-production.component.css']
})
export class OrdreProductionComponent implements OnInit {
  public ordres: any[] = [];
  public filteredOrdres: any[] = [];
  public isLoading = false;
  public errorMessage: string | null = null;
  public produits: Produit[] = [];
  public responsables: User[] = [];

  // Form control
  public isFormVisible = false;
  public isEditing = false;
  public currentOrdre: any = {
    id: null,
    nom: '',
    produit: null,
    responsable: null,
    priorite: null,
    statut: 'NON_PLANIFIEE',
    dateCreation: new Date().toISOString().slice(0, 16),
    dateLivraisonExpectee: null,
    quantite: null
  };

  private generateOrdreNom(id: number): string {
    return `ORD-${id}`;
  }

  // Options de priorité et statut
  public prioriteOptions: string[] = [
    'HAUTE',
    'MOYENNE',
    'BASSE'
  ];

  public statutOptions: string[] = [
    'NON_PLANIFIEE',
    'EN_COURS',
    'TERMINEE',
    'ANNULEE'
  ];

  constructor(
    private ordreService: OrdreProductionService,
    private produitService: ProduitService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.loadOrdres();
    this.loadProduits();
    this.loadResponsables();
  }

  public loadProduits(): void {
    this.produitService.getAllProduits().subscribe({
      next: (produits) => {
        this.produits = produits;
      },
      error: (error) => {
        this.errorMessage = 'Erreur lors du chargement des produits';
        console.error('Erreur:', error);
      }
    });
  }

  public loadResponsables(): void {
    this.userService.getUsers().subscribe({
      next: (users) => {
        this.responsables = users.filter(user => user.role === 'responsable de production');
      },
      error: (error) => {
        this.errorMessage = 'Erreur lors du chargement des responsables';
        console.error('Erreur:', error);
      }
    });
  }

  public loadOrdres(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.ordreService.getOrdres().subscribe({
      next: (ordres) => {
        this.ordres = ordres;
        this.filteredOrdres = ordres;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des ordres:', error);
        this.errorMessage = 'Échec du chargement des ordres de production';
        this.isLoading = false;
      }
    });
  }

  public openForm(ordre: any = null): void {
    this.isFormVisible = true;
    if (ordre) {
      this.isEditing = true;
      this.currentOrdre = { 
        ...ordre,
        dateCreation: new Date(ordre.dateCreation).toISOString().slice(0, 16),
        dateLivraisonExpectee: ordre.dateLivraisonExpectee ? new Date(ordre.dateLivraisonExpectee).toISOString().slice(0, 16) : null
      };
    } else {
      this.isEditing = false;
      this.currentOrdre = {
        produit: null,
        responsable: null,
        statut: 'NON_PLANIFIEE',
        dateCreation: new Date().toISOString().slice(0, 16),
        dateLivraison: null,
        priorite: null,
        quantite: null
      };
    }
  }

  public closeForm(): void {
    this.isFormVisible = false;
  }

  public saveOrdre(): void {
    if (!this.validateForm()) {
      return;
    }

    if (this.isEditing) {
      this.ordreService.updateOrdre(this.currentOrdre.id, this.currentOrdre).subscribe({
        next: (updatedOrdre) => {
          const index = this.ordres.findIndex(ordre => ordre.id === updatedOrdre.id);
          if (index !== -1) {
            this.ordres[index] = { ...updatedOrdre };
            this.filteredOrdres = [...this.ordres];
          }
          this.closeForm();
          this.errorMessage = null;
        },
        error: (error) => {
          console.error('Erreur lors de la mise à jour:', error);
          this.errorMessage = error.error?.message || 'Échec de la mise à jour de l\'ordre de production';
        }
      });
    } else {
      const ordreToCreate = {
        ...this.currentOrdre,
        nom: 'ORD-TEMP' // Nom temporaire qui sera mis à jour après création
      };
      this.ordreService.createOrdre(ordreToCreate).subscribe({
        next: (newOrdre) => {
          // Mettre à jour l'ordre avec le nom généré
          const ordreWithName = {
            ...newOrdre,
            nom: this.generateOrdreNom(newOrdre.id)
          };
          this.ordreService.updateOrdre(newOrdre.id, ordreWithName).subscribe({
            next: (updatedOrdre) => {
              this.ordres = [...this.ordres, updatedOrdre];
              this.filteredOrdres = [...this.ordres];
            },
            error: (error) => {
              console.error('Erreur lors de la mise à jour du nom:', error);
            }
          });
          this.closeForm();
          this.errorMessage = null;
        },
        error: (error) => {
          console.error('Erreur lors de la création:', error);
          this.errorMessage = error.error?.message || 'Échec de la création de l\'ordre de production';
        }
      });
    }
  }

  private validateForm(): boolean {
    if (!this.currentOrdre.produit || !this.currentOrdre.responsable || !this.currentOrdre.priorite || !this.currentOrdre.dateLivraisonExpectee || !this.currentOrdre.quantite) {
      this.errorMessage = 'Tous les champs marqués d\'un astérisque sont obligatoires';
      return false;
    }
    return true;
  }

  public deleteOrdre(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet ordre de production ?')) {
      this.ordres = this.ordres.filter(ordre => ordre.id !== id);
      this.filteredOrdres = [...this.ordres];

      this.ordreService.deleteOrdre(id).subscribe({
        next: () => {
          // Déjà supprimé de la liste
        },
        error: (error) => {
          this.errorMessage = 'Échec de la suppression de l\'ordre de production: ' + error.message;
          this.loadOrdres(); // Recharger la liste en cas d'erreur
        }
      });
    }
  }
}