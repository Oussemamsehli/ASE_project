// src/app/core/auth/auth.interceptor.ts
import { Injectable, inject } from '@angular/core';
import {
  HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HTTP_INTERCEPTORS
} from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { AuthService } from './auth.service';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private auth = inject(AuthService);
  private router = inject(Router);

  private isAuthRoute(url: string): boolean {
    // Seules les routes d'auth sont publiques
    return url.includes('/auth/');
  }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const url = req.url || '';
    const token = this.auth.getToken();

    // Ne pas ajouter de header sur /auth/*
    if (this.isAuthRoute(url) || !token) {
      return next.handle(req);
    }

    const authReq = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });

    return next.handle(authReq).pipe(
      // optionnel : gestion centralisée 401
      catchError((err) => {
        if (err?.status === 401 && !this.isAuthRoute(url)) {
          // token invalide/expiré
          this.auth.logout?.(); // si tu as une méthode
          this.router.navigate(['/login'], { queryParams: { expired: 1 } });
        }
        throw err;
      })
    );
  }
}

export const AUTH_INTERCEPTOR_PROVIDER = {
  provide: HTTP_INTERCEPTORS,
  useClass: AuthInterceptor,
  multi: true,
};
