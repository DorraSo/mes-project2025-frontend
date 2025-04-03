import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Reclamation {
  id: number;
  description: string;
  type: string;
  priorite: boolean;
  statut: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReclamationService {
  private apiUrl = 'http://localhost:8081/mes/reclamations'; // Update with your backend URL

  constructor(private http: HttpClient) {}

  // Fetch all reclamations
  getReclamations(): Observable<Reclamation[]> {
    return this.http.get<Reclamation[]>(this.apiUrl);
  }

  // Update the statut of a reclamation
  updateStatut(id: number, statut: string): Observable<Reclamation> {
    return this.http.patch<Reclamation>(`${this.apiUrl}/${id}`, { statut });
  }
}
