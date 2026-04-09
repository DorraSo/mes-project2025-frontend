import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IncidentService } from './incident.service';
import { Incident, TypeRec } from './incident.model';

import { CommonModule, DatePipe } from '@angular/common';

@Component({
  selector: 'app-incident-details',
  templateUrl: './incident-details.component.html',
  styleUrls: ['./incident-details.component.css'],
  standalone: true,
  imports: [CommonModule],
  providers: [DatePipe]
})
export class IncidentResDetailsComponent implements OnInit {
  incident?: Incident;
  loading = true;
  error = '';

  constructor(private route: ActivatedRoute, private incidentService: IncidentService, private router: Router) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.incidentService.getIncidentById(+id).subscribe({
        next: (data) => {
          this.incident = data;
          this.loading = false;
        },
        error: (err) => {
          this.error = "Erreur lors du chargement de l'incident.";
          this.loading = false;
        }
      });
    } else {
      this.error = "ID d'incident non fourni.";
      this.loading = false;
    }
  }

  isPanne(): boolean { return this.incident?.type === TypeRec.PANNE; }
  isAccident(): boolean { return this.incident?.type === TypeRec.ACCIDENTS; }
  isFeu(): boolean { return this.incident?.type === TypeRec.UN_FEU; }

  goBack() {
    this.router.navigate(['/Operateur-production/incident']);
  }
}
