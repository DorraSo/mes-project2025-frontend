import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:8081/mes/api';

  constructor(private http: HttpClient) {}

  login(username: string, password: string) {
    return this.http.post<any>(`${this.apiUrl}/auth/login`, { username, password })
      .pipe(
        tap(response => {
          console.log('Login response:', response);
          
          // Store the entire response if it contains roles or other user info
          if (response.token) {
            localStorage.setItem('token', response.token);
            
            // Try to decode and log the token info
            try {
              const tokenParts = response.token.split('.');
              const payload = JSON.parse(atob(tokenParts[1]));
              console.log('Login token payload:', {
                subject: payload.sub,
                roles: payload.roles || payload.authorities || 'no roles',
                expiration: payload.exp ? new Date(payload.exp * 1000).toISOString() : 'no expiration'
              });
            } catch (e) {
              console.error('Error decoding login token:', e);
            }
          }
          
          // Store any additional user info if present
          if (response.roles || response.authorities) {
            localStorage.setItem('userRoles', JSON.stringify(response.roles || response.authorities));
          }
        })
      );
  }

  getUserRoles(): string[] {
    const roles = localStorage.getItem('userRoles');
    return roles ? JSON.parse(roles) : [];
  }

  hasRole(role: string): boolean {
    const roles = this.getUserRoles();
    return roles.includes(role);
  }

  getToken(): string | null {
    const token = localStorage.getItem('token');
    console.log('Getting token:', {
      exists: !!token,
      length: token?.length
    });
    return token;
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      const tokenParts = token.split('.');
      const payload = JSON.parse(atob(tokenParts[1]));
      const expiration = payload.exp * 1000; // Convert to milliseconds
      return Date.now() < expiration;
    } catch {
      return false;
    }
  }

  logout() {
    localStorage.removeItem('token');
  }

  isLoggedIn(): boolean {
    const token = localStorage.getItem('token');
    return !!token;
  }
}