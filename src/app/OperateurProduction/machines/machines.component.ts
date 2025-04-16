import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MachineService } from '../../services/machine.service';
import { Machine } from '../../models/machine.model';

@Component({
  selector: 'app-machines',
  templateUrl: './machines.component.html',
  styleUrls: ['./machines.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule]
})
export class MachinesComponent implements OnInit {
  machines: Machine[] = [];
  machineForm: FormGroup;
  isEditing = false;
  selectedMachine: Machine | null = null;
  showForm = false;

  constructor(
    private machineService: MachineService,
    private fb: FormBuilder
  ) {
    this.machineForm = this.fb.group({
      name: ['', Validators.required],
      type: ['', Validators.required],
      model: ['', Validators.required],
      brand: ['', Validators.required],
      serialNumber: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadMachines();
  }

  loadMachines() {
    this.machineService.getAllMachines().subscribe({
      next: (data) => this.machines = data,
      error: (error) => console.error('Error loading machines:', error)
    });
  }

  openAddForm() {
    this.isEditing = false;
    this.selectedMachine = null;
    this.machineForm.reset();
    this.showForm = true;
  }

  openEditForm(machine: Machine) {
    this.isEditing = true;
    this.selectedMachine = machine;
    this.machineForm.patchValue(machine);
    this.showForm = true;
  }

  closeForm() {
    this.showForm = false;
    this.machineForm.reset();
    this.isEditing = false;
    this.selectedMachine = null;
  }

  onSubmit() {
    if (this.machineForm.valid) {
      const machineData = this.machineForm.value;
      
      if (this.isEditing && this.selectedMachine) {
        // For update, include the serialNumber from the selected machine
        const updatedMachine = {
          ...machineData,
          serialNumber: this.selectedMachine.serialNumber
        };
        
        this.machineService.updateMachine(updatedMachine).subscribe({
          next: (response) => {
            // Update the local array with the updated machine
            const index = this.machines.findIndex(m => m.serialNumber === this.selectedMachine?.serialNumber);
            if (index !== -1) {
              this.machines[index] = response;
              // Create a new array reference to trigger change detection
              this.machines = [...this.machines];
            }
            this.loadMachines(); // Reload from server as backup
            this.closeForm();
          },
          error: (error) => console.error('Error updating machine:', error)
        });
      } else {
        this.machineService.createMachine(machineData).subscribe({
          next: (response) => {
            // Add the new machine to the local array
            this.machines = [...this.machines, response];
            this.loadMachines(); // Reload from server as backup
            this.closeForm();
          },
          error: (error) => console.error('Error creating machine:', error)
        });
      }
    }
  }

  deleteMachine(machine: Machine) {
    if (confirm('Are you sure you want to delete this machine?')) {
      this.machineService.deleteMachine(machine).subscribe({
        next: () => {
          // Remove the machine from the local array
          this.machines = this.machines.filter(m => m.serialNumber !== machine.serialNumber);
          this.loadMachines(); // Reload from server as backup
        },
        error: (error) => console.error('Error deleting machine:', error)
      });
    }
  }
}
