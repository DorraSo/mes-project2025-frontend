import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Machine } from '../models/machine.model';

@Injectable({
  providedIn: 'root'
})
export class MachineService {
  private apiUrl = 'http://localhost:8081/api/machines';

  constructor(private http: HttpClient) { }

  getAllMachines(): Observable<Machine[]> {
    return this.http.get<Machine[]>(this.apiUrl);
  }

  createMachine(machine: Machine): Observable<Machine> {
    return this.http.post<Machine>(this.apiUrl, machine);
  }

  updateMachine(machine: Machine): Observable<Machine> {
    return this.http.put<Machine>(`${this.apiUrl}/${machine.serialNumber}`, machine);
  }

  deleteMachine(machine: Machine): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${machine.serialNumber}`);
  }
}
