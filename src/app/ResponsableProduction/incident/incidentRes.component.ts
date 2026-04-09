// incident.component.ts
import { Component, OnInit } from '@angular/core';
import { TypeRec, StatutRec } from './incident.model';
import { MatDialog } from '@angular/material/dialog';
import { OrdreDeMaintenance } from '../../models/ordre-maintenance.model';
import { OrdreMaintenanceComponent } from './ordre-maintenance.component';
import { OrdreMaintenanceService } from '../../services/ordre-maintenance.service';
import { CommonModule } from '@angular/common';
import { IncidentService } from './incident.service';
import { FormsModule } from '@angular/forms';

import { Incident } from './incident.model'; // Use the model interface, which includes titre, id as optional, etc.
import { Router } from '@angular/router';
import { IncidentFilterStateService } from './incident-filter-state.service';

@Component({
  selector: 'app-incident',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incident.component.html',
  styleUrls: ['./incident.component.css']
})
export class IncidentResComponent implements OnInit {
  // Modal state
  rejectIncidentId: number | null = null;
  updateStatutIncidentId: number | null = null;
  selectedNewStatut: StatutRec | null = null;
  private tempIncident: Incident | null = null;

  openRejectDialog(incident: Incident): void {
    this.rejectIncidentId = incident.id ?? null;
    this.tempIncident = incident;
  }
  cancelRejectIncident(): void {
    this.rejectIncidentId = null;
    this.tempIncident = null;
  }
  confirmRejectIncident(): void {
    if (!this.tempIncident) return;
    const updatedIncident = { ...this.tempIncident, statut: StatutRec.REJETEE };
    this.incidentService.updateIncident(updatedIncident).subscribe({
      next: (updated) => {
        const idx = this.incidents.findIndex(i => i.id === updated.id);
        if (idx > -1) this.incidents[idx] = updated;
        this.applyFilters();
        this.rejectIncidentId = null;
        this.tempIncident = null;
      },
      error: () => {
        alert("Erreur lors du rejet de l'incident");
      }
    });
  }

  openUpdateStatutDialog(incident: Incident): void {
    this.updateStatutIncidentId = incident.id ?? null;
    this.tempIncident = incident;
    this.selectedNewStatut = null;
  }
  cancelUpdateStatutIncident(): void {
    this.updateStatutIncidentId = null;
    this.tempIncident = null;
    this.selectedNewStatut = null;
  }
  confirmUpdateStatutIncident(): void {
    if (!this.tempIncident || !this.selectedNewStatut) return;
    const updatedIncident = { ...this.tempIncident, statut: this.selectedNewStatut };
    this.incidentService.updateIncident(updatedIncident).subscribe({
      next: (updated) => {
        const idx = this.incidents.findIndex(i => i.id === updated.id);
        if (idx > -1) this.incidents[idx] = updated;
        this.applyFilters();
        this.updateStatutIncidentId = null;
        this.tempIncident = null;
        this.selectedNewStatut = null;
      },
      error: () => {
        alert("Erreur lors de la mise à jour du statut");
      }
    });
  }
  // ...
  gererIncident(incident: Incident): void {
    if (incident.type !== TypeRec.PANNE) {
      alert('Gestion automatique uniquement pour les pannes.');
      return;
    }
    // Navigate to the maintenance order page with the incident data as query parameter
    this.router.navigate(['/Responsable-production/incident/maintenance/new'], {
      queryParams: { incident: JSON.stringify(incident) }
    });
  }




  public filtersOpen: boolean = true;
  incidents: Incident[] = [];
  filteredIncidents: Incident[] = [];
  filterTitle: string = '';
  selectedType: string = '';
  selectedPriority: string = '';
  selectedStatus: string = '';
  filterDate: string = '';
  filterStartDate: string = '';
  filterEndDate: string = '';


  constructor(
    private incidentService: IncidentService, 
    private router: Router,
    private filterStateService: IncidentFilterStateService,
    private ordreMaintenanceService: OrdreMaintenanceService,
    private dialog: MatDialog
  ) {}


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
    // Restore filters if present
    const savedFilters = this.filterStateService.getFilters();
    if (savedFilters) {
      this.filterTitle = savedFilters.filterTitle || '';
      this.selectedType = savedFilters.selectedType || '';
      this.selectedPriority = savedFilters.selectedPriority || '';
      this.selectedStatus = savedFilters.selectedStatus || '';
      this.filterDate = savedFilters.filterDate || '';
      this.filterStartDate = savedFilters.filterStartDate || '';
      this.filterEndDate = savedFilters.filterEndDate || '';
    }
    this.loadIncidents();
  }

  loadIncidents(): void {
    // Get responsable id from localStorage
    const userStr = localStorage.getItem('currentUser');
    let responsableId: number | null = null;
    if (userStr) {
      const userObj = JSON.parse(userStr);
      if (userObj && userObj.id) {
        responsableId = userObj.id;
      }
    }
    if (responsableId == null) {
      console.error('No responsableId found. Cannot load incidents.');
      return;
    }
    this.incidentService.getIncidentsByResponsable(responsableId).subscribe({
      next: (data) => {
        this.incidents = data;
        this.applyFilters();
      },
      error: (error) => {
        console.error('Error fetching incidents by responsable:', error);
      }
    });
  }

  // --- CRUD State ---
  editIncidentId: number | null = null;
  editIncident: Incident = {} as Incident;
  editError: string = '';
  editSuccess: string = '';

  deleteIncidentId: number | null = null;
  deleteError: string = '';

  // --- CRUD Methods ---

  // EDIT
  startEditIncident(incident: Incident): void {
    this.editIncidentId = incident.id ?? null;
    this.editIncident = { ...incident };
    this.editError = '';
    this.editSuccess = '';
  }
  cancelEditIncident(): void {
    this.editIncidentId = null;
    this.editIncident = {} as Incident;
    this.editError = '';
    this.editSuccess = '';
  }
  submitEditIncident(): void {
    if (!this.editIncident.titre || !this.editIncident.description || !this.editIncident.type) {
      this.editError = 'Veuillez remplir tous les champs obligatoires.';
      return;
    }
    this.incidentService.updateIncident(this.editIncident).subscribe({
      next: (updated: Incident) => {
        const idx = this.incidents.findIndex(i => i.id === updated.id);
        if (idx > -1) this.incidents[idx] = updated;
        this.applyFilters();
        this.editSuccess = 'Incident modifié avec succès!';
        this.editIncidentId = null;
        this.editIncident = {} as Incident;
      },
      error: (err) => {
        this.editError = "Erreur lors de la modification de l'incident.";
      }
    });
  }

  // DELETE
  confirmDeleteIncident(id: number | undefined): void {
    if (!id) return;
    this.deleteIncidentId = id;
    this.deleteError = '';
  }
  cancelDeleteIncident(): void {
    this.deleteIncidentId = null;
    this.deleteError = '';
  }
  submitDeleteIncident(): void {
    if (!this.deleteIncidentId) return;
    this.incidentService.deleteIncident(this.deleteIncidentId).subscribe({
      next: () => {
        this.incidents = this.incidents.filter(i => i.id !== this.deleteIncidentId);
        this.applyFilters();
        this.deleteIncidentId = null;
      },
      error: (err) => {
        this.deleteError = "Erreur lors de la suppression de l'incident.";
      }
    });
  }



  // Navigation to details
  viewDetails(incident: Incident): void {
    // Save current filters before navigating
    this.filterStateService.setFilters({
      filterTitle: this.filterTitle,
      selectedType: this.selectedType,
      selectedPriority: this.selectedPriority,
      selectedStatus: this.selectedStatus,
      filterDate: this.filterDate,
      filterStartDate: this.filterStartDate,
      filterEndDate: this.filterEndDate
    });
    if (incident.id) {
      this.router.navigate(['/Responsable-production/incident', incident.id]);
    }
  }

  // Filter methods
  applyFilters(): void {
    this.filteredIncidents = this.incidents.filter(inc => {
      const matchesTitle = !this.filterTitle || (inc.titre && inc.titre.toLowerCase().includes(this.filterTitle.toLowerCase()));

      const matchesType: boolean = !this.selectedType || inc.type === (this.selectedType as TypeRec);
      const matchesPriority: boolean = !this.selectedPriority || String(inc.prioriteDemande) === this.selectedPriority;
      const matchesStatus: boolean = !this.selectedStatus || inc.statut === (this.selectedStatus as StatutRec);

      // Date filtering
      let matchesDate = true;
      if (this.filterDate) {
        // Compare only the date part (yyyy-MM-dd)
        matchesDate = !!(inc.dateCreation && inc.dateCreation.substring(0, 10) === this.filterDate);
      } else if (this.filterStartDate && this.filterEndDate) {
        matchesDate = !!(inc.dateCreation && (inc.dateCreation.substring(0, 10) >= this.filterStartDate && inc.dateCreation.substring(0, 10) <= this.filterEndDate));
      } else if (this.filterStartDate) {
        matchesDate = !!(inc.dateCreation && inc.dateCreation.substring(0, 10) >= this.filterStartDate);
      } else if (this.filterEndDate) {
        matchesDate = !!(inc.dateCreation && inc.dateCreation.substring(0, 10) <= this.filterEndDate);
      }

      return matchesTitle && matchesType && matchesPriority && matchesStatus && matchesDate;
    });
  }

  // Reset filters
  resetFilters(): void {
    this.filterTitle = '';
    this.selectedType = '';
    this.selectedPriority = '';
    this.selectedStatus = '';
    this.filterDate = '';
    this.filterStartDate = '';
    this.filterEndDate = '';
    this.applyFilters();
    this.filterStateService.clearFilters();
  }

  // Get unique types for filter
  get typeOptions(): string[] {
    return [...new Set(this.incidents.map(inc => inc.type))];
  }

  // Get unique statuses for filter
  get statusOptions(): string[] {
    return [...new Set(this.incidents.map(inc => inc.statut))];
  }
}
