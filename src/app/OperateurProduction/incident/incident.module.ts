import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { IncidentComponent } from './incident.component';
import { IncidentDetailsComponent } from './incident-details.component';

const routes: Routes = [
  { path: '', component: IncidentComponent },
  { path: ':id', component: IncidentDetailsComponent },
];

@NgModule({
  declarations: [IncidentComponent, IncidentDetailsComponent],
  imports: [CommonModule, FormsModule, RouterModule.forChild(routes)],
  exports: [IncidentComponent, IncidentDetailsComponent]
})
export class IncidentModule {}
