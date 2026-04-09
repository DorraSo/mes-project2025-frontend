import { Component, OnInit } from '@angular/core';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { OrdreProductionService } from '../../services/ordre-production.service';
import { LigneDeProductionService } from '../../services/ligne-de-production.service';
import { IncidentService } from '../../OperateurProduction/incident/incident.service';
import { TypeRec } from '../../OperateurProduction/incident/incident.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [NgxChartsModule, MatCardModule, MatIconModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  // Use only arrow function versions for template compatibility
  incidentTypes: string[] = ['PANNE', 'ACCIDENTS', 'UN_FEU', 'AUTRE'];

  getIncidentIcon = (type: string): string => {
    switch (type) {
      case 'PANNE': return 'build';
      case 'ACCIDENTS': return 'local_hospital';
      case 'UN_FEU': return 'whatshot';
      case 'AUTRE': return 'report_problem';
      default: return 'warning';
    }
  }

  getIncidentColor = (type: string): string => {
    switch (type) {
      case 'PANNE': return '#0288d1';
      case 'ACCIDENTS': return '#c62828';
      case 'UN_FEU': return '#ff9800';
      case 'AUTRE': return '#7b1fa2';
      default: return '#757575';
    }
  };

  
  userName: string = '';
  greeting: string = '';
  currentDate: string = '';
  kpis = [
    { title: 'En cours', value: 0, unit: 'ordres', icon: 'play_circle', color: '#1976d2' },
    { title: 'Terminés', value: 0, unit: 'ordres', icon: 'check_circle', color: '#388e3c' },
    { title: 'En attente', value: 0, unit: 'ordres', icon: 'schedule', color: '#fbc02d' },
    { title: 'Total', value: 0, unit: 'ordres', icon: 'list_alt', color: '#6d4c41' }
  ];
  productionData: any[] = [];
  view: [number, number] = [350, 200];
  colorScheme: string = 'vivid';
  loading = true;
  error = '';

  incidentCounts: Record<string, number> = {};
  incidentTypeLabels: Record<string, string> = {
    PANNE: 'Pannes',
    ACCIDENTS: 'Accidents',
    UN_FEU: 'Feux',
    AUTRE: 'Autres'
  };

  constructor(
    private ordreProductionService: OrdreProductionService,
    private ligneDeProductionService: LigneDeProductionService,
    private incidentService: IncidentService
  ) {}

  ngOnInit(): void {
    // Get user name from local storage (simulate user service)
    const userObj = localStorage.getItem('user');
    console.log("userObj",localStorage.getItem('user'));
    if (userObj) {
      try {
        const parsed = JSON.parse(userObj);
        this.userName = parsed.nom || parsed.name || parsed.username || 'Responsable';
      } catch {
        this.userName = userObj;
      }
    } else {
      this.userName = 'Responsable';
    }

    this.greeting = this.getGreeting();
    this.currentDate = this.getCurrentDate();

    this.loading = true;
    Promise.all([
      this.ordreProductionService.getOrdres().toPromise(),
      this.ligneDeProductionService.getAllLignesDeProduction().toPromise(),
      this.incidentService.getIncidents().toPromise()
    ])
    .then(([ordres, lignes, incidents]: any) => {
      // Calculate KPIs by statut
      this.kpis[0].value = ordres.filter((o: any) => o.statut === 'EN_COURS').length;
      this.kpis[1].value = ordres.filter((o: any) => o.statut === 'TERMINE').length;
      this.kpis[2].value = ordres.filter((o: any) => o.statut === 'EN_ATTENTE').length;
      this.kpis[3].value = ordres.length;
      // Incidents by type
      this.incidentCounts = { PANNE: 0, ACCIDENTS: 0, UN_FEU: 0, AUTRE: 0 };
      if (Array.isArray(incidents)) {
        incidents.forEach((incident: any) => {
          if (incident.type && this.incidentCounts.hasOwnProperty(incident.type)) {
            this.incidentCounts[incident.type]++;
          }
        });
      }
      // Chart: group by ligne
      this.productionData = this.getProductionByLine(ordres, lignes);
      this.loading = false;
    })
    .catch(err => {
      this.error = 'Erreur lors du chargement des données.';
      this.loading = false;
    });
  }

  getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bonjour';
    if (hour < 18) return 'Bon après-midi';
    return 'Bonsoir';
  }

  getCurrentDate(): string {
    const date = new Date();
    return date.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  }

  calculateEfficiency(ordres: any[]): number {
    // Example: % of completed orders
    if (!ordres.length) return 0;
    const completed = ordres.filter(o => o.statut === 'TERMINE').length;
    return Math.round((completed / ordres.length) * 100);
  }

  calculateDowntime(ordres: any[]): number {
    // Example: sum downtime from orders (replace with real field)
    return ordres.reduce((sum, o) => sum + (o.downtime || 0), 0);
  }

  calculateOEE(ordres: any[]): number {
    // Example: stub OEE calculation
    return 85; // Replace with real formula if available
  }

  getProductionByLine(ordres: any[], lignes: any[]): any[] {
    if (!ordres.length || !lignes.length) return [];
    return lignes.map((ligne: any) => ({
      name: ligne.nom || ligne.name || ('Ligne ' + ligne.id),
      value: ordres.filter((o: any) => o.ligneProduction && (o.ligneProduction.id === ligne.id)).length
    }));
  }
}
