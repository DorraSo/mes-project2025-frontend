import { Component } from '@angular/core';
import { NavbarComponent } from '../../admin/navbar/navbar.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-operateur-main',
  imports: [CommonModule,RouterModule,NavbarComponent,SidebarComponent],
  templateUrl: './operateur-main.component.html',
  styleUrl: './operateur-main.component.css'
})
export class OperateurMainComponent {

}
