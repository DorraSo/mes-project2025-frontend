import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface User {
  id?: number;
  email: string;
  password?: string;
  nom?: string;
  prenom?: string;
  role?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:8081';
  private readonly USER_KEY = 'currentUser';

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<any> {
    const loginData = {
      email: email,
      password: password
    };

    return this.http.post(`${this.apiUrl}/auth/login`, loginData, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      })
    }).pipe(
      map((response: any) => {
        if (response && response.email) {
          this.saveUser(response);
          return { success: true, user: response };
        }
        return { success: false, error: 'Invalid email or password' };
      })
    );
  }

  saveUser(user: User): void {
    // Remove password before saving to localStorage
    const { password, ...userWithoutPassword } = user;
    localStorage.setItem(this.USER_KEY, JSON.stringify(userWithoutPassword));
  }

  getCurrentUser(): User | null {
    const userStr = localStorage.getItem(this.USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  }

  isLoggedIn(): boolean {
    return !!this.getCurrentUser();
  }

  logout(): void {
    localStorage.removeItem(this.USER_KEY);
    console.log('User logged out');
  }

  register(email: string, password: string, nom: string, prenom: string, role: string): Observable<any> {
    const userData = {
      email: email,
      password: password,
      nom: nom,
      prenom: prenom,
      role: role
    };

    return this.http.post(`${this.apiUrl}/auth/register`, userData);
  }
}