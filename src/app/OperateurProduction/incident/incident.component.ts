// incident.component.ts
import { Component, OnInit } from '@angular/core';
import { TypeRec, StatutRec } from './incident.model';
import { CommonModule } from '@angular/common';
import { IncidentService } from './incident.service';
import { FormsModule } from '@angular/forms';

import { Incident } from './incident.model'; // Use the model interface, which includes titre, id as optional, etc.
import { UserService, User } from '../../services/user.service';
import { LigneDeProduction } from '../../models/ligne-de-production.model';
import { Machine } from '../../models/machine.model';
import { LigneDeProductionService } from '../../services/ligne-de-production.service';
import { MachineService } from '../../services/machine.service';
import { PanneService } from '../../services/panne.service';
import { AccidentService } from '../../services/accident.service';
import { FeuService } from '../../services/feu.service';
import { Router } from '@angular/router';
import { IncidentFilterStateService } from './incident-filter-state.service';

@Component({
  selector: 'app-incident',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incident.component.html',
  styleUrls: ['./incident.component.css']
})
export class IncidentComponent implements OnInit {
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

  operateurId: number | null = null;


  // Dropdown data
  lignesDeProduction: LigneDeProduction[] = [];
  machines: Machine[] = [];
  editMachines: Machine[] = [];

  selectedLigneId: number | null = null;
  editSelectedLigneId: number | null = null;

  responsables: User[] = [];
  selectedResponsableId: number | null = null;

  constructor(
    private incidentService: IncidentService,
    private router: Router,
    private filterStateService: IncidentFilterStateService,
    private ligneDeProductionService: LigneDeProductionService,
    private machineService: MachineService,
    private panneService: PanneService,
    private accidentService: AccidentService,
    private feuService: FeuService,
    private userService: UserService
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
    // Get operateurId from localStorage (user object saved as JSON)
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      const userObj = JSON.parse(userStr);
      if (userObj && userObj.id) {
        this.operateurId = userObj.id;
      } else {
        console.error('User object in localStorage does not contain id:', userObj);
        this.operateurId = null;
      }
    }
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
    this.loadLignesDeProduction();
    this.loadResponsables();
  }

  loadResponsables(): void {
    this.userService.getUsers().subscribe({
      next: (users) => {
        this.responsables = users.filter(u => u.role && u.role.toLowerCase() === 'responsable de production');
      },
      error: (err) => {
        console.error('Erreur lors du chargement des responsables:', err);
      }
    });
  }

  loadIncidents(): void {
    if (this.operateurId == null) {
      console.error('No operateurId found. Cannot load incidents.');
      return;
    }
    this.incidentService.getIncidentsByOperateur(this.operateurId).subscribe({
      next: (data) => {
        this.incidents = data;
        this.applyFilters();
      },
      error: (error) => {
        console.error('Error fetching incidents by operateur:', error);
      }
    });
  }

  // --- CRUD State ---
  newIncident: Incident = this.getEmptyIncident();
  isAdding: boolean = false;
  addError: string = '';
  addSuccess: string = '';

  editIncidentId: number | null = null;
  editIncident: Incident = this.getEmptyIncident();
  editError: string = '';
  editSuccess: string = '';

  deleteIncidentId: number | null = null;
  deleteError: string = '';

  // --- CRUD Methods ---
  // ADD
  startAddIncident(): void {
    this.isAdding = true;
    this.addError = '';
    this.addSuccess = '';
    this.newIncident = this.getEmptyIncident();
    this.selectedLigneId = null;
    this.machines = [];
  }
  cancelAddIncident(): void {
    this.isAdding = false;
    this.addError = '';
    this.addSuccess = '';
    this.newIncident = this.getEmptyIncident();
  }
  submitAddIncident(): void {
    this.addError = '';
    this.addSuccess = '';
    if (!this.newIncident.titre || !this.newIncident.description || !this.newIncident.type) {
      this.addError = 'Veuillez remplir tous les champs obligatoires.';
      return;
    }
    // Assign selected ligne and machine (store only IDs)
    if (this.selectedLigneId) {
      this.newIncident.ligneProduction = this.lignesDeProduction.find(l => l.id === this.selectedLigneId);
    } else {
      this.newIncident.ligneProduction = undefined;
    }
    if (this.newIncident.machine && typeof this.newIncident.machine === 'number') {
      this.newIncident.machine = this.machines.find(m => m.id === this.newIncident.machine);
    } else if (!this.newIncident.machine) {
      this.newIncident.machine = undefined;
    }
    // Set the operateur field to the currently logged-in user
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      const userObj = JSON.parse(userStr);
      this.newIncident.operateur = userObj;
    } else {
      this.addError = "Impossible de récupérer l'utilisateur connecté.";
      return;
    }
    // Set the responsable field from the selected responsable
    if (this.selectedResponsableId) {
      const responsable = this.responsables.find(r => r.id === this.selectedResponsableId);
      if (responsable) {
        this.newIncident.responsable = responsable;
      }
    }
    let addObservable;
    if (this.newIncident.type === 'PANNE') {
      addObservable = this.panneService.createPanne(this.newIncident);
    } else if (this.newIncident.type === 'ACCIDENTS') {
      addObservable = this.accidentService.createAccident(this.newIncident);
    } else if (this.newIncident.type === 'UN_FEU') {
      addObservable = this.feuService.createFeu(this.newIncident);
    } else {
      addObservable = this.incidentService.createIncident(this.newIncident);
    }
    addObservable.subscribe({
      next: (created: Incident) => {
        this.incidents.unshift(created);
        this.applyFilters();
        this.addSuccess = 'Incident ajouté avec succès!';
        this.isAdding = false;
        this.newIncident = this.getEmptyIncident();
      },
      error: (err) => {
        this.addError = "Erreur lors de l'ajout de l'incident.";
      }
    });
  }

  // EDIT
  startEditIncident(incident: Incident): void {
    this.editIncidentId = incident.id ?? null;
    this.editIncident = { ...incident };
    this.editError = '';
    this.editSuccess = '';
    // Set selected ligne and fetch machines for edit
    if (incident.ligneProduction && typeof incident.ligneProduction === 'object') {
      const ligneId = incident.ligneProduction.id ?? null;
      this.editSelectedLigneId = ligneId;
      this.loadMachinesForEdit(ligneId);
    } else {
      this.editSelectedLigneId = null;
      this.editMachines = [];
    }
  }
  cancelEditIncident(): void {
    this.editIncidentId = null;
    this.editIncident = this.getEmptyIncident();
    this.editError = '';
    this.editSuccess = '';
  }
  submitEditIncident(): void {
    if (!this.editIncident.titre || !this.editIncident.description || !this.editIncident.type) {
      this.editError = 'Veuillez remplir tous les champs obligatoires.';
      return;
    }
    // Assign selected ligne and machine for edit (store only IDs)
    if (this.editSelectedLigneId) {
      this.editIncident.ligneProduction = this.lignesDeProduction.find(l => l.id === this.editSelectedLigneId);
    } else {
      this.editIncident.ligneProduction = undefined;
    }
    if (this.editIncident.machine && typeof this.editIncident.machine === 'number') {
      this.editIncident.machine = this.editMachines.find(m => m.id === this.editIncident.machine);
    } else if (!this.editIncident.machine) {
      this.editIncident.machine = undefined;
    }
    let updateObservable;
    if (this.editIncident.type === 'PANNE') {
      updateObservable = this.panneService.updatePanne(this.editIncident);
    } else if (this.editIncident.type === 'ACCIDENTS') {
      updateObservable = this.accidentService.updateAccident(this.editIncident);
    } else if (this.editIncident.type === 'UN_FEU') {
      updateObservable = this.feuService.updateFeu(this.editIncident);
    } else {
      updateObservable = this.incidentService.updateIncident(this.editIncident);
    }
    updateObservable.subscribe({
      next: (updated: Incident) => {
        const idx = this.incidents.findIndex(i => i.id === updated.id);
        if (idx > -1) this.incidents[idx] = updated;
        this.applyFilters();
        this.editSuccess = 'Incident modifié avec succès!';
        this.editIncidentId = null;
        this.editIncident = this.getEmptyIncident();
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

  // Helper
  getEmptyIncident(): Incident {
    return {
      titre: '',
      description: '',
      prioriteDemande: false,
      type: TypeRec.PANNE, // default type
      statut: StatutRec.ENATTENTE, // default statut
      ligneProduction: undefined, // will store the LigneDeProduction object
      machine: undefined, // will store the Machine object
    };
  }

  // --- Dropdown logic ---
  loadLignesDeProduction(): void {
    this.ligneDeProductionService.getAllLignesDeProduction().subscribe({
      next: (data) => {
        this.lignesDeProduction = data;
      },
      error: (err) => {
        console.error('Erreur chargement lignes de production', err);
      }
    });
  }

  onLigneSelected(ligneId: number | null): void {
    this.selectedLigneId = ligneId;
    this.newIncident.ligneProduction = undefined;
    this.newIncident.machine = undefined;
    if (ligneId != null) {
      this.machineService.getMachinesByLigne(ligneId).subscribe({
        next: (machines) => {
          this.machines = machines;
        },
        error: (err) => {
          this.machines = [];
        }
      });
    } else {
      this.machines = [];
    }
  }

  onMachineSelected(machineId: number | null): void {
    this.newIncident.machine = this.machines.find(m => m.id === machineId) ?? undefined;
  }

  // --- Edit modal dropdown logic ---
  loadMachinesForEdit(ligneId: number | null): void {
    this.editSelectedLigneId = (typeof ligneId === 'number') ? ligneId : null;
    this.editIncident.ligneProduction = undefined;
    this.editIncident.machine = undefined;
    if (this.editSelectedLigneId !== null) {
      this.machineService.getMachinesByLigne(this.editSelectedLigneId).subscribe({
        next: (machines) => {
          this.editMachines = machines;
        },
        error: (err) => {
          this.editMachines = [];
        }
      });
    } else {
      this.editMachines = [];
    }
  }

  onEditLigneSelected(ligneId: number | null): void {
    this.loadMachinesForEdit(ligneId);
    this.editIncident.ligneProduction = undefined;
    this.editIncident.machine = undefined;
  }

  onEditMachineSelected(machineId: number | null): void {
    this.editIncident.machine = this.editMachines.find(m => m.id === machineId) ?? undefined;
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
