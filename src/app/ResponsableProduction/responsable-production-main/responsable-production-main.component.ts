import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NavbarComponent } from '../../admin/navbar/navbar.component';
import { SidebarComponent } from '../sidebar/sidebar.component';


@Component({
  selector: 'app-responsable-production-main',
  imports: [CommonModule, RouterModule, NavbarComponent, SidebarComponent],
  templateUrl: './responsable-production-main.component.html',
  styleUrl: './responsable-production-main.component.css'
})
export class ResponsableProductionMainComponent {

} 
