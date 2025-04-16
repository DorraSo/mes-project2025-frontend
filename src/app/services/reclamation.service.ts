import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
 
export interface Reclamation {
  id: number;
  description: string;
  type: string;
  prioriteDemande: boolean;
  statut: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReclamationService {
  private apiUrl = 'http://localhost:8081/api/reclamations'; 

  constructor(private http: HttpClient) {}

  // Fetch all reclamations
  getReclamations(): Observable<Reclamation[]> {
    return this.http.get<Reclamation[]>(this.apiUrl);
  }

  // Update a reclamation
  updateReclamation(reclamation: Reclamation): Observable<Reclamation> {
    return this.http.put<Reclamation>(`${this.apiUrl}/${reclamation.id}`, reclamation);
  }
}
