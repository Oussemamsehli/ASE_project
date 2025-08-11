// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { roleGuard } from './core/auth/role.guard';

export const routes: Routes = [
  // ===== Login (public)
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.component').then(m => m.LoginComponent),
  },

  // ===== Shell + pages protégées
  {
    path: '',
    loadComponent: () =>
      import('./layouts/admin-layout/admin-layout.component')
        .then(m => m.AdminLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      // Dashboard (ADMIN + AGENT)
      {
        path: 'dashboard',
        canActivate: [roleGuard('ADMIN', 'AGENT')],
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component')
            .then(m => m.DashboardComponent),
      },

      // Visiteurs
      {
        path: 'visiteurs',
        canActivate: [roleGuard('ADMIN', 'AGENT')],
        loadComponent: () =>
          import('./pages/visiteurs/visiteurs.component')
            .then(m => m.VisiteursComponent),
      },
      {
        path: 'ajouter-visiteur',
        canActivate: [roleGuard('ADMIN', 'AGENT')],
        loadComponent: () =>
          import('./pages/visiteurs/ajouter-visiteur/ajouter-visiteur.component')
            .then(m => m.AjouterVisiteurComponent),
      },
      {
        path: 'visiteurs/add',
        canActivate: [roleGuard('ADMIN', 'AGENT')],
        loadComponent: () =>
          import('./pages/visiteurs/ajouter-visiteur/ajouter-visiteur.component')
            .then(m => m.AjouterVisiteurComponent),
      },
      {
        path: 'visiteurs/modifier/:id',
        canActivate: [roleGuard('ADMIN', 'AGENT')],
        loadComponent: () =>
          import('./pages/visiteurs/modifier-visiteur/modifier-visiteur.component')
            .then(m => m.ModifierVisiteurComponent),
      },

      // Historique (ADMIN only)
      {
        path: 'historique',
        canActivate: [roleGuard('ADMIN')], // 🔒 global = ADMIN-only
        loadComponent: () =>
          import('./pages/historique/historique.component')
            .then(m => m.HistoriqueComponent),
      },
      {
        path: 'historique/visiteur/:id',
        canActivate: [roleGuard('ADMIN', 'AGENT')], // ✅ ADMIN + AGENT
        loadComponent: () =>
          import('./pages/historique/historique.component')
            .then(m => m.HistoriqueComponent),
      },

      // Badges
      {
        path: 'badges',
        canActivate: [roleGuard('ADMIN', 'AGENT')],
        loadComponent: () =>
          import('./pages/badges/badges.component')
            .then(m => m.BadgesComponent),
      },
      {
        path: 'badges/add',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./pages/badges/ajouter-badge/ajouter-badge.component')
            .then(m => m.AjouterBadgeComponent),
      },
      {
        path: 'badges/edit/:id',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./pages/badges/ajouter-badge/ajouter-badge.component')
            .then(m => m.AjouterBadgeComponent),
      },

      // ===== Destinations
      {
        path: 'destinations',
        canActivate: [roleGuard('ADMIN', 'AGENT')],
        loadComponent: () =>
          import('./pages/destinations/destinations-list.component')
            .then(m => m.DestinationsListComponent),
      },
      {
        path: 'destinations/add',
        canActivate: [roleGuard('ADMIN', 'AGENT')], // ✅ autorise les 2 rôles
        loadComponent: () =>
          import('./pages/destinations/destination-form.component')
            .then(m => m.DestinationFormComponent),
      },
      {
        path: 'destinations/edit/:id',
        canActivate: [roleGuard('ADMIN', 'AGENT')], // ✅ idem
        loadComponent: () =>
          import('./pages/destinations/destination-form.component')
            .then(m => m.DestinationFormComponent),
      },
      { path: 'ajouter-destination', redirectTo: 'destinations/add', pathMatch: 'full' },
    ],
  },

  // Catch-all
  { path: '**', redirectTo: '' },
];
