// src/app/pages/dashboard/dashboard.component.ts
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { take } from 'rxjs/operators';

// Barre de filtres globale (période)
import { FiltersBarComponent } from './filters-bar.component';

// KPI
import { KpiCardsComponent } from './kpi-cards.component';

// Charts
import { Entries24hChartComponent } from './charts/entries-24h-chart';
import { Visits7dChartComponent } from './charts/visits-7d-chart';
import { DestinationShareChartComponent } from './charts/destination-share-chart';

// Directive rôles
import { HasAnyRoleDirective } from '../../shared/has-any-role.directive';

// Tables
import { PresencesTableComponent } from './tables/presences-table';
import { OverdueTableComponent } from './tables/overdue-table';
import { TopVisitorsTableComponent } from './tables/top-visitors-table';

// Barre de scan + API
import { ScanBarComponent } from '../../widgets/scan-bar/scan-bar.component';
import { VisiteursApi, ScanResult } from '../../core/api/visiteurs.api';

// Toast Angular Material
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

// (optionnel) si tu as un service d’état pour rafraîchir les widgets
import { DashboardStateService } from './dashboard-state.service';

// ✅ Admin API (reset DB)
import { AdminService } from '../../core/api/admin.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    HasAnyRoleDirective,

    // Barre de scan
    ScanBarComponent,

    // Filtres globaux
    FiltersBarComponent,

    // KPI
    KpiCardsComponent,

    // Charts
    Entries24hChartComponent,
    Visits7dChartComponent,
    DestinationShareChartComponent,

    // Tables
    PresencesTableComponent,
    OverdueTableComponent,
    TopVisitorsTableComponent,

    // Toasts
    MatSnackBarModule,
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class DashboardComponent {
  private readonly api = inject(VisiteursApi);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);
  private readonly state = inject(DashboardStateService, { optional: true });

  // ✅ service admin (reset)
  private readonly admin = inject(AdminService);

  /**
   * Bouton ADMIN: Reset DB (visiteurs + historique)
   * Appelé depuis le template via (click)="confirmReset()"
   */
  async confirmReset() {
    const ok = window.confirm(
      '⚠️ Cette opération va supprimer TOUS les visiteurs et TOUT l’historique.\n' +
      'Action RÉVERSIBLE uniquement par restauration de sauvegarde.\n\n' +
      'Continuer ?'
    );
    if (!ok) return;

    try {
      await this.admin.resetData();
      this.snack.open('Base réinitialisée avec succès ✅', 'OK', { duration: 2500, panelClass: ['snack-success'] });
      this.refreshWidgets();
    } catch (e: any) {
      console.error(e);
      this.snack.open('Échec du reset ❌', 'Fermer', { duration: 3000, panelClass: ['snack-error'] });
    }
  }

  /**
   * Appelé par <scan-bar (scanned)="onScanned($event)">
   * - POST /sim/scan?cin=... -> ScanResult
   *   ENTREE : ouvre la page modifier-visiteur pour attribuer badge + destination
   *   SORTIE : ferme l’historique, libère badge → rafraîchir KPI/tables
   *   400 + {action:'ERREUR', message:'VISITEUR_INCONNU'} : redirige vers /ajouter-visiteur?cin=...
   *   409 : conflit (ex: badge déjà attribué)
   */
  onScanned(cin: string) {
    const norm = (cin ?? '').trim().replace(/\s+/g, '');
    if (!norm) return;

    this.api.scan(norm).pipe(take(1)).subscribe({
      next: (res: ScanResult) => this.handleScanResult(res),
      error: (err) => this.handleScanError(err, norm),
    });
  }

  private handleScanResult(res: ScanResult) {
    switch (res.action) {
      case 'ENTREE': {
        this.snack.open(res.message || 'Entrée enregistrée — compléter badge & destination', 'OK', {
          duration: 2500,
          panelClass: ['snack-success'],
        });
        if (res.visiteurId) {
          this.router.navigate(['/visiteurs/modifier', res.visiteurId]);
        }
        this.refreshWidgets();
        break;
      }

      case 'SORTIE': {
        this.snack.open(res.message || 'Sortie enregistrée', 'OK', {
          duration: 2500,
          panelClass: ['snack-success'],
        });
        this.refreshWidgets();
        break;
      }

      case 'ERREUR': {
        const msg = res.message || 'Erreur';
        if ((msg || '').includes('VISITEUR_INCONNU')) {
          this.snack.open('Visiteur inconnu — ouverture du formulaire…', 'OK', {
            duration: 2200,
            panelClass: ['snack-info'],
          });
          this.router.navigate(['/ajouter-visiteur'], { queryParams: { cin: res.cin || '' } });
        } else {
          this.snack.open(msg, 'Fermer', { duration: 3000, panelClass: ['snack-error'] });
        }
        break;
      }

      case 'CONFLIT': {
        this.snack.open(res.message || 'Conflit détecté', 'Fermer', {
          duration: 3500,
          panelClass: ['snack-warn'],
        });
        break;
      }

      default: {
        this.snack.open('Réponse inconnue du scan', 'Fermer', { duration: 2500 });
        break;
      }
    }
  }

  /** Gestion des erreurs HTTP (400/401/409…) */
  private handleScanError(err: any, cinNorm: string) {
    const status = err?.status as number | undefined;
    const body = err?.error as Partial<ScanResult> | any;
    const msg = (body?.message as string | undefined) || err?.message || 'Erreur scan';

    if (status === 400 && (body?.message === 'VISITEUR_INCONNU' || body?.action === 'ERREUR')) {
      this.snack.open('Visiteur inconnu — ouverture du formulaire…', 'OK', {
        duration: 2200,
        panelClass: ['snack-info'],
      });
      this.router.navigate(['/ajouter-visiteur'], { queryParams: { cin: body?.cin || cinNorm } });
      return;
    }

    if (status === 409) {
      this.snack.open(msg || 'Conflit lors du scan', 'Fermer', {
        duration: 3000,
        panelClass: ['snack-error'],
      });
      return;
    }

    if (status === 401) {
      this.snack.open('Session expirée — reconnectez-vous', 'OK', {
        duration: 2500,
        panelClass: ['snack-error'],
      });
      this.router.navigateByUrl('/login');
      return;
    }

    this.snack.open(msg, 'Fermer', { duration: 3000, panelClass: ['snack-error'] });
  }

  /** Rafraîchit KPI + tableaux si le service existe */
  private refreshWidgets() {
    // Décommente si tu as un service global d’état :
    // this.state?.refreshAll();
  }
}
