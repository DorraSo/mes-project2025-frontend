import { Component, OnInit, ViewChild } from '@angular/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { FormsModule, NgForm } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { OrdreDeMaintenance } from '../../models/ordre-maintenance.model';
import { User } from '../../models/user.model';
import { UserService } from '../../services/user.service';
import { OrdreMaintenanceService } from '../../services/ordre-maintenance.service';
import { Incident } from './incident.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { OrdreMaintenanceDialogComponent } from './ordre-maintenance-dialog.component';

@Component({
  selector: 'app-ordre-maintenance',
  templateUrl: './ordre-maintenance.component.html',
  styleUrls: ['./ordre-maintenance.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatSelectModule,
    MatProgressSpinnerModule
  ]
})
export class OrdreMaintenanceComponent implements OnInit {
  @ViewChild('maintenanceForm') maintenanceForm!: NgForm;
  ordre: OrdreDeMaintenance;
  minDate: Date;
  techniciens: User[] = [];
  panne: Incident | null = null;
  existingOrdre: OrdreDeMaintenance | null = null;
  isLoading = true;
  
  // Time selection properties
  hours: string[] = Array.from({length: 24}, (_, i) => String(i).padStart(2, '0'));
  minutes: string[] = Array.from({length: 12}, (_, i) => String(i * 5).padStart(2, '0'));
  selectedHeureDebut: string = '00';
  selectedMinuteDebut: string = '00';
  selectedHeureFin: string = '00';
  selectedMinuteFin: string = '00';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private ordreMaintenanceService: OrdreMaintenanceService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    this.minDate = new Date();
    const now = new Date();
    // Round minutes to nearest 5 minutes
    now.setMinutes(Math.round(now.getMinutes() / 5) * 5);
    
    this.ordre = {
      id: undefined,
      panne: null,
      techniciens: [],
      dateDebutEstime: this.formatDateTime(now),
      dateFinEstime: this.formatDateTime(now),
      statut: 'NOUVEAU',
      priorite: '',
      commentaire: ''
    };
    // Initialize time fields with current time
    this.selectedHeureDebut = String(now.getHours()).padStart(2, '0');
    this.selectedMinuteDebut = String(Math.round(now.getMinutes() / 5) * 5).padStart(2, '0');
    this.selectedHeureFin = this.selectedHeureDebut;
    this.selectedMinuteFin = this.selectedMinuteDebut;
  }

  private formatTime(hour: string, minute: string): string {
    return `${hour}:${minute}`;
  }

  private formatDateTime(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}:00`;
  }

  private combineDateAndTime(date: Date, hour: string, minute: string): string {
    const newDate = new Date(date);
    newDate.setHours(parseInt(hour), parseInt(minute), 0, 0);
    return this.formatDateTime(newDate);
  }

  ngOnInit(): void {
    // Get the incident data from router state
    this.route.queryParams.subscribe(params => {
      if (params['incident']) {
        try {
          this.panne = JSON.parse(params['incident']);
          this.ordre.panne = this.panne;
          console.log('Incident loaded:', this.panne);
          
          // Check if there's an existing order for this incident
          if (this.panne?.id) {
            console.log('Checking for existing order with panne ID:', this.panne.id);
            this.isLoading = true;
            this.ordreMaintenanceService.getOrdreByPanne(this.panne.id).subscribe({
              next: (ordre) => {
                console.log('API Response:', ordre);
                this.existingOrdre = ordre;
                console.log('Existing order found:', ordre);
                this.isLoading = false;
              },
              error: (error) => {
                console.log('API Error:', error);
                if (error.status === 404) {
                  console.log('No existing order found (404)');
                  this.existingOrdre = null;
                } else {
                  console.error('Error checking for existing order:', error);
                }
                this.isLoading = false;
              }
            });
          } else {
            console.log('No panne ID found');
            this.isLoading = false;
          }
        } catch (e) {
          console.error('Error parsing incident data:', e);
          this.isLoading = false;
        }
      } else {
        console.log('No incident data in query params');
        this.isLoading = false;
      }
    });

    this.userService.getUsers().subscribe(users => {
      this.techniciens = users.filter(u => u.role === 'technicien');
    });
  }

  onCancel(): void {
    this.router.navigate(['/incidents']);
  }

  onEdit(): void {
    if (this.existingOrdre) {
      const dialogRef = this.dialog.open(OrdreMaintenanceDialogComponent, {
        width: '1200px',
        maxWidth: '95vw',
        data: { ordre: this.existingOrdre, techniciens: this.techniciens }
      });

      dialogRef.afterClosed().subscribe(result => {
        if (result) {
          this.ordreMaintenanceService.updateOrdre(this.existingOrdre!.id!, result).subscribe({
            next: (updatedOrdre) => {
              this.existingOrdre = updatedOrdre;
              this.snackBar.open('Ordre de maintenance mis à jour avec succès!', 'Fermer', {
                duration: 5000
              });
            },
            error: (error) => {
              console.error('Error updating order:', error);
              this.snackBar.open('Erreur lors de la mise à jour de l\'ordre de maintenance.', 'Fermer', {
                duration: 5000
              });
            }
          });
        }
      });
    }
  }

  onSave(): void {
    if (!this.ordre.panne) {
      this.snackBar.open('Erreur: Aucun incident associé à l\'ordre de maintenance.', 'Fermer', {
        duration: 5000
      });
      return;
    }

    const ordreToSave = { ...this.ordre };
    
    // Combine dates with times and format as LocalDateTime
    const debutDate = ordreToSave.dateDebutEstime ? new Date(ordreToSave.dateDebutEstime) : new Date();
    const finDate = ordreToSave.dateFinEstime ? new Date(ordreToSave.dateFinEstime) : new Date();
    
    ordreToSave.dateDebutEstime = this.combineDateAndTime(debutDate, this.selectedHeureDebut, this.selectedMinuteDebut);
    ordreToSave.dateFinEstime = this.combineDateAndTime(finDate, this.selectedHeureFin, this.selectedMinuteFin);
    
    this.ordreMaintenanceService.createOrdre(ordreToSave).subscribe({
      next: (createdOrdre) => {
        this.existingOrdre = createdOrdre;
        this.snackBar.open('Ordre de maintenance créé avec succès!', 'Fermer', {
          duration: 5000
        });
      },
      error: (error) => {
        console.error('Error creating order:', error);
        this.snackBar.open('Erreur lors de la création de l\'ordre de maintenance.', 'Fermer', {
          duration: 5000
        });
      }
    });
  }
} 