import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms'; // Import FormsModule
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true, 
  imports: [FormsModule, CommonModule], 
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  username: string = ''; 
  password: string = ''; 

  constructor(private authService: AuthService, private router: Router) {}

  // Handle form submission
  onSubmit() {
    const loginData = {
      username: this.username,
      password: this.password
    };
    
    console.log('Sending login request with:', loginData);
    
    this.authService.login(this.username, this.password).subscribe({
      next: (response) => {
        console.log('Login successful, raw response:', response);
        console.log('Response type:', typeof response);
        console.log('Response structure:', {
          hasData: !!response,
          keys: response ? Object.keys(response) : [],
          isObject: typeof response === 'object',
          fullResponse: JSON.stringify(response, null, 2)
        });
        
        // Try to handle the response
        if (response) {
          // Log every top-level property
          Object.entries(response).forEach(([key, value]) => {
            console.log(`Property "${key}":`, value);
          });
          
          // Store token if found
          const token = response.token || 
                       response.access_token || 
                       response.accessToken || 
                       response.jwt;
          
          if (token) {
            localStorage.setItem('token', token);
            console.log('Token stored successfully');
            this.router.navigate(['/admin/accueil']);
          } else {
            console.error('No token found in response');
            alert('Login successful but no token received. Please check server response.');
          }
        }
      },
      error: (error) => {
        console.error('Login request failed:', {
          error: error,
          status: error.status,
          message: error.message,
          body: error.error
        });
        alert('Login failed. Please check console for details.');
      }
    });
  }

  // Handle "Forgot Password" click
  forgotPassword() {
    alert('Fonctionnalité "Mot de passe oublié" non implémentée.');
  }

  // Handle "Create Account" click
  createAccount() {
    this.router.navigate(['/register']); // Redirect to registration page
  }
}