import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { OrdreDeMaintenance } from '../models/ordre-maintenance.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class OrdreMaintenanceService {
  private apiUrl = 'http://localhost:8081/ordre-de-maintenance';

  constructor(private http: HttpClient) {}

  createOrdre(ordre: OrdreDeMaintenance): Observable<OrdreDeMaintenance> {
    return this.http.post<OrdreDeMaintenance>(this.apiUrl, ordre)
      .pipe(catchError(this.handleError));
  }

  updateOrdre(id: number, ordre: OrdreDeMaintenance): Observable<OrdreDeMaintenance> {
    console.log('Updating order with ID:', id);
    console.log('Order data:', ordre);
    return this.http.put<OrdreDeMaintenance>(`${this.apiUrl}/${id}`, ordre)
      .pipe(
        catchError((error: HttpErrorResponse) => {
          console.error('Error updating order:', error);
          console.error('Error details:', error.error);
          return throwError(() => new Error(error.error?.message || 'Erreur lors de la mise à jour de l\'ordre'));
        })
      );
  }

  getOrdreByPanne(panneId: number): Observable<OrdreDeMaintenance> {
    console.log('Service: Fetching orders to find one for panne ID:', panneId);
    return this.http.get<OrdreDeMaintenance[]>(this.apiUrl)
      .pipe(
        map(ordres => {
          const ordre = ordres.find(o => o.panne?.id === panneId);
          if (!ordre) {
            throw new Error('No order found for this panne');
          }
          return ordre;
        }),
        catchError(this.handleError)
      );
  }

  getOrdresByTechnicien(technicienId: number): Observable<OrdreDeMaintenance[]> {
    console.log('Service: Fetching orders for technicien ID:', technicienId);
    return this.http.get<OrdreDeMaintenance[]>(this.apiUrl)
      .pipe(
        map(ordres => ordres.filter(o => o.techniciens.some(t => t.id === technicienId))),
        catchError(this.handleError)
      );
  }

  getOrdres(): Observable<OrdreDeMaintenance[]> {
    return this.http.get<OrdreDeMaintenance[]>(this.apiUrl);
  }

  getOrdreById(id: number): Observable<OrdreDeMaintenance> {
    return this.http.get<OrdreDeMaintenance>(`${this.apiUrl}/${id}`);
  }

  updateStatut(id: number, statut: string): Observable<OrdreDeMaintenance> {
    // First get the current order
    return this.getOrdreById(id).pipe(
      map(currentOrdre => {
        // Create a new order object with updated status
        const updatedOrdre = {
          ...currentOrdre,
          statut: statut
        };
        console.log('Sending updated order:', updatedOrdre);
        return updatedOrdre;
      }),
      // Then update the order with the new status
      switchMap(updatedOrdre => {
        const url = `${this.apiUrl}/${id}`;
        console.log('Sending PUT request to:', url);
        return this.http.put<OrdreDeMaintenance>(url, updatedOrdre);
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('Error updating status:', error);
        console.error('Full error response:', error.error);
        return throwError(() => new Error(error.error?.message || 'Erreur lors de la mise à jour du statut'));
      })
    );
  }

  private handleError(error: HttpErrorResponse) {
    console.error('An error occurred:', error);
    return throwError(() => new Error(error.error?.message || 'Une erreur est survenue'));
  }

  // Add other methods as needed (get, update, delete, etc.)
}
