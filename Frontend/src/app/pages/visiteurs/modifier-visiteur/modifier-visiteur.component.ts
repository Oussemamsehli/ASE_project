import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';

import { VisiteurService } from '../../services/visiteur.service';
import { BadgeService, Badge } from '../../services/badge.service';
import { DestinationService, Destination } from '../../services/destination.service';
import { HistoriqueService, Historique } from '../../services/historique.service';
import { VisiteursApi } from '../../../core/api/visiteurs.api';

type Visiteur = {
  id: number;
  nom?: string;
  prenom?: string;
  cin?: string;
  dateNaissance?: string | null;
  badge?: { id: number; uid?: string } | null;
};

@Component({
  selector: 'app-modifier-visiteur',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, HttpClientModule],
  templateUrl: './modifier-visiteur.html',
  styleUrls: ['./modifier-visiteur.css']
})
export class ModifierVisiteurComponent implements OnInit {
  // DI
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly visiteurSrv = inject(VisiteurService);
  private readonly badgeSrv = inject(BadgeService);
  private readonly destSrv = inject(DestinationService);
  private readonly histoSrv = inject(HistoriqueService);
  private readonly visiteursApi = inject(VisiteursApi);

  id!: number;
  loading = false;
  saving  = false;
  working = false;

  error?: string;
  successMsg = '';

  model: Visiteur = { id: 0, nom: '', prenom: '', cin: '', dateNaissance: null };

  badges: Badge[] = [];
  destinations: Destination[] = [];

  selectedBadgeId: number | null = null;
  selectedDestinationId: number | null = null;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      this.error = 'Identifiant invalide';
      return;
    }
    this.id = id;
    this.loadAll();
  }

  private loadAll(): void {
    this.loading = true;
    this.visiteurSrv.get(this.id).subscribe({
      next: v => {
        this.model = v as any;
        this.selectedBadgeId = v?.badge?.id ?? null;
        this.loadBadges();
        this.loadDestinations();
        this.prefillCurrentDestination();
      },
      error: err => this.fail('Impossible de charger le visiteur', err),
      complete: () => (this.loading = false)
    });
  }

  private loadBadges(): void {
    this.badgeSrv.listDisponibles().subscribe({
      next: list => {
        const current = this.model?.badge?.id
          ? [{ id: this.model.badge.id!, uid: this.model.badge.uid ?? '', statut: 'Attribue' as any }]
          : [];
        const map = new Map<number, Badge>();
        [...current, ...list].forEach(b => b.id && map.set(b.id, b));
        this.badges = [...map.values()];
      },
      error: () => {
        // fallback: charge tout puis filtre "disponible"
        this.badgeSrv.list().subscribe({
          next: all => {
            const dispo = all.filter(b => (b.statut as any)?.toString().toLowerCase().includes('dispon'));
            const current = this.model?.badge?.id
              ? [{ id: this.model.badge.id!, uid: this.model.badge.uid ?? '', statut: 'Attribue' as any }]
              : [];
            const map = new Map<number, Badge>();
            [...current, ...dispo].forEach(b => b.id && map.set(b.id, b));
            this.badges = [...map.values()];
          },
          error: e2 => this.fail('Impossible de charger les badges', e2)
        });
      }
    });
  }

  private loadDestinations(): void {
    this.destSrv.list().subscribe({
      next: list => (this.destinations = list),
      error: err => this.fail('Impossible de charger les départements', err)
    });
  }

  private prefillCurrentDestination(): void {
    this.histoSrv.listByVisiteur(this.id).subscribe({
      next: (arr: Historique[]) => {
        const open = (arr || []).find(h => !h.dateSortie);
        this.selectedDestinationId = open?.destination?.id ?? null;
      }
    });
  }

  enregistrer(): void {
    if (!this.model?.id) return;
    this.error = undefined;
    this.saving = true;

    const payload = {
      nom: (this.model.nom ?? '').trim(),
      prenom: (this.model.prenom ?? '').trim(),
      cin: (this.model.cin ?? '').trim(),
      dateNaissance: this.model.dateNaissance
    };

    this.visiteurSrv.update(this.model.id, payload).subscribe({
      next: v => {
        this.model = v as any;
        this.toast('Modifications enregistrées ✅');
      },
      error: err => this.fail('Échec de la mise à jour', err),
      complete: () => (this.saving = false)
    });
  }

  /**
   * Affecte (ou retire) le badge sur l'ENTRÉE OUVERTE via PATCH /visiteurs/{id}/open-entry
   * - selectedBadgeId = null  => retrait du badge (le backend doit supporter badgeId:null)
   */
  appliquerBadge(): void {
    if (!this.model?.id) return;
    this.error = undefined;
    this.working = true;

    this.visiteursApi.updateOpenEntry(this.model.id, {
      badgeId: this.selectedBadgeId ?? null,
      // on peut aussi renvoyer la destination sélectionnée en même temps si souhaité
      destinationId: this.selectedDestinationId ?? undefined
    }).subscribe({
      next: res => {
        this.afterPatch('Badge mis à jour ✅');
      },
      error: err => this.fail('Échec mise à jour du badge', err),
      complete: () => (this.working = false)
    });
  }

  /**
   * Affecte la destination sur l'ENTRÉE OUVERTE via PATCH /visiteurs/{id}/open-entry
   */
  appliquerDestination(): void {
    if (!this.model?.id) return;
    if (this.selectedDestinationId == null) return;
    this.error = undefined;
    this.working = true;

    this.visiteursApi.updateOpenEntry(this.model.id, {
      destinationId: this.selectedDestinationId,
      // on peut renvoyer aussi le badge courant, au cas où tu veux forcer l’état synchronisé
      badgeId: this.selectedBadgeId ?? undefined
    }).subscribe({
      next: () => {
        this.afterPatch('Destination appliquée ✅');
      },
      error: err => this.fail('Échec lors de l’affectation de la destination', err),
      complete: () => (this.working = false)
    });
  }

  private afterPatch(success: string): void {
    // recharger la fiche + listes
    this.visiteurSrv.get(this.model.id).subscribe({
      next: v => {
        this.model = v as any;
        this.selectedBadgeId = v?.badge?.id ?? null;
        this.loadBadges();
        this.prefillCurrentDestination();
        this.toast(success);
      }
    });
  }

  getDestName(id: number | null): string {
    if (id == null) return '—';
    const d = this.destinations?.find(x => x.id === id);
    return d?.nom ?? '—';
  }

  private toast(msg: string): void {
    this.successMsg = msg;
    setTimeout(() => (this.successMsg = ''), 2500);
  }

  private fail(message: string, err?: unknown): void {
    console.error(message, err);
    this.error = message;
  }
}
