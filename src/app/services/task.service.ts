import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { User } from './user.service';
import { Machine } from '../models/machine.model';

export interface OrdreDeProduction {
  id: number;
  nom: string; // Added order name
  statut: string;
  ligneDeProduction: {
    id: number;
    nom: string; // Added production line name
    machines: Machine[];
  };
}

export interface Tache {
  id?: number;
  operateur: User;
  machine: Machine;
  ordreDeProduction: OrdreDeProduction;
  dateDebutEstime: string;
  dateDebut: string;
  dateFinEstime: string;
  dateFin: string;
  statut: string;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private apiUrl = `http://localhost:8081/taches`;

  constructor(private http: HttpClient) { }

  getTasks(): Observable<Tache[]> {
    return this.http.get<Tache[]>(this.apiUrl);
  }

  getTasksByOperator(operatorId: number): Observable<Tache[]> {
    return this.http.get<Tache[]>(`${this.apiUrl}/by-operateur/${operatorId}`);
  }

  getTaskById(id: number): Observable<Tache> {
    return this.http.get<Tache>(`${this.apiUrl}/${id}`);
  }

  createTask(tache: Tache): Observable<Tache> {
    return this.http.post<Tache>(this.apiUrl, tache);
  }

  updateTask(id: number, tache: Tache): Observable<Tache> {
    return this.http.put<Tache>(`${this.apiUrl}/${id}`, tache);
  }

  deleteTask(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

} 