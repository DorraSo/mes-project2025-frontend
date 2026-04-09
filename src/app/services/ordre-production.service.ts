import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';


@Injectable({
  providedIn: 'root'
})
export class OrdreProductionService {
  private apiUrl = `http://localhost:8081/ordre-de-production`;

  constructor(private http: HttpClient) {}

  getOrdres(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  getOrdresByResponsable(responsableId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/by-responsable/${responsableId}`);
  }

  getOrdreById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  createOrdre(ordre: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, ordre);
  }

  updateOrdre(id: number, ordre: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, ordre);
  }

  deleteOrdre(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}