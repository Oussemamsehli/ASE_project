import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService, UserRole } from './auth.service';

export const roleGuard = (...allowed: UserRole[]): CanActivateFn => {
  return (_route, _state) => {
    const auth   = inject<AuthService>(AuthService);
    const router = inject(Router);

    // 1) connecté ?
    if (!auth.isAuthenticated()) {
      return router.parseUrl('/login');
    }

    // 2) normaliser le rôle
    const raw = auth.getRole();
    const normalized = raw ? (String(raw).toUpperCase().replace(/^ROLE_/, '') as UserRole) : null;

    // 3) autorisation (si allowed vide => accès libre)
    const ok = allowed.length === 0 || (normalized != null && allowed.includes(normalized));

    // (debug) décommente si besoin :
    // console.debug('[roleGuard]', { allowed, raw, normalized, ok });

    return ok ? true : router.parseUrl('/dashboard');
  };
};
