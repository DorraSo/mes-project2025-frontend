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
    { icon: 'bi-house-door', label: 'Accueil', route: '/Operateur-production/machines' },
    { icon: 'bi-tools', label: 'Machines', route: '/Operateur-production/machines' },
    { icon: 'bi-diagram-3', label: 'Ligne de Production', route: '/Operateur-production/ligne-de-production' },
    { icon: 'bi-diagram-3', label: 'Produit', route: '/Operateur-production/produits' }
  ];
}
