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
    { icon: 'bi-house-door', label: 'Accueil', route: '/Responsable-production' },
    { icon: 'bi-list-check', label: 'Taches', route: '/Responsable-production/taches' },
    { icon: 'bi-exclamation-circle', label: 'Réclamations', route: '/Responsable-production/reclamation' },
    { icon: 'bi-gear', label: 'Paramètres', route: '/admin/settings' },
];

}
