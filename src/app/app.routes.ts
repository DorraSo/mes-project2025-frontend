import { Routes } from '@angular/router';
import { LoginComponent } from './auth/login/login.component';
import { AdminMainComponent } from './admin/admin-main/admin-main.component';
import { UsersListComponent } from './admin/users-list/users-list.component';
import { AccueilComponent } from './admin/accueil/accueil.component';
import { ResponsableProductionMainComponent } from './ResponsableProduction/responsable-production-main/responsable-production-main.component';
import { TachesComponent } from './ResponsableProduction/taches/taches.component';
import { ReclamationComponent } from './ResponsableProduction/reclamation/reclamation.component';
import { OperateurMainComponent } from './OperateurProduction/operateur-main/operateur-main.component';
import { MachinesComponent } from './OperateurProduction/machines/machines.component';


export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: 'admin',
    component: AdminMainComponent,
    children: [
      {
        path: 'users',
        component: UsersListComponent
      },
      {
        path: 'accueil',
        component: AccueilComponent
      }
    ]
  },
  {
    path: 'Responsable-production',
    component: ResponsableProductionMainComponent,
    children:[
      {
        path: 'taches',
        component: TachesComponent
      },
      {
        path: 'reclamation',
        component: ReclamationComponent
      }
    ]
  },
  {
    path: 'Operateur-production',
    component: OperateurMainComponent,
    children:[
      {
        path: 'machines',
        component: MachinesComponent
      }
    ]
  },
  { path: '', redirectTo: 'admin', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' }
];