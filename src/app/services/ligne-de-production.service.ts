import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { LigneDeProduction } from '../models/ligne-de-production.model';

@Injectable({
  providedIn: 'root'
})
export class LigneDeProductionService {
  private apiUrl = 'http://localhost:8081/api/lignes';

  constructor(private http: HttpClient) { }

  getAllLignesDeProduction(): Observable<LigneDeProduction[]> {
    return this.http.get<LigneDeProduction[]>(this.apiUrl);
  }

  getLigneDeProductionById(id: number): Observable<LigneDeProduction> {
    return this.http.get<LigneDeProduction>(`${this.apiUrl}/${id}`);
  }

  createLigneDeProduction(ligneDeProduction: LigneDeProduction): Observable<LigneDeProduction> {
    return this.http.post<LigneDeProduction>(this.apiUrl, ligneDeProduction);
  }

  updateLigneDeProduction(ligneDeProduction: LigneDeProduction): Observable<LigneDeProduction> {
    return this.http.put<LigneDeProduction>(`${this.apiUrl}/${ligneDeProduction.id}`, ligneDeProduction);
  }

  deleteLigneDeProduction(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Méthode spécifique pour associer des équipements à une ligne de production
  associerEquipements(ligneId: number, equipementIds: number[]): Observable<LigneDeProduction> {
    return this.http.post<LigneDeProduction>(`${this.apiUrl}/${ligneId}/equipements`, { equipementIds });
  }
}