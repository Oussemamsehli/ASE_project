import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PdfExportService } from '../services/pdf-export.service';

type SortKey = 'nom' | 'prenom' | 'cin' | 'derniere';

@Component({
  selector: 'app-visiteurs',
  standalone: true,
  imports: [CommonModule, RouterModule, HttpClientModule, FormsModule],
  templateUrl: './visiteurs.html',
  styleUrls: ['./visiteurs.css']
})
export class VisiteursComponent implements OnInit {

  visiteurs: any[] = [];
  onlyActifs = false;
  loading = false;

  // Recherche
  searchQuery = '';

  // Pagination
  page = 1;
  size = 10;

  // Tri
  sortKey: SortKey = 'nom';
  sortDir: 1 | -1 = 1; // 1 = ASC, -1 = DESC

  readonly API = 'http://localhost:8081/api/visiteurs';

  constructor(
    private http: HttpClient,
    private router: Router,
    private pdf: PdfExportService,
  ) {}

  ngOnInit(): void {
    this.fetchVisiteurs();
  }

  // ==============================
  // API
  // ==============================
  fetchVisiteurs(): void {
    this.loading = true;
    this.http.get<any[]>(this.API).subscribe({
      next: (data) => {
        this.visiteurs = Array.isArray(data) ? data : [];
        this.loading = false;
        this.page = 1; // reset page après chargement
      },
      error: (err) => {
        console.error('Erreur chargement visiteurs', err);
        this.loading = false;
      }
    });
  }

  // ==============================
  // Helpers statut
  // ==============================
  isActif(v: any): boolean {
    const hs = v?.historiques ?? [];
    return hs.some((h: any) => !h?.dateSortie);
  }

  derniereEntree(v: any): string | null {
    const hs = (v?.historiques ?? []).filter((x: any) => !x?.dateSortie);
    if (!hs.length) return null;
    return hs
      .sort((a: any, b: any) => (a.dateEntree || '').localeCompare(b.dateEntree || ''))
      .at(-1).dateEntree;
  }

  // ==============================
  // Recherche + Filtrage + Tri
  // ==============================
  private normalize(s: any): string {
    return (s ?? '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ');
  }

  sortBy(key: SortKey) {
    if (this.sortKey === key) {
      this.sortDir = (this.sortDir === 1 ? -1 : 1);
    } else {
      this.sortKey = key;
      this.sortDir = 1;
    }
    // recadre la page après changement de tri
    this.page = 1;
  }

  /** Liste filtrée + triée */
  get dataAffichee(): any[] {
    const q = this.normalize(this.searchQuery);

    // filtre actifs
    let base = this.onlyActifs ? this.visiteurs.filter(v => this.isActif(v)) : this.visiteurs;

    // filtre recherche
    if (q) {
      base = base.filter(v => {
        const nom = this.normalize(v?.nom);
        const prenom = this.normalize(v?.prenom);
        const cin = this.normalize(v?.cin);
        return nom.includes(q) || prenom.includes(q) || cin.includes(q);
      });
    }

    // tri
    const arr = [...base].sort((a, b) => {
      let va: any;
      let vb: any;

      if (this.sortKey === 'derniere') {
        const da = this.derniereEntree(a);
        const db = this.derniereEntree(b);
        va = da ? new Date(da).getTime() : 0;
        vb = db ? new Date(db).getTime() : 0;
      } else if (this.sortKey === 'cin') {
        // CIN : tri numérique si possible
        const na = Number(a?.cin);
        const nb = Number(b?.cin);
        if (!isNaN(na) && !isNaN(nb)) {
          va = na; vb = nb;
        } else {
          va = this.normalize(a?.cin);
          vb = this.normalize(b?.cin);
        }
      } else {
        // nom / prenom
        va = this.normalize(a?.[this.sortKey]);
        vb = this.normalize(b?.[this.sortKey]);
      }

      if (va > vb) return this.sortDir;
      if (va < vb) return -this.sortDir;
      return 0;
    });

    return arr;
  }

  /** Nombre total de pages */
  get totalPages(): number {
    const n = Math.ceil(this.dataAffichee.length / this.size) || 1;
    if (this.page > n) this.page = n; // recadre si filtrage réduit
    return n;
  }

  /** Tranche paginée */
  get pagedData(): any[] {
    const start = (this.page - 1) * this.size;
    return this.dataAffichee.slice(start, start + this.size);
  }

  /** Indices “x–y sur N” */
  get displayedFrom(): number {
    if (this.dataAffichee.length === 0) return 0;
    return (this.page - 1) * this.size + 1;
  }
  get displayedTo(): number {
    return Math.min(this.page * this.size, this.dataAffichee.length);
  }

  // reset page quand filtres changent
  onSearchChange(val: string) { this.searchQuery = val; this.page = 1; }
  onOnlyActifsChange(val: boolean) { this.onlyActifs = val; this.page = 1; }
  onSizeChange(val: string | number) { this.size = Number(val) || 10; this.page = 1; }

  prevPage(){ if (this.page > 1) this.page--; }
  nextPage(){ if (this.page < this.totalPages) this.page++; }
  goToPage(p: number){ if (p>=1 && p<=this.totalPages) this.page = p; }

  // ==============================
  // Export CSV / PDF
  // ==============================
  exportCSV(): void {
    const headers = ['Nom','Prénom','CIN','Statut','Dernière entrée'];
    const rows = this.dataAffichee.map(v => {
      const statut = this.isActif(v) ? 'Actif' : 'Inactif';
      const last = this.pdf.formatDate(this.derniereEntree(v));
      const esc = (s: any) => {
        const str = (s ?? '').toString().replace(/"/g, '""');
        return /[",;\n]/.test(str) ? `"${str}"` : str;
        };
      return [esc(v.nom), esc(v.prenom), esc(v.cin), esc(statut), esc(last)].join(';');
    });
    const content = [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `visiteurs_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  exportPDF(): void {
    const head = ['Nom','Prénom','CIN','Statut','Dernière entrée'];
    const body = this.dataAffichee.map(v => [
      v.nom ?? '',
      v.prenom ?? '',
      v.cin ?? '',
      this.isActif(v) ? 'Actif' : 'Inactif',
      this.pdf.formatDate(this.derniereEntree(v))
    ]);

    const doc = this.pdf.createDoc();
    this.pdf.addTableWithHeader(doc, 'Liste des visiteurs', head, body);
    this.pdf.save(doc, 'visiteurs');
  }

  // ==============================
  // Actions
  // ==============================
  modifierVisiteur(id: number): void {
    this.router.navigate(['/visiteurs/modifier', id]);
  }

  supprimerVisiteur(id: number): void {
    const confirmation = confirm('❗ Voulez-vous vraiment supprimer ce visiteur ?');
    if (!confirmation) return;

    this.http.delete(`${this.API}/${id}`).subscribe({
      next: () => {
        this.visiteurs = this.visiteurs.filter(v => v.id !== id);
        alert('✅ Visiteur supprimé.');
        this.page = 1; // recalcul pagination
      },
      error: err => {
        console.error('Erreur lors de la suppression', err);
        alert('❌ Erreur lors de la suppression.');
      }
    });
  }

  voirHistorique(id: number): void {
    this.router.navigate(['/historique', id]);
  }

  // ==============================
  // Compteurs
  // ==============================
  get actifsCount(): number {
    return (this.visiteurs ?? []).reduce((n, v) => n + (this.isActif(v) ? 1 : 0), 0);
  }

  get totalCount(): number {
    return this.visiteurs?.length ?? 0;
  }
}
