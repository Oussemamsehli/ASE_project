import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BadgeService, Badge, BadgeStatut } from '../services/badge.service';

@Component({
  selector: 'app-badges',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './badges.component.html',
  styleUrls: ['./badges.component.css']
})
export class BadgesComponent implements OnInit {
  private badgeSrv = inject(BadgeService);


  trackById(index: number, b: { id?: number }): number {
    return b?.id ?? index;
  }
  // UI state
  loading = signal<boolean>(true);
  error = signal<string | null>(null);

  // Data
  badges = signal<Badge[]>([]);

  // Filtres
  search = signal<string>('');
  statut = signal<BadgeStatut | 'ALL'>('ALL');

  // Pagination simple (client-side)
  page = signal<number>(1);
  pageSize = signal<number>(10);

  // Stats
  total = computed(() => this.badges().length);
  disponibles = computed(() => this.badges().filter(b => b.statut === 'Disponible').length);
  attribues = computed(() => this.badges().filter(b => b.statut === 'Attribue').length);
  perdus = computed(() => this.badges().filter(b => b.statut === 'Perdu').length);

  // Filtrage + recherche
  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const s = this.statut();
    return this.badges().filter(b => {
      const byStatut = (s === 'ALL') || (b.statut === s);
      const byQuery = !q || b.uid.toLowerCase().includes(q) || String(b.id ?? '').includes(q);
      return byStatut && byQuery;
    });
  });

  // Pagination appliquée
  paged = computed(() => {
    const p = this.page();
    const size = this.pageSize();
    const start = (p - 1) * size;
    return this.filtered().slice(start, start + size);
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.badgeSrv.list().subscribe({
      next: data => {
        this.badges.set(data ?? []);
        this.loading.set(false);
      },
      error: err => {
        this.error.set('Échec de chargement des badges');
        console.error(err);
        this.loading.set(false);
      }
    });
  }

  // Suppression
  delete(badge: Badge): void {
    if (!badge.id) return;
    const ok = confirm(`Supprimer le badge #${badge.id} (UID: ${badge.uid}) ?`);
    if (!ok) return;
    this.badgeSrv.remove(badge.id).subscribe({
      next: () => {
        this.badges.set(this.badges().filter(b => b.id !== badge.id));
        // Ajuster la pagination si la page devient vide
        const maxPage = Math.max(1, Math.ceil(this.filtered().length / this.pageSize()));
        if (this.page() > maxPage) this.page.set(maxPage);
      },
      error: err => {
        alert('Suppression impossible.');
        console.error(err);
      }
    });
  }

  // Helpers pagination
  totalPages(): number {
    return Math.max(1, Math.ceil(this.filtered().length / this.pageSize()));
  }
  prev(): void { if (this.page() > 1) this.page.set(this.page() - 1); }
  next(): void { if (this.page() < this.totalPages()) this.page.set(this.page() + 1); }

  // Reset filtres
  clearFilters(): void {
    this.search.set('');
    this.statut.set('ALL');
    this.page.set(1);
  }

  assignPrompt(badge: Badge): void {
    if (!badge.id) return;
    const raw = prompt('ID du visiteur à attribuer ?');
    const visiteurId = Number(raw);
    if (!visiteurId) return; // annulé ou invalide
    this.badgeSrv.assign(badge.id, visiteurId).subscribe({
      next: () => { alert('Badge attribué ✅'); this.load(); },
      error: (err) => { console.error(err); alert('Échec de l’attribution ❌'); }
    });
  }
  
  unassign(badge: Badge): void {
    if (!badge.id) return;
    if (!confirm('Retirer ce badge du visiteur ?')) return;
    this.badgeSrv.unassign(badge.id).subscribe({
      next: () => { alert('Badge retiré ✅'); this.load(); },
      error: (err) => { console.error(err); alert('Échec du retrait ❌'); }
    });
  }
}
