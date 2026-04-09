import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

interface MenuItem {
  icon: string;
  label: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent {
  menuItems: MenuItem[] = [
    { icon: 'bi-house', label: 'Accueil', route: '/Responsable-production/dashboard' },
    { icon: 'bi-list-task', label: 'Production', route: '/Responsable-production/production' },
    { icon: 'bi-list-task', label: 'Tâches', route: '/Responsable-production/taches' },
    { icon: 'bi-exclamation-triangle', label: 'Incidents', route: '/Responsable-production/incident' }
  ];
}
