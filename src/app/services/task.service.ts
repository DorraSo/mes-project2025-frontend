import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';


interface ApiTask {
  id: number;
  nom: string;
  date: string;
  periode: string;
  user: {
    id: number;
    [key: string]: any;
  };
  color?: string;
}

export interface Task {
  id: number;
  userId: number;
  date: string; // YYYY-MM-DD format
  period: string; // e.g., "9h-10h"
  taskName: string;
  color?: string;
}
@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private apiUrl = `http://localhost:8081/api/taches`;

  constructor(private http: HttpClient) { }

  getTasks(): Observable<Task[]> {
    return this.http.get<ApiTask[]>(this.apiUrl).pipe(
      map((tasks: ApiTask[]) => tasks.map((task: ApiTask) => ({
        id: task.id,
        userId: task.user.id,
        date: task.date,
        period: task.periode,
        taskName: task.nom,
        color: task.color
      })))
    );
  }

  getTaskById(id: number): Observable<Task> {
    return this.http.get<Task>(`${this.apiUrl}/${id}`);
  }

  createTask(task: Task): Observable<Task> {
    return this.http.post<Task>(this.apiUrl, task);
  }

  updateTask(id: number, task: Task): Observable<Task> {
    // Convert Task to ApiTask format
    const apiTask: ApiTask = {
      id: task.id,
      nom: task.taskName,
      date: task.date,
      periode: task.period,
      user: {
        id: task.userId
      },
      color: task.color
    };

    return this.http.put<ApiTask>(`${this.apiUrl}/${id}`, apiTask).pipe(
      map((response: ApiTask) => ({
        id: response.id,
        userId: response.user.id,
        date: response.date,
        period: response.periode,
        taskName: response.nom,
        color: response.color
      }))
    );
  }

  copyTask(task: Task): Observable<Task> {
    // Create a new task with the same properties
    const apiTask = {
      nom: task.taskName,
      date: task.date,
      periode: task.period,
      user: {
        id: task.userId
      },
      color: task.color
    };

    return this.http.post<ApiTask>(`${this.apiUrl}`, apiTask).pipe(
      map((response: ApiTask) => ({
        id: response.id,
        userId: response.user.id,
        date: response.date,
        period: response.periode,
        taskName: response.nom,
        color: response.color
      }))
    );
  }

  deleteTask(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  getTasksByUserId(userId: number): Observable<Task[]> {
    return this.http.get<Task[]>(`${this.apiUrl}/user/${userId}`);
  }

  getTasksByDateRange(startDate: Date, endDate: Date): Observable<Task[]> {
    return this.http.get<Task[]>(`${this.apiUrl}/date-range`, {
      params: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      }
    });
  }
} 