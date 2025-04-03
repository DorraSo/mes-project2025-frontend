import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { MesLogoComponent } from '../../mes-logo/mes-logo.component';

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

  logout() {
    console.log('Logout clicked');
  }
}
