import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { OrdreDeMaintenance } from '../../models/ordre-maintenance.model';
import { OrdreMaintenanceService } from '../../services/ordre-maintenance.service';
import { User } from '../../models/user.model';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { StatutRec, Incident } from '../../OperateurProduction/incident/incident.model';
import { IncidentService } from '../../OperateurProduction/incident/incident.service';

@Component({
  selector: 'app-ordres-maintenance',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatDialogModule,
    MatSnackBarModule
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div class="header-content">
          <div class="header-icon-wrapper">
            <mat-icon class="header-icon">build</mat-icon>
          </div>
          <div class="header-text">
            <div class="header-title-row">
              <h2 class="header-title">Mes Ordres de Maintenance</h2>
              <div class="header-spacer"></div>
              <span class="header-subtitle">Gérez vos ordres de maintenance</span>
            </div>
          </div>
        </div>
      </div>

      <div class="page-content">
        <!-- Loading State -->
        <div *ngIf="isLoading" class="loading-state">
          <mat-spinner diameter="40"></mat-spinner>
          <span>Chargement...</span>
        </div>

        <!-- No Orders Message -->
        <div *ngIf="!isLoading && ordres.length === 0" class="no-orders">
          <mat-icon>info</mat-icon>
          <span>Aucun ordre de maintenance assigné</span>
        </div>

        <!-- Orders List -->
        <div *ngIf="!isLoading && ordres.length > 0" class="orders-grid">
          <mat-card *ngFor="let ordre of ordres" class="order-card">
            <mat-card-header>
              <div class="card-header-content">
                <div class="order-title">
                  <mat-icon>warning</mat-icon>
                  <span>{{ ordre.panne?.titre || 'Incident sans titre' }}</span>
                </div>
                <div class="badges">
                  <span class="status-badge" [ngClass]="ordre.statut.toLowerCase()">
                    {{ ordre.statut }}
                  </span>
                  <span class="priority-badge" [ngClass]="ordre.priorite.toLowerCase()">
                    <mat-icon>flag</mat-icon>
                    {{ ordre.priorite }}
                  </span>
                </div>
              </div>
            </mat-card-header>

            <mat-card-content>
              <div class="order-details">
                <div class="detail-row">
                  <div class="detail-item">
                    <mat-icon>event</mat-icon>
                    <span>{{ ordre.dateDebutEstime | date:'dd/MM/yyyy HH:mm' }}</span>
                  </div>
                  <div class="detail-item">
                    <mat-icon>event_available</mat-icon>
                    <span>{{ ordre.dateFinEstime | date:'dd/MM/yyyy HH:mm' }}</span>
                  </div>
                </div>
                <div class="detail-row">
                  <div class="detail-item" *ngIf="ordre.panne?.ligneDeProduction">
                    <mat-icon>factory</mat-icon>
                    <span>{{ ordre.panne.ligneDeProduction.nom }}</span>
                  </div>
                  <div class="detail-item" *ngIf="ordre.panne?.machine">
                    <mat-icon>precision_manufacturing</mat-icon>
                    <span>{{ ordre.panne.machine.nom }}</span>
                  </div>
                </div>
                <div class="detail-item description" *ngIf="ordre.panne">
                  <mat-icon>warning</mat-icon>
                  <span>{{ ordre.panne.description }}</span>
                </div>
              </div>
            </mat-card-content>

            <mat-card-actions>
              <div class="card-actions">
                <div class="control-buttons">
                  <!-- Only show Start button for NOUVEAU status -->
                  <button mat-raised-button color="primary" 
                          *ngIf="ordre.statut === 'NOUVEAU'"
                          (click)="startOrder(ordre)">
                    <mat-icon>play_arrow</mat-icon>
                    Démarrer
                  </button>
                  
                  <!-- Show Pause and End buttons for EN_COURS status -->
                  <ng-container *ngIf="ordre.statut === 'EN_COURS'">
                    <button mat-raised-button color="accent" 
                            (click)="pauseOrder(ordre)">
                      <mat-icon>pause</mat-icon>
                      Mettre en pause
                    </button>
                    <button mat-raised-button color="warn" 
                            (click)="endOrder(ordre)">
                      <mat-icon>stop</mat-icon>
                      Terminer
                    </button>
                  </ng-container>
                  
                  <!-- Show Resume and End buttons for EN_PAUSE status -->
                  <ng-container *ngIf="ordre.statut === 'EN_PAUSE'">
                    <button mat-raised-button color="primary" 
                            (click)="resumeOrder(ordre)">
                      <mat-icon>play_arrow</mat-icon>
                      Reprendre
                    </button>
                    <button mat-raised-button color="warn" 
                            (click)="endOrder(ordre)">
                      <mat-icon>stop</mat-icon>
                      Terminer
                    </button>
                  </ng-container>
                </div>
                <button mat-button color="primary" (click)="viewDetails(ordre)">
                  <mat-icon>visibility</mat-icon>
                  Voir détails
                </button>
              </div>
            </mat-card-actions>
          </mat-card>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-container {
      padding: 20px;
      max-width: 1200px;
      margin: 0 auto;
    }

    .page-header {
      margin-bottom: 24px;
      background: white;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .header-content {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .header-icon-wrapper {
      background: #e3f2fd;
      border-radius: 50%;
      width: 48px;
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .header-icon {
      font-size: 24px;
      width: 24px;
      height: 24px;
      color: #1976d2;
    }

    .header-text {
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    .header-title-row {
      display: flex;
      align-items: center;
      width: 100%;
    }

    .header-title {
      margin: 0;
      font-size: 24px;
      font-weight: 500;
      color: #333;
    }

    .header-spacer {
      flex: 1;
    }

    .header-subtitle {
      color: #666;
      font-size: 14px;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 40px;
    }

    .no-orders {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 40px;
      color: #666;
    }

    .orders-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 16px;
    }

    .order-card {
      height: 100%;
      display: flex;
      flex-direction: column;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .order-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(0,0,0,0.15);
    }

    .card-header-content {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
    }

    .order-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
      font-weight: 500;
      color: #333;
    }

    .order-title mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
      color: #f57c00;
    }

    .badges {
      display: flex;
      gap: 8px;
    }

    .status-badge {
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;
      text-transform: uppercase;
    }

    .status-badge.nouveau {
      background: #e3f2fd;
      color: #1976d2;
    }

    .status-badge.en_cours {
      background: #fff3e0;
      color: #f57c00;
    }

    .status-badge.en_pause {
      background: #e8f5e9;
      color: #2e7d32;
    }

    .status-badge.termine {
      background: #e8f5e9;
      color: #2e7d32;
    }

    .priority-badge {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 500;
      text-transform: uppercase;
    }

    .priority-badge.haute {
      color: #f44336;
    }

    .priority-badge.moyenne {
      color: #ff9800;
    }

    .priority-badge.basse {
      color: #4caf50;
    }

    .priority-badge mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }

    .order-details {
      padding: 0 16px;
    }

    .detail-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .detail-item {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #666;
      font-size: 13px;
    }

    .detail-item.description {
      margin-top: 8px;
      color: #333;
      font-size: 13px;
      line-height: 1.4;
    }

    .detail-item mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: #666;
    }

    .card-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 8px 16px 16px;
    }

    .control-buttons {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .control-buttons button {
      flex: 1;
      min-width: 120px;
    }

    mat-card-actions button {
      width: 100%;
      justify-content: center;
    }
  `]
})
export class OrdresMaintenanceComponent implements OnInit {
  ordres: OrdreDeMaintenance[] = [];
  isLoading = true;
  currentUser: User | null = null;

  constructor(
    private ordreMaintenanceService: OrdreMaintenanceService,
    private incidentService: IncidentService,
    private router: Router,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {
    // Get current user from localStorage
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      this.currentUser = JSON.parse(userStr);
    }
  }

  ngOnInit(): void {
    if (this.currentUser?.id) {
      this.loadOrders();
    } else {
      this.isLoading = false;
      // Handle case where user is not logged in
      this.router.navigate(['/login']);
    }
  }

  private loadOrders(): void {
    if (!this.currentUser?.id) {
      console.error('No user ID available');
      return;
    }
    this.isLoading = true;
    this.ordreMaintenanceService.getOrdresByTechnicien(this.currentUser.id).subscribe({
      next: (ordres: OrdreDeMaintenance[]) => {
        this.ordres = ordres;
        this.isLoading = false;
      },
      error: (error: Error) => {
        console.error('Error loading orders:', error);
        this.isLoading = false;
      }
    });
  }

  viewDetails(ordre: OrdreDeMaintenance): void {
    this.router.navigate(['/Technicien/ordres-maintenance/details'], {
      queryParams: { ordre: JSON.stringify(ordre) }
    });
  }

  startOrder(ordre: OrdreDeMaintenance): void {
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
        this.updateOrderStatus(ordre, 'EN_COURS');
      }
    });
  }

  pauseOrder(ordre: OrdreDeMaintenance): void {
    this.updateOrderStatus(ordre, 'EN_PAUSE');
  }

  resumeOrder(ordre: OrdreDeMaintenance): void {
    this.updateOrderStatus(ordre, 'EN_COURS');
  }

  endOrder(ordre: OrdreDeMaintenance): void {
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
        this.updateOrderStatus(ordre, 'TERMINE');
      }
    });
  }

  private updateOrderStatus(ordre: OrdreDeMaintenance, status: string): void {
    if (!ordre.id) {
      this.showError('ID de l\'ordre non disponible');
      return;
    }

    console.log('=== DEBUG ORDER UPDATE ===');
    console.log('1. Current order:', JSON.stringify(ordre, null, 2));
    console.log('2. Current panne:', JSON.stringify(ordre.panne, null, 2));
    console.log('3. Updating order status to:', status);

    // First update the order status
    const updatedOrdre: OrdreDeMaintenance = {
      id: ordre.id,
      dateDebutEstime: ordre.dateDebutEstime,
      dateFinEstime: ordre.dateFinEstime,
      dateDebut: ordre.dateDebut,
      dateFin: ordre.dateFin,
      priorite: ordre.priorite,
      commentaire: ordre.commentaire,
      statut: status,
      panne: ordre.panne,
      techniciens: ordre.techniciens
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

    // Update the order in the list immediately
    const index = this.ordres.findIndex(o => o.id === ordre.id);
    if (index !== -1) {
      this.ordres[index] = updatedOrdre;
    }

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
    this.ordreMaintenanceService.updateOrdre(ordre.id, updatedOrdre).subscribe({
      next: (response) => {
        console.log('5. Order updated successfully:', JSON.stringify(response, null, 2));
        if (index !== -1) {
          this.ordres[index] = response;
        }

        // If there's a panne, update its status
        if (response.panne?.id) {
          const updatedPanne: Incident = {
            ...response.panne,
            statut: this.getIncidentStatus(status)
          };
          console.log('6. Updating panne status:', JSON.stringify(updatedPanne, null, 2));
          
          this.incidentService.updateIncident(updatedPanne).subscribe({
            next: (panneResponse) => {
              console.log('7. Panne updated successfully:', JSON.stringify(panneResponse, null, 2));
              // Update the order's panne with the response
              if (index !== -1) {
                this.ordres[index].panne = panneResponse;
              }
            },
            error: (error) => {
              console.error('8. Error updating panne:', error);
              this.showError('Erreur lors de la mise à jour du statut de la panne');
            }
          });
        }
      },
      error: (error: Error) => {
        console.error('9. Error updating order:', error);
        // If the API call fails, revert the change
        if (index !== -1) {
          this.ordres[index] = ordre;
        }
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

  private showError(message: string): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }
} 