import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home.component';
import { VisiteursComponent } from './pages/visiteurs/visiteurs.component';
import { AjouterVisiteurComponent } from './pages/visiteurs/ajouter-visiteur/ajouter-visiteur.component';
import { HistoriqueComponent } from './pages/historique/historique.component';

// ⬇️ AJOUTS
import { BadgesComponent } from './pages/badges/badges.component';
import { AjouterBadgeComponent } from './pages/badges/ajouter-badge/ajouter-badge.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },

  { path: 'visiteurs', component: VisiteursComponent },
  { path: 'ajouter-visiteur', component: AjouterVisiteurComponent },
  { path: 'visiteurs/modifier/:id', component: AjouterVisiteurComponent },

  { path: 'historique', component: HistoriqueComponent },
  { path: 'historique/:id', component: HistoriqueComponent },

  // ⬇️ ROUTES BADGE
  { path: 'badges', component: BadgesComponent },
  { path: 'badges/add', component: AjouterBadgeComponent },
  { path: 'badges/edit/:id', component: AjouterBadgeComponent },

  // (optionnel mais recommandé)
  { path: '**', redirectTo: '' }
];
