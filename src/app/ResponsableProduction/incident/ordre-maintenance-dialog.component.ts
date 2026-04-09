import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { OrdreDeMaintenance } from '../../models/ordre-maintenance.model';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-ordre-maintenance-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <div class="dialog-container">
      <h2 mat-dialog-title>Modifier l'ordre de maintenance</h2>
      <mat-dialog-content>
        <form #maintenanceForm="ngForm" class="maintenance-form">
          <!-- Informations générales -->
          <div class="form-section">
            <div class="section-header">
              <div class="section-icon-wrapper">
                <mat-icon>info</mat-icon>
              </div>
              <span>Informations générales</span>
            </div>
            
            <div class="form-grid dates-grid">
              <div class="form-field-wrapper">
                <mat-form-field appearance="fill">
                  <mat-label>Date début estimée</mat-label>
                  <input matInput 
                         [(ngModel)]="ordre.dateDebutEstime" 
                         name="dateDebutEstime" 
                         [matDatepicker]="debutPicker"
                         [min]="minDate"
                         required>
                  <mat-datepicker-toggle matSuffix [for]="debutPicker"></mat-datepicker-toggle>
                  <mat-datepicker #debutPicker></mat-datepicker>
                  <mat-icon matPrefix>event</mat-icon>
                </mat-form-field>
                <div class="time-selects">
                  <mat-form-field appearance="fill" class="time-field">
                    <mat-label>Heure</mat-label>
                    <mat-select [(ngModel)]="selectedHeureDebut" name="heureDebut" required>
                      <mat-option *ngFor="let hour of hours" [value]="hour">{{hour}}h</mat-option>
                    </mat-select>
                  </mat-form-field>
                  <mat-form-field appearance="fill" class="time-field">
                    <mat-label>Minute</mat-label>
                    <mat-select [(ngModel)]="selectedMinuteDebut" name="minuteDebut" required>
                      <mat-option *ngFor="let minute of minutes" [value]="minute">{{minute}}min</mat-option>
                    </mat-select>
                  </mat-form-field>
                </div>
              </div>

              <div class="form-field-wrapper">
                <mat-form-field appearance="fill">
                  <mat-label>Date fin estimée</mat-label>
                  <input matInput 
                         [(ngModel)]="ordre.dateFinEstime" 
                         name="dateFinEstime" 
                         [matDatepicker]="finPicker"
                         [min]="ordre.dateDebutEstime"
                         required>
                  <mat-datepicker-toggle matSuffix [for]="finPicker"></mat-datepicker-toggle>
                  <mat-datepicker #finPicker></mat-datepicker>
                  <mat-icon matPrefix>event_available</mat-icon>
                </mat-form-field>
                <div class="time-selects">
                  <mat-form-field appearance="fill" class="time-field">
                    <mat-label>Heure</mat-label>
                    <mat-select [(ngModel)]="selectedHeureFin" name="heureFin" required>
                      <mat-option *ngFor="let hour of hours" [value]="hour">{{hour}}h</mat-option>
                    </mat-select>
                  </mat-form-field>
                  <mat-form-field appearance="fill" class="time-field">
                    <mat-label>Minute</mat-label>
                    <mat-select [(ngModel)]="selectedMinuteFin" name="minuteFin" required>
                      <mat-option *ngFor="let minute of minutes" [value]="minute">{{minute}}min</mat-option>
                    </mat-select>
                  </mat-form-field>
                </div>
              </div>
            </div>
          </div>

          <!-- Affectation -->
          <div class="form-section">
            <div class="section-header">
              <div class="section-icon-wrapper">
                <mat-icon>assignment_ind</mat-icon>
              </div>
              <span>Affectation</span>
            </div>

            <div class="form-grid">
              <div class="form-column">
                <div class="form-field-wrapper">
                  <mat-form-field appearance="fill">
                    <mat-label>Priorité</mat-label>
                    <mat-select [(ngModel)]="ordre.priorite" name="priorite" required>
                      <mat-option value="Haute">
                        <div class="priority-option high">
                          <mat-icon>priority_high</mat-icon>
                          <span>Haute</span>
                        </div>
                      </mat-option>
                      <mat-option value="Moyenne">
                        <div class="priority-option medium">
                          <mat-icon>fiber_manual_record</mat-icon>
                          <span>Moyenne</span>
                        </div>
                      </mat-option>
                      <mat-option value="Basse">
                        <div class="priority-option low">
                          <mat-icon>arrow_downward</mat-icon>
                          <span>Basse</span>
                        </div>
                      </mat-option>
                    </mat-select>
                    <mat-icon matPrefix>flag</mat-icon>
                    <mat-hint>Niveau d'urgence</mat-hint>
                  </mat-form-field>
                </div>

                <div class="form-field-wrapper">
                  <mat-form-field appearance="fill" class="comment-field">
                    <mat-label>Commentaire</mat-label>
                    <textarea matInput 
                              [(ngModel)]="ordre.commentaire" 
                              name="commentaire" 
                              rows="3"
                              placeholder="Ajouter un commentaire...">
                    </textarea>
                    <mat-icon matPrefix>notes</mat-icon>
                    <mat-hint>Instructions ou détails supplémentaires</mat-hint>
                  </mat-form-field>
                </div>
              </div>

              <div class="form-column">
                <div class="form-field-wrapper">
                  <mat-form-field appearance="fill" class="technicians-field">
                    <mat-label>Techniciens</mat-label>
                    <mat-select [(ngModel)]="ordre.techniciens" 
                               name="techniciens" 
                               multiple 
                               required>
                      <mat-option *ngFor="let user of techniciens" [value]="user">
                        <div class="technician-option">
                          <div class="technician-avatar">
                            <mat-icon>person</mat-icon>
                          </div>
                          <span class="technician-name">{{ user.nom }} {{ user.prenom }}</span>
                        </div>
                      </mat-option>
                    </mat-select>
                    <mat-icon matPrefix>engineering</mat-icon>
                    <mat-hint>Sélectionnez un ou plusieurs techniciens</mat-hint>
                  </mat-form-field>
                </div>
              </div>
            </div>
          </div>
        </form>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button (click)="onCancel()">
          <mat-icon>cancel</mat-icon>
          Annuler
        </button>
        <button mat-raised-button 
                color="primary" 
                (click)="onSave()"
                [disabled]="!maintenanceForm.form.valid">
          <mat-icon>check_circle</mat-icon>
          Mettre à jour
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .dialog-container {
      padding: 20px;
      max-width: 1200px;
      width: 100%;
    }

    .maintenance-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
      width: 100%;
    }

    .form-section {
      background: #f5f5f5;
      border-radius: 8px;
      padding: 20px;
      width: 100%;
    }

    .section-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 20px;
    }

    .section-icon-wrapper {
      background: #e0e0e0;
      border-radius: 50%;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      width: 100%;
    }

    .dates-grid {
      grid-template-columns: 1fr;
    }

    .form-field-wrapper {
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 100%;
    }

    .time-selects {
      display: flex;
      gap: 10px;
      width: 100%;
    }

    .time-field {
      flex: 1;
    }

    .form-column {
      display: flex;
      flex-direction: column;
      gap: 20px;
      width: 100%;
    }

    .priority-option {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .priority-option.high {
      color: #f44336;
    }

    .priority-option.medium {
      color: #ff9800;
    }

    .priority-option.low {
      color: #4caf50;
    }

    .technician-option {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .technician-avatar {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: #e0e0e0;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    mat-dialog-actions {
      padding: 20px 0 0;
      gap: 10px;
      width: 100%;
      justify-content: flex-end;
    }

    mat-form-field {
      width: 100%;
    }

    .comment-field {
      width: 100%;
    }

    .technicians-field {
      width: 100%;
    }
  `]
})
export class OrdreMaintenanceDialogComponent implements OnInit {
  ordre: OrdreDeMaintenance;
  techniciens: User[] = [];
  minDate: Date;
  
  // Time selection properties
  hours: string[] = Array.from({length: 24}, (_, i) => String(i).padStart(2, '0'));
  minutes: string[] = Array.from({length: 12}, (_, i) => String(i * 5).padStart(2, '0'));
  selectedHeureDebut: string = '00';
  selectedMinuteDebut: string = '00';
  selectedHeureFin: string = '00';
  selectedMinuteFin: string = '00';

  constructor(
    public dialogRef: MatDialogRef<OrdreMaintenanceDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { ordre: OrdreDeMaintenance, techniciens: User[] }
  ) {
    this.ordre = { ...data.ordre };
    this.techniciens = data.techniciens;
    this.minDate = new Date();

    // Initialize time fields from the existing order
    const debutDate = new Date(this.ordre.dateDebutEstime);
    const finDate = new Date(this.ordre.dateFinEstime);
    this.selectedHeureDebut = String(debutDate.getHours()).padStart(2, '0');
    this.selectedMinuteDebut = String(debutDate.getMinutes()).padStart(2, '0');
    this.selectedHeureFin = String(finDate.getHours()).padStart(2, '0');
    this.selectedMinuteFin = String(finDate.getMinutes()).padStart(2, '0');
  }

  ngOnInit(): void {
    // No additional initialization needed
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

  onCancel(): void {
    this.dialogRef.close();
  }

  onSave(): void {
    const ordreToSave = { ...this.ordre };
    
    // Combine dates with times and format as LocalDateTime
    const debutDate = ordreToSave.dateDebutEstime ? new Date(ordreToSave.dateDebutEstime) : new Date();
    const finDate = ordreToSave.dateFinEstime ? new Date(ordreToSave.dateFinEstime) : new Date();
    
    ordreToSave.dateDebutEstime = this.combineDateAndTime(debutDate, this.selectedHeureDebut, this.selectedMinuteDebut);
    ordreToSave.dateFinEstime = this.combineDateAndTime(finDate, this.selectedHeureFin, this.selectedMinuteFin);
    
    this.dialogRef.close(ordreToSave);
  }
} 