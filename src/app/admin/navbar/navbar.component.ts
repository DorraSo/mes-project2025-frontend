import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { MesLogoComponent } from '../../mes-logo/mes-logo.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, NgbDropdownModule,MesLogoComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
  userPhotoUrl: string = 'app/assets/default-user.png';
  logoUrl: string = 'app/assets/mes.png';

  constructor(private router: Router, private authService: AuthService) {}

  goToAccueil() {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser && currentUser.role) {
      switch (currentUser.role.toLowerCase()) {
        case 'admin':
          this.router.navigate(['/admin/accueil']);
          break;
        case 'operateur de production':
          this.router.navigate(['/Operateur-production']);
          break;
        case 'responsable de production':
          this.router.navigate(['/Responsable-production']);
          break;
        
      }
    } 
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
