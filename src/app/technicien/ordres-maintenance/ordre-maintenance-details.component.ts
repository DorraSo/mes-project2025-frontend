import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { OrdreDeMaintenance } from '../../models/ordre-maintenance.model';
import { OrdreMaintenanceService } from '../../services/ordre-maintenance.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { StatutRec, Incident } from '../../OperateurProduction/incident/incident.model';
import { IncidentService } from '../../OperateurProduction/incident/incident.service';

@Component({
  selector: 'app-ordre-maintenance-details',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDialogModule
  ],
  templateUrl: './ordre-maintenance-details.component.html',
  styleUrls: ['./ordre-maintenance-details.component.css']
})
export class OrdreMaintenanceDetailsComponent implements OnInit {
  ordre: OrdreDeMaintenance | null = null;
  isLoading = true;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private ordreMaintenanceService: OrdreMaintenanceService,
    private incidentService: IncidentService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadOrderDetails();
  }

  private loadOrderDetails(): void {
    const ordreParam = this.route.snapshot.queryParamMap.get('ordre');
    if (ordreParam) {
      try {
        this.ordre = JSON.parse(ordreParam);
        // If we have an ID, fetch the latest data from the server
        if (this.ordre?.id) {
          this.ordreMaintenanceService.getOrdreById(this.ordre.id).subscribe({
            next: (latestOrdre) => {
              this.ordre = latestOrdre;
              this.isLoading = false;
            },
            error: (error) => {
              console.error('Error fetching latest order data:', error);
              this.isLoading = false;
            }
          });
        } else {
          this.isLoading = false;
        }
      } catch (error) {
        console.error('Error parsing order data:', error);
        this.showError('Erreur lors du chargement des détails');
        this.isLoading = false;
      }
    } else {
      this.showError('Aucun ordre spécifié');
      this.isLoading = false;
    }
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }

  private updateOrderStatus(status: string): void {
    if (!this.ordre?.id) {
      this.showError('ID de l\'ordre non disponible');
      return;
    }

    const orderId = this.ordre.id;
    console.log('=== DEBUG ORDER UPDATE ===');
    console.log('1. Current order:', JSON.stringify(this.ordre, null, 2));
    console.log('2. Current panne:', JSON.stringify(this.ordre.panne, null, 2));
    console.log('3. Updating order status to:', status);

    // First update the order status
    const updatedOrdre: OrdreDeMaintenance = {
      id: orderId,
      dateDebutEstime: this.ordre.dateDebutEstime,
      dateFinEstime: this.ordre.dateFinEstime,
      dateDebut: this.ordre.dateDebut,
      dateFin: this.ordre.dateFin,
      priorite: this.ordre.priorite,
      commentaire: this.ordre.commentaire,
      statut: status,
      panne: this.ordre.panne,
      techniciens: this.ordre.techniciens
    };

    // Update dates based on status
    const now = new Date().toISOString();
    switch (status) {
      case 'EN_COURS':
        // Only set dateDebut if it's not already set (for start action)
        if (!updatedOrdre.dateDebut) {
          updatedOrdre.dateDebut = now;
        }
        break;
      case 'TERMINE':
        updatedOrdre.dateFin = now;
        break;
    }

    console.log('4. Updated order data:', JSON.stringify(updatedOrdre, null, 2));

    // Update the local order immediately
    this.ordre = updatedOrdre;

    const statusMessage = {
      'EN_COURS': 'démarré',
      'EN_PAUSE': 'mis en pause',
      'TERMINE': 'terminé'
    }[status] || 'mis à jour';

    // Show success message immediately
    this.snackBar.open(`Ordre ${statusMessage} avec succès`, 'Fermer', {
      duration: 3000
    });

    // Update both the order and the incident status
    this.ordreMaintenanceService.updateOrdre(orderId, updatedOrdre).subscribe({
      next: (response) => {
        console.log('5. Order updated successfully:', JSON.stringify(response, null, 2));
        this.ordre = response;

        // If there's a panne, update its status
        if (this.ordre.panne?.id) {
          const updatedPanne: Incident = {
            ...this.ordre.panne,
            statut: this.getIncidentStatus(status)
          };
          console.log('6. Updating panne status:', JSON.stringify(updatedPanne, null, 2));
          
          this.incidentService.updateIncident(updatedPanne).subscribe({
            next: (panneResponse) => {
              console.log('7. Panne updated successfully:', JSON.stringify(panneResponse, null, 2));
              // Update the order's panne with the response
              if (this.ordre) {
                this.ordre.panne = panneResponse;
              }
              // Update the URL with the new order data
              this.router.navigate([], {
                relativeTo: this.route,
                queryParams: { ordre: JSON.stringify(this.ordre) },
                replaceUrl: true
              });
            },
            error: (error) => {
              console.error('8. Error updating panne:', error);
              this.showError('Erreur lors de la mise à jour du statut de la panne');
            }
          });
        } else {
          // If no panne, just update the URL
          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { ordre: JSON.stringify(this.ordre) },
            replaceUrl: true
          });
        }
      },
      error: (error: Error) => {
        console.error('9. Error updating order:', error);
        // If the API call fails, revert the change
        this.loadOrderDetails();
        this.showError(error.message || 'Erreur lors de la mise à jour du statut de l\'ordre');
      }
    });
  }

  private getIncidentStatus(orderStatus: string): StatutRec {
    console.log('10. Mapping order status to incident status:', orderStatus);
    const incidentStatus = (() => {
      switch (orderStatus) {
        case 'EN_COURS':
          return StatutRec.ENCOURS;
        case 'EN_PAUSE':
          return StatutRec.ENCOURS;
        case 'TERMINE':
          return StatutRec.TRAITEE;
        default:
          return StatutRec.ENATTENTE;
      }
    })();
    console.log('11. Mapped incident status:', incidentStatus);
    return incidentStatus;
  }

  startOrder(): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Démarrer l\'ordre',
        message: 'Êtes-vous sûr de vouloir démarrer cet ordre de maintenance ?',
        confirmText: 'Démarrer',
        cancelText: 'Annuler'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.updateOrderStatus('EN_COURS');
      }
    });
  }

  pauseOrder(): void {
    this.updateOrderStatus('EN_PAUSE');
  }

  resumeOrder(): void {
    this.updateOrderStatus('EN_COURS');
  }

  endOrder(): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        title: 'Terminer l\'ordre',
        message: 'Êtes-vous sûr de vouloir terminer cet ordre de maintenance ?',
        confirmText: 'Terminer',
        cancelText: 'Annuler'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.updateOrderStatus('TERMINE');
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/Technicien/ordres-maintenance']);
  }
} 