import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = localStorage.getItem('token');
    
    console.log('Original Request:', {
      url: request.url,
      headers: request.headers.keys(),
      hasToken: !!token
    });

    if (token) {
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });

      console.log('Modified Request:', {
        url: request.url,
        headers: request.headers.keys(),
        authHeader: request.headers.get('Authorization')?.substring(0, 20) + '...'
      });
    }

    return next.handle(request);
  }
}

// Export the interceptor function
export const authInterceptor = (req: HttpRequest<any>, next: HttpHandler) => {
  return new AuthInterceptor().intercept(req, next);
}; 