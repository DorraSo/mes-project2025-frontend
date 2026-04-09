import { Component, OnInit } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-mes-logo',
  imports: [CommonModule],
  templateUrl: './mes-logo.component.html',
  styleUrl: './mes-logo.component.css',
  standalone: true
})
export class MesLogoComponent implements OnInit {
  userRole: string = '';

  constructor(private authService: AuthService) {}

  get roleFirstWord(): string {
    return this.userRole.split(' ')[0] || this.userRole;
  }

  ngOnInit() {
    const currentUser = this.authService.getCurrentUser();
    this.userRole = currentUser?.role || '';
  }
}
