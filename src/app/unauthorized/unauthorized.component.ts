import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-unauthorized',
  template: `
    <div class="container mt-5 text-center">
      <h1 class="display-4 text-danger">Accès refusé</h1>
      <p class="lead">Vous n'avez pas la permission d'accéder à cette page.</p>
      <button class="btn btn-primary mt-3" (click)="goToHome()">Retour à l'accueil</button>
    </div>
  `
})
export class UnauthorizedComponent {
  constructor(private router: Router) {}
  goToHome() {
    // Check user role and redirect to correct main page
    const userStr = localStorage.getItem('currentUser');
    const user = userStr ? JSON.parse(userStr) : null;
    if (user && user.role) {
      switch (user.role.toLowerCase()) {
        case 'admin':
          this.router.navigate(['/admin/accueil']);
          break;
        case 'operateur de production':
          this.router.navigate(['/Operateur-production']);
          break;
        case 'responsable de production':
          this.router.navigate(['/Responsable-production']);
          break;
        default:
          this.router.navigate(['/login']);
      }
    } else {
      this.router.navigate(['/login']);
    }
  }
}
