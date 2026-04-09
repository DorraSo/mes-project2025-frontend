import { Routes } from '@angular/router';
import { RoleGuard } from './guards/role.guard';
import { UnauthorizedComponent } from './unauthorized/unauthorized.component';
import { LoginComponent } from './auth/login/login.component';
import { AdminMainComponent } from './admin/admin-main/admin-main.component';
import { UsersListComponent } from './admin/users-list/users-list.component';
import { AccueilComponent } from './admin/accueil/accueil.component';
import { ResponsableProductionMainComponent } from './ResponsableProduction/responsable-production-main/responsable-production-main.component';
import { TachesComponent } from './ResponsableProduction/taches/taches.component';
import { OperateurMainComponent } from './OperateurProduction/operateur-main/operateur-main.component';

import { ProduitComponent } from './admin/produit/produit.component';
import { LigneDeProductionComponent } from './admin/ligne-de-production/ligne-de-production.component';
import { OrdreProductionComponent } from './admin/ordre-production/ordre-production.component';
import { MachineComponent } from './admin/machine/machine.component';
import { ProductionComponent } from './ResponsableProduction/production/production.component';
import { IncidentComponent } from './OperateurProduction/incident/incident.component';
import { IncidentDetailsComponent } from './OperateurProduction/incident/incident-details.component';
import { IncidentResComponent } from './ResponsableProduction/incident/incidentRes.component';
import { IncidentResDetailsComponent } from './ResponsableProduction/incident/incidentRes-details.component';
import { OrdresComponent } from './OperateurProduction/ordres/ordres.component';
import { TaskDetailsComponent } from './OperateurProduction/ordres/task-details.component';
import { TechnicienMainComponent } from './technicien/technicien-main/technicien-main.component';
import { OrdreMaintenanceComponent } from './ResponsableProduction/incident/ordre-maintenance.component';
import { OrdresMaintenanceComponent } from './technicien/ordres-maintenance/ordres-maintenance.component';
import { OrdreMaintenanceDetailsComponent } from './technicien/ordres-maintenance/ordre-maintenance-details.component';
import { DashboardComponent } from './ResponsableProduction/dashboard/dashboard.component';

export const routes: Routes = [
  
  { path: 'login', component: LoginComponent },
  {
    path: 'admin',
    component: AdminMainComponent,
    canActivate: [RoleGuard],
    data: { roles: ['admin'] },
    children: [
      {
        path: 'users',
        component: UsersListComponent
      },
      {
        path: 'accueil',
        component: AccueilComponent
      },
      {
        path: 'ordre-production',
        component: OrdreProductionComponent
      },
      {
        path: 'produits',
        component: ProduitComponent
      },
      {
        path: 'machines',
        component: MachineComponent
      },
      {
        path: 'lignes-de-production',
        component: LigneDeProductionComponent
      },
    ]
  },
  {
    path: 'Responsable-production',
    component: ResponsableProductionMainComponent,
    canActivate: [RoleGuard],
    data: { roles: ['responsable de production'] },
    children:[
      {
        path: 'taches',
        component: TachesComponent
      },
      {
        path: 'production',
        component: ProductionComponent
      },
      {
        path: 'incident',
        component: IncidentResComponent
      },
      {
        path: 'incident/:id',
        component: IncidentResDetailsComponent
      },
      {
        path: 'incident/maintenance/new',
        component: OrdreMaintenanceComponent
      },
      {
        path: 'dashboard',
        component: DashboardComponent
      }
    ]
  },
  {
    path: 'Operateur-production',
    component: OperateurMainComponent,
    canActivate: [RoleGuard],
    data: { roles: ['operateur de production'] },
    children:[
      {
        path: 'incident',
        component: IncidentComponent
      },
      {
        path: 'incident/:id',
        component: IncidentDetailsComponent
      },
      {
        path: 'ordres',
        component: OrdresComponent
      },
      {
        path: 'ordres/task/:id',
        component: TaskDetailsComponent
      },
    ]
  },

  {
    path: 'Technicien',
    component: TechnicienMainComponent,
    canActivate: [RoleGuard],
    data: { roles: ['technicien'] },
    children:[
      {
        path: 'accueil',
        component: TechnicienMainComponent
      },
      {
        path: 'ordres-maintenance',
        component: OrdresMaintenanceComponent
      },
      {
        path: 'ordres-maintenance/details',
        component: OrdreMaintenanceDetailsComponent
      }
    ]
  },

  { path: 'unauthorized', component: UnauthorizedComponent },
  { path: '', redirectTo: 'admin', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' }
];
