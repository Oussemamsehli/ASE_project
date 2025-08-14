import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { HasAnyRoleDirective } from '../../shared/has-any-role.directive';
import { PdfExportService } from '../services/pdf-export.service';
import { ExcelExportService } from '../services/excel-export.service';
import { VisiteurService, VisiteurLite } from '../services/visiteur.service';

type SortKey = 'nom' | 'prenom' | 'cin' | 'derniere' | 'badge' | 'dateNaissance';

@Component({
  selector: 'app-visiteurs',
  standalone: true,
  imports: [CommonModule, FormsModule, HasAnyRoleDirective],
  templateUrl: './visiteurs.html',
  styleUrls: ['./visiteurs.css'],
})
export class VisiteursComponent implements OnInit {

  private readonly router = inject(Router);
  private readonly pdf = inject(PdfExportService);
  private readonly xlsx = inject(ExcelExportService);
  private readonly service = inject(VisiteurService);

  visiteurs: VisiteurLite[] = [];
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

  ngOnInit(): void { this.fetchVisiteurs(); }

  // ==============================
  // API
  // ==============================
  fetchVisiteurs(): void {
    this.loading = true;
    this.service.list().subscribe({
      next: (data: VisiteurLite[]) => {
        this.visiteurs = Array.isArray(data) ? data : [];
        this.loading = false;
        this.page = 1;
      },
      error: (err: unknown) => {
        console.error('Erreur chargement visiteurs', err);
        this.loading = false;
      }
    });
  }

  // ==============================
  // Helpers statut & dates & badge
  // ==============================
  isActif(v: VisiteurLite | any): boolean {
    if (typeof v?.statut === 'string') return v.statut === 'Actif';
    const hs = v?.historiques ?? [];
    return hs.some((h: any) => !h?.dateSortie);
  }

  /** Retourne "YYYY-MM-DD HH:mm:ss" ou null */
  derniereEntree(v: VisiteurLite | any): string | null {
    if (v?.derniereEntree) return v.derniereEntree as string;
    const hs = Array.isArray(v?.historiques) ? v.historiques : [];
    if (!hs.length) return null;
    const last = hs
      .map((h: any) => h?.dateEntree as string | undefined)
      .filter(Boolean)
      .sort()
      .at(-1);
    return last ?? null;
  }

  /** UID du badge (si attribué) */
  badgeUid(v: VisiteurLite | any): string {
    return (v?.badge?.uid ?? '').toString();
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
      this.sortDir = this.sortDir === 1 ? -1 : 1;
    } else {
      this.sortKey = key;
      this.sortDir = 1;
    }
    this.page = 1;
  }

  /** Liste filtrée + triée */
  get dataAffichee(): VisiteurLite[] {
    const q = this.normalize(this.searchQuery);

    let base = this.onlyActifs ? this.visiteurs.filter(v => this.isActif(v)) : this.visiteurs;

    if (q) {
      base = base.filter(v => {
        const nom  = this.normalize((v as any)?.nom);
        const pren = this.normalize((v as any)?.prenom);
        const cin  = this.normalize((v as any)?.cin);
        const badge = this.normalize(this.badgeUid(v));
        const dob = this.normalize((v as any)?.dateNaissance); // yyyy-mm-dd
        return nom.includes(q) || pren.includes(q) || cin.includes(q) || badge.includes(q) || dob.includes(q);
      });
    }

    const arr = [...base].sort((a, b) => {
      let va: any;
      let vb: any;

      switch (this.sortKey) {
        case 'derniere': {
          const da = this.derniereEntree(a);
          const db = this.derniereEntree(b);
          va = da ? new Date(da.replace(' ', 'T')).getTime() : 0;
          vb = db ? new Date(db.replace(' ', 'T')).getTime() : 0;
          break;
        }
        case 'cin': {
          const na = Number((a as any)?.cin);
          const nb = Number((b as any)?.cin);
          if (!isNaN(na) && !isNaN(nb)) { va = na; vb = nb; }
          else { va = this.normalize((a as any)?.cin); vb = this.normalize((b as any)?.cin); }
          break;
        }
        case 'badge': {
          va = this.normalize(this.badgeUid(a));
          vb = this.normalize(this.badgeUid(b));
          break;
        }
        case 'dateNaissance': {
          const sa = (a as any)?.dateNaissance ? String((a as any).dateNaissance) : '';
          const sb = (b as any)?.dateNaissance ? String((b as any).dateNaissance) : '';
          va = sa; vb = sb;
          break;
        }
        default: {
          va = this.normalize((a as any)?.[this.sortKey]);
          vb = this.normalize((b as any)?.[this.sortKey]);
        }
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
    if (this.page > n) this.page = n;
    return n;
  }

  /** Tranche paginée */
  get pagedData(): VisiteurLite[] {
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
  // Export CSV / PDF / Excel
  // ==============================
  exportCSV(): void {
    const headers = ['Nom','Prénom','CIN','Statut','Date naissance','Badge','Dernière entrée'];
    const rows = this.dataAffichee.map((v: any) => {
      const statut = this.isActif(v) ? 'Actif' : 'Inactif';
      const last = this.pdf.formatDate(this.derniereEntree(v));
      const badge = this.badgeUid(v);
      const dob = v.dateNaissance ?? '';
      const esc = (s: any) => {
        const str = (s ?? '').toString().replace(/"/g, '""');
        return /[",;\n]/.test(str) ? `"${str}"` : str;
      };
      return [esc(v.nom), esc(v.prenom), esc(v.cin), esc(statut), esc(dob), esc(badge), esc(last)].join(';');
    });
    // ✅ BOM UTF‑8 pour accents corrects sous Excel
    const content = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `visiteurs_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  exportPDF(): void {
    const head = ['Nom','Prénom','CIN','Statut','Date naissance','Badge','Dernière entrée'];
    const body = this.dataAffichee.map((v: any) => [
      v.nom ?? '',
      v.prenom ?? '',
      v.cin ?? '',
      this.isActif(v) ? 'Actif' : 'Inactif',
      v.dateNaissance ?? '',
      this.badgeUid(v),
      this.pdf.formatDate(this.derniereEntree(v))
    ]);

    const doc = this.pdf.createDoc();
    this.pdf.addTableWithHeader(doc, 'Liste des visiteurs', head, body);
    this.pdf.save(doc, 'visiteurs');
  }

  /** ✅ Export XLSX “pro” : feuille Visiteurs + Totaux + Résumé */
  exportExcelPro(): void {
    const columns = [
      { header: 'Nom',            key: 'nom' },
      { header: 'Prénom',         key: 'prenom' },
      { header: 'CIN',            key: 'cin' },
      { header: 'Statut',         key: 'statut' },
      { header: 'Date naissance', key: 'dateNaissance' },
      { header: 'Badge',          key: 'badgeUid' },
      { header: 'Dernière entrée',key: 'derniere', type: 'datetime' },
    ] as const;

    const rows = this.dataAffichee.map((v: any) => ({
      nom: v.nom ?? '',
      prenom: v.prenom ?? '',
      cin: v.cin ?? '',
      statut: this.isActif(v) ? 'Actif' : 'Inactif',
      dateNaissance: v.dateNaissance ?? '',
      badgeUid: this.badgeUid(v),
      derniere: this.derniereEntree(v) ?? '',
    }));

    this.xlsx.exportVisiteursReport({
      fileBaseName: 'visiteurs',
      columns: columns as any,
      rows
    });
  }

  // ==============================
  // Actions
  // ==============================
  modifierVisiteur(id: number): void {
    this.router.navigate(['/visiteurs/modifier', id]).catch((err: unknown) => {
      console.error('Navigation error vers /visiteurs/modifier/:id', err);
      alert('Impossible d’ouvrir l’édition. Vérifie la route "visiteurs/modifier/:id" dans app.routes.ts.');
    });
  }

  supprimerVisiteur(id: number): void {
    if (!confirm('❗ Voulez-vous vraiment supprimer ce visiteur ?')) return;

    this.service.delete(id).subscribe({
      next: () => {
        this.visiteurs = this.visiteurs.filter(v => v.id !== id);
        this.page = 1;
      },
      error: (err: unknown) => {
        console.error('Erreur lors de la suppression', err);
        alert('❌ Erreur lors de la suppression.');
      }
    });
  }

  voirHistorique(id: number): void {
    this.router.navigate(['/historique/visiteur', id]);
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
