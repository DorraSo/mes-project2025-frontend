import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { LigneDeProduction } from '../models/ligne-de-production.model';

@Injectable({
  providedIn: 'root'
})
export class LigneDeProductionService {
  private apiUrl = 'http://localhost:8081/api/lignes';

  constructor(private http: HttpClient) { }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Une erreur est survenue';
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Erreur: ${error.error.message}`;
    } else if (error.error && error.error.text) {
      try {
        const parsedError = JSON.parse(error.error.text);
        errorMessage = parsedError.message || errorMessage;
      } catch (e) {
        errorMessage = 'Erreur de parsing JSON dans la réponse';
      }
    }
    return throwError(() => new Error(errorMessage));
  }

  getAllLignesDeProduction(): Observable<LigneDeProduction[]> {
    return this.http.get<LigneDeProduction[]>(this.apiUrl)
      .pipe(
        map(response => {
          if (typeof response === 'string') {
            return JSON.parse(response);
          }
          return response;
        }),
        catchError(this.handleError)
      );
  }

  getLigneDeProductionById(id: number): Observable<LigneDeProduction> {
    return this.http.get<LigneDeProduction>(`${this.apiUrl}/${id}`)
      .pipe(
        map(response => {
          if (typeof response === 'string') {
            return JSON.parse(response);
          }
          return response;
        }),
        catchError(this.handleError)
      );
  }

  createLigneDeProduction(ligneDeProduction: LigneDeProduction): Observable<LigneDeProduction> {
    return this.http.post<LigneDeProduction>(this.apiUrl, ligneDeProduction)
      .pipe(
        map(response => {
          if (typeof response === 'string') {
            return JSON.parse(response);
          }
          return response;
        }),
        catchError(this.handleError)
      );
  }

  updateLigneDeProduction(ligneDeProduction: LigneDeProduction): Observable<LigneDeProduction> {
    return this.http.put<LigneDeProduction>(`${this.apiUrl}/${ligneDeProduction.id}`, ligneDeProduction)
      .pipe(
        map(response => {
          if (typeof response === 'string') {
            return JSON.parse(response);
          }
          return response;
        }),
        catchError(this.handleError)
      );
  }

  deleteLigneDeProduction(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  // Méthode spécifique pour associer des équipements à une ligne de production
  associerEquipements(ligneId: number, equipementIds: number[]): Observable<LigneDeProduction> {
    return this.http.post<LigneDeProduction>(`${this.apiUrl}/${ligneId}/equipements`, { equipementIds })
      .pipe(
        map(response => {
          if (typeof response === 'string') {
            return JSON.parse(response);
          }
          return response;
        }),
        catchError(this.handleError)
      );
  }
}