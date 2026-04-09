import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MachineService } from '../../services/machine.service';
import { Machine } from '../../models/machine.model';
import { LigneDeProductionService } from '../../services/ligne-de-production.service';
import { LigneDeProduction } from '../../models/ligne-de-production.model';

@Component({
  selector: 'app-machine',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './machine.component.html',
  styleUrl: './machine.component.css'
})
export class MachineComponent implements OnInit {
  machines: Machine[] = [];
  lignesDeProduction: LigneDeProduction[] = [];
  machineForm: FormGroup;
  isEditing = false;
  selectedMachineId: number | null = null;
  showForm = false;

  constructor(
    private machineService: MachineService,
    private ligneDeProductionService: LigneDeProductionService,
    private fb: FormBuilder
  ) {
    this.machineForm = this.fb.group({
      nom: ['', Validators.required],
      role: ['', Validators.required],
      modele: ['', Validators.required],
      marque: ['', Validators.required],
      numDeSerie: ['', Validators.required],
      ordre: ['', [Validators.required, Validators.min(0)]],
      ligneDeProduction: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadMachines();
    this.loadLignesDeProduction();
  }

  loadMachines(): void {
    this.machineService.getMachines().subscribe({
      next: (data) => this.machines = data,
      error: (error) => console.error('Error loading machines:', error)
    });
  }

  loadLignesDeProduction(): void {
    this.ligneDeProductionService.getAllLignesDeProduction().subscribe({
      next: (data) => this.lignesDeProduction = data,
      error: (error) => console.error('Error loading lignes de production:', error)
    });
  }

  onSubmit(): void {
    if (this.machineForm.valid) {
      const formValue = this.machineForm.value;
      const selectedLigne = this.lignesDeProduction.find(ligne => ligne.id === Number(formValue.ligneDeProduction));
      
      const machineData = {
        ...formValue,
        ligneDeProduction: selectedLigne
      };

      if (this.isEditing && this.selectedMachineId) {
        this.machineService.updateMachine(this.selectedMachineId, machineData).subscribe({
          next: () => {
            this.loadMachines();
            this.resetForm();
          },
          error: (error) => console.error('Error updating machine:', error)
        });
      } else {
        this.machineService.createMachine(machineData).subscribe({
          next: () => {
            this.loadMachines();
            this.resetForm();
          },
          error: (error) => console.error('Error creating machine:', error)
        });
      }
    }
  }

  editMachine(machine: Machine): void {
    this.isEditing = true;
    this.selectedMachineId = machine.id!;
    this.showForm = true;
    this.machineForm.patchValue({
      nom: machine.nom,
      role: machine.role,
      modele: machine.modele,
      marque: machine.marque,
      numDeSerie: machine.numDeSerie,
      ordre: machine.ordre,
      ligneDeProduction: machine.ligneDeProduction?.id
    });
  }

  deleteMachine(id: number): void {
    if (confirm('Are you sure you want to delete this machine?')) {
      this.machineService.deleteMachine(id).subscribe({
        next: () => this.loadMachines(),
        error: (error) => console.error('Error deleting machine:', error)
      });
    }
  }

  resetForm(): void {
    this.machineForm.reset();
    this.isEditing = false;
    this.selectedMachineId = null;
    this.showForm = false;
  }

  toggleForm(): void {
    this.showForm = !this.showForm;
    if (!this.showForm) {
      this.resetForm();
    }
  }
}