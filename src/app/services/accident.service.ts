import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Incident } from '../OperateurProduction/incident/incident.model';

@Injectable({ providedIn: 'root' })
export class AccidentService {
  private apiUrl = 'http://localhost:8081/api/accidents';

  constructor(private http: HttpClient) {}

  createAccident(accident: Incident): Observable<Incident> {
    // If your backend expects IDs or specific keys, transform here.
    // For now, send as-is. If you clarify backend, update accordingly.
    return this.http.post<Incident>(this.apiUrl, accident);
  }
  updateAccident(accident: Incident): Observable<Incident> {
    // If your backend expects IDs or specific keys, transform here.
    // For now, send as-is. If you clarify backend, update accordingly.
    return this.http.put<Incident>(`${this.apiUrl}/${accident.id}`, accident);
  }
}
