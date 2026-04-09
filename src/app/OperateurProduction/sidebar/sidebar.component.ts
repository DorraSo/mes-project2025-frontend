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
  styleUrls: ['./sidebar.component.css'],
  
})
export class SidebarComponent {
  menuItems: MenuItem[] = [
    { icon: 'bi-house-door', label: 'Accueil', route: '/Operateur-production' },
    { icon: 'bi-tools', label: 'Incidents', route: '/Operateur-production/incident' },
    { icon: 'bi-tools', label: 'Ordres', route: '/Operateur-production/ordres' },
    
    
  ];
}
