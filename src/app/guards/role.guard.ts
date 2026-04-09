import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    const user = this.authService.getCurrentUser();
    if (!user || !user.role) {
      return this.router.parseUrl('/login');
    }
    const allowedRoles = route.data['roles'] as string[];
    if (allowedRoles && allowedRoles.length > 0) {
      // Case-insensitive match
      if (!allowedRoles.map(r => r.toLowerCase()).includes(user.role.toLowerCase())) {
        // Redirect to error page
        return this.router.parseUrl('/unauthorized');
      }
    }
    return true;
  }
}
