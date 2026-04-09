import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IncidentDetailsComponent } from './incident-details.component';
import { RouterModule } from '@angular/router';

@NgModule({
  declarations: [IncidentDetailsComponent],
  imports: [CommonModule, RouterModule],
  exports: [IncidentDetailsComponent]
})
export class IncidentDetailsModule {}
