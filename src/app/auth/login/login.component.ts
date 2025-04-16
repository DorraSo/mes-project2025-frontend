import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email: string = '';
  password: string = '';
  errorMessage: string = '';

  constructor(private authService: AuthService, private router: Router) {}

  onSubmit() {
    if (!this.email || !this.password) {
      this.errorMessage = 'Please fill in all fields';
      return;
    }

    this.errorMessage = '';
    console.log('Attempting login with:', { email: this.email, password: this.password });

    this.authService.login(this.email, this.password).subscribe({
      next: (response) => {  
        console.log('Login response:', response);
        if (response.success) {
          const user = this.authService.getCurrentUser();
          console.log('Logged in user:', user);
          
          // Route based on user role
          if (user?.role) {
            const role = user.role.toLowerCase();
            switch (role) {
              case 'manager':
                this.router.navigate(['/admin/accueil']);
                break;
              case 'opérateur de production':
                this.router.navigate(['/Operateur-production/machines']);
                break;
              case 'chef de production':
                this.router.navigate(['/Responsable-production/taches']);
                break;
              default:
                this.router.navigate(['/admin/accueil']); // Default route
                break;
            }
          } else {
            this.router.navigate(['/admin/accueil']); // Fallback route
          }
        } else {
          this.errorMessage = 'Login failed';
        }
      },
      error: (error) => {
        console.error('Login error:', error);
        if (error.status === 401) {
          this.errorMessage = 'Invalid email or password';
        } else if (error.status === 0) {
          this.errorMessage = 'Server is not responding';
        } else {
          this.errorMessage = error.error || 'An error occurred';
        }
      }
    });
  }

  forgotPassword() {
    alert('Fonctionnalité "Mot de passe oublié" non implémentée.');
  }

  createAccount() {
    this.router.navigate(['/register']);
  }
}