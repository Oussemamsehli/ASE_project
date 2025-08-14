// src/app/pages/visiteurs/ajouter-visiteur.component.ts
import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AjouterVisiteurService,
  Visiteur,
  VisiteurPayload,
  Badge,
  Destination
} from '../../services/ajouter-visiteur.service';

@Component({
  selector: 'app-ajouter-visiteur',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './ajouter-visiteur.html',
  styleUrls: ['./ajouter-visiteur.css']
})
export class AjouterVisiteurComponent implements OnInit, AfterViewInit {
  // Champs
  nom = '';
  prenom = '';
  cin = '';
  dateNaissance: string | null = null; // yyyy-MM-dd

  // Option entrée immédiate
  enterNow = false;
  badgeId: number | null = null;
  destinationId: number | null = null;

  // État
  mode: 'ajouter' | 'modifier' = 'ajouter';
  idVisiteur: number | null = null;
  loading = false;
  loadingLists = false;
  error: string | null = null;

  // Listes
  badges: Badge[] = [];
  destinations: Destination[] = [];

  // refs
  @ViewChild('nomInput') nomInput!: ElementRef<HTMLInputElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly srv = inject(AjouterVisiteurService);

  ngOnInit(): void {
    // 1) Mode édition si /visiteurs/:id/...
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.mode = 'modifier';
      this.idVisiteur = +id;
      this.loadVisiteur(this.idVisiteur);
      return;
    }

    // 2) Mode ajout + pré-remplir CIN depuis ?cin=...
    const cinQP = this.route.snapshot.queryParamMap.get('cin');
    if (cinQP) {
      this.cin = cinQP;
      // focus nom (dans ngAfterViewInit pour être sûr que la vue est prête)
      setTimeout(() => this.nomInput?.nativeElement?.focus(), 0);
    }
  }

  ngAfterViewInit(): void {
    // Si pas de query param CIN, focus le premier champ au montage
    if (!this.cin) {
      setTimeout(() => this.nomInput?.nativeElement?.focus(), 0);
    }
  }

  private loadVisiteur(id: number) {
    this.loading = true;
    this.srv.getVisiteur(id).subscribe({
      next: (v: Visiteur) => {
        this.nom = v.nom ?? '';
        this.prenom = v.prenom ?? '';
        this.cin = v.cin ?? '';
        // si backend renvoie LocalDate -> "yyyy-MM-dd"
        this.dateNaissance = (v as any)?.dateNaissance ?? null;
        this.loading = false;
        setTimeout(() => this.nomInput?.nativeElement?.focus(), 0);
      },
      error: (err) => {
        console.error('Erreur chargement visiteur', err);
        this.loading = false;
        alert('Erreur : visiteur introuvable.');
        this.router.navigate(['/visiteurs']);
      }
    });
  }

  onToggleEnterNow() {
    if (this.enterNow) this.fetchLists();
  }

  /** Charge /badge?statut=Disponible ; si vide, montre tous pour debug */
  private fetchLists() {
    this.loadingLists = true;

    // Badges disponibles
    this.srv.listBadgesDisponibles().subscribe({
      next: (bs) => {
        this.badges = bs ?? [];
        if (this.badges.length === 0) {
          // Debug: affiche tous les badges pour comprendre
          this.srv.listBadges().subscribe({
            next: (all) => {
              if ((all ?? []).length > 0) {
                this.badges = all!;
                this.error = '⚠️ Aucun badge en statut "Disponible". Affichage de tous les badges pour debug.';
              } else {
                this.error = 'Aucun badge trouvé. Vérifie la base.';
              }
              this.loadingLists = false;
            },
            error: () => {
              this.loadingLists = false;
              this.error = 'Erreur lors du chargement des badges.';
            }
          });
        } else {
          this.loadingLists = false;
        }
      },
      error: (e) => {
        console.error(e);
        this.loadingLists = false;
        this.error = 'Erreur lors du chargement des badges.';
      }
    });

    // Destinations
    this.srv.listDestinations().subscribe({
      next: (ds) => { this.destinations = ds; },
      error: (e) => { console.error(e); }
    });
  }

  enregistrerVisiteur(): void {
    this.error = null;

    if (!this.nom.trim() || !this.prenom.trim() || !this.cin.trim()) {
      this.error = 'Veuillez remplir Nom, Prénom et CIN.';
      return;
    }
    if (this.enterNow && (!this.badgeId || !this.destinationId)) {
      this.error = 'Sélectionnez un badge et une destination pour l’entrée immédiate.';
      return;
    }

    // Étendre le payload pour inclure dateNaissance (compatible même si l'interface n'est pas encore MAJ)
    const payload: (VisiteurPayload & { dateNaissance?: string | null }) = {
      nom: this.nom.trim(),
      prenom: this.prenom.trim(),
      cin: this.cin.trim(),
      dateNaissance: this.dateNaissance || undefined
    };

    this.loading = true;

    if (this.mode === 'ajouter') {
      const req$ = this.enterNow && this.badgeId && this.destinationId
        ? this.srv.createWithEnterNow(payload, this.badgeId, this.destinationId)
        : this.srv.create(payload);

      req$.subscribe({
        next: () => {
          this.loading = false;
          alert('✅ Visiteur ajouté avec succès.');
          this.router.navigate(['/visiteurs']);
        },
        error: (err) => this.handleHttpError(err)
      });
      return;
    }

    if (this.mode === 'modifier' && this.idVisiteur !== null) {
      this.srv.update(this.idVisiteur, payload).subscribe({
        next: () => {
          this.loading = false;
          alert('✅ Modifications enregistrées.');
          this.router.navigate(['/visiteurs']);
        },
        error: (err) => this.handleHttpError(err)
      });
    }
  }

  private handleHttpError(err: any) {
    console.error('HTTP error', err);
    this.loading = false;

    const msg =
      err?.error?.message ??
      err?.error?.error ??
      (typeof err?.error === 'string' ? err.error : null) ??
      'Une erreur est survenue.';

    if (msg?.toLowerCase().includes('cin')) {
      alert('❌ CIN déjà utilisé ou invalide.');
    } else if (msg?.toLowerCase().includes('badge') && msg?.toLowerCase().includes('disponible')) {
      alert('❌ Le badge sélectionné n’est pas disponible.');
    } else {
      alert('❌ ' + msg);
    }
  }
}
