import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Incident } from '../OperateurProduction/incident/incident.model';

@Injectable({ providedIn: 'root' })
export class FeuService {
  private apiUrl = 'http://localhost:8081/api/feux';

  constructor(private http: HttpClient) {}

  createFeu(feu: Incident): Observable<Incident> {
    // If your backend expects IDs or specific keys, transform here.
    // For now, send as-is. If you clarify backend, update accordingly.
    return this.http.post<Incident>(this.apiUrl, feu);
  }
  updateFeu(feu: Incident): Observable<Incident> {
    // If your backend expects IDs or specific keys, transform here.
    // For now, send as-is. If you clarify backend, update accordingly.
    return this.http.put<Incident>(`${this.apiUrl}/${feu.id}`, feu);
  }
}
