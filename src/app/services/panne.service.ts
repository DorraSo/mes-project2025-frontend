import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Incident } from '../OperateurProduction/incident/incident.model';

@Injectable({ providedIn: 'root' })
export class PanneService {
  private apiUrl = 'http://localhost:8081/api/pannes';

  constructor(private http: HttpClient) {}

  createPanne(panne: Incident): Observable<Incident> {
    // Transform to match backend expectations for @ManyToOne
    const payload: any = {
      ...panne,
      ligneProduction: panne.ligneProduction && typeof panne.ligneProduction === 'object' ? { id: panne.ligneProduction.id } : panne.ligneProduction,
      machine: panne.machine && typeof panne.machine === 'object' ? { id: panne.machine.id } : panne.machine
    };
    return this.http.post<Incident>(this.apiUrl, payload);
  }
  updatePanne(panne: Incident): Observable<Incident> {
    const payload: any = {
      ...panne,
      ligneProduction: panne.ligneProduction && typeof panne.ligneProduction === 'object' ? { id: panne.ligneProduction.id } : panne.ligneProduction,
      machine: panne.machine && typeof panne.machine === 'object' ? { id: panne.machine.id } : panne.machine
    };
    return this.http.put<Incident>(`${this.apiUrl}/${panne.id}`, payload);
  }
}
