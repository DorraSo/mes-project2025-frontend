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
    { icon: 'bi-house-door', label: 'Accueil', route: '/admin/accueil' },
    { icon: 'bi-person', label: 'Utilisateurs', route: '/admin/users' },
    { icon: 'bi-box', label: 'Produits', route: '/admin/produits' },
    { icon: 'bi-diagram-3', label: 'Lignes de production', route: '/admin/lignes-de-production' },
    { icon: 'bi-gear', label: 'Machines', route: '/admin/machines' },
    { icon: 'bi-clipboard-data', label: 'Ordre de production', route: '/admin/ordre-production' }
  ];
}
