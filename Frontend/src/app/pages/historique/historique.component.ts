import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { HasAnyRoleDirective } from '../../shared/has-any-role.directive';
import { DureeFormatPipe } from './duree.pipe';
import { HistoriqueService, Historique } from '../services/historique.service';
import { VisiteurService, VisiteurLite } from '../services/visiteur.service';
import { PdfExportService } from '../services/pdf-export.service';
import { ExcelExportService } from '../services/excel-export.service';

type SortKey = 'dateEntree' | 'dateSortie' | 'badgeUid' | 'destination';
type SortDir = 'asc' | 'desc';

@Component({
  selector: 'app-historique',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NgIf, NgFor, DureeFormatPipe, HasAnyRoleDirective],
  templateUrl: './historique.html',
  styleUrls: ['./historique.css']
})
export class HistoriqueComponent implements OnInit {
  // DI
  private readonly route = inject(ActivatedRoute);
  private readonly histoSrv = inject(HistoriqueService);
  private readonly visiteurSrv = inject(VisiteurService);
  private readonly pdf = inject(PdfExportService);
  private readonly xlsx = inject(ExcelExportService);

  // Contexte visiteur (si /historique/visiteur/:id)
  visiteurId: number | null = null;
  visiteur: VisiteurLite | null = null;

  // Données brutes
  historiqueList: Historique[] = [];
  loading = false;
  closingId: number | null = null;
  error: string | null = null;

  // ------- Filtres & période -------
  q = '';
  qUid = '';
  qDest = '';
  onlyOpen = false;
  from?: string;
  to?: string;

  // ------- Tri -------
  sortKey: SortKey = 'dateEntree';
  sortDir: SortDir = 'desc';

  // ------- Pagination -------
  pageIndex = 0;
  pageSize = 15;

  ngOnInit(): void {
    const raw = this.route.snapshot.paramMap.get('id'); // /historique/visiteur/:id
    this.visiteurId = raw ? Number(raw) : null;
    this.load();
  }

  /** Charge la liste (globale ou filtrée par visiteur) + entête visiteur si besoin */
  load(): void {
    this.loading = true;
    this.error = null;

    const onFail = (err: unknown) => {
      console.error(err);
      this.error = 'Erreur chargement historique';
      this.loading = false;
    };

    if (this.visiteurId) {
      this.histoSrv.listByVisiteur(this.visiteurId).subscribe({
        next: (rows: Historique[]) => {
          this.historiqueList = Array.isArray(rows) ? rows : [];
          this.loading = false;
          this.resetPaging();
        },
        error: onFail,
      });

      this.visiteurSrv.get(this.visiteurId).subscribe({
        next: (v: VisiteurLite) => (this.visiteur = v),
        error: () => {},
      });
    } else {
      this.histoSrv.listAll().subscribe({
        next: (rows: Historique[]) => {
          this.historiqueList = Array.isArray(rows) ? rows : [];
          this.loading = false;
          this.resetPaging();
        },
        error: onFail,
      });
      this.visiteur = null;
    }
  }

  /** Un historique est ouvert si sa dateSortie est nulle */
  isOpen(h: Historique): boolean {
    return !h.dateSortie;
  }

  /** Clôture immédiate puis recharge la liste */
  close(h: Historique): void {
    if (!h.id || h.dateSortie) return;
    if (!confirm('Clôturer cette entrée maintenant ?')) return;

    this.closingId = h.id;
    this.histoSrv.closeNow(h.id).subscribe({
      next: () => {
        this.closingId = null;
        this.load();
        if (this.visiteurId) {
          this.visiteurSrv.get(this.visiteurId).subscribe({
            next: (v2: VisiteurLite) => (this.visiteur = v2),
            error: (err: unknown) => console.warn('MAJ visiteur échouée', err),
          });
        }
      },
      error: (err: unknown) => {
        console.error(err);
        this.error = 'Échec de clôture';
        this.closingId = null;
      },
    });
  }

  // -------- Helpers affichage/tri/filtrage --------
  private parseLocalDate(d?: string | null): Date | null {
    if (!d) return null;
    const s = d.includes('T') ? d.replace('T', ' ') : d;
    const norm = s.length >= 19 ? s.slice(0, 19) : s;
    const [date, time] = norm.split(' ');
    if (!date || !time) return null;
    const [Y, M, D] = date.split('-').map(Number);
    const [h, m, sec] = time.split(':').map((x) => Number(x ?? 0));
    return new Date(Y, (M ?? 1) - 1, D ?? 1, h ?? 0, m ?? 0, sec ?? 0);
  }

  private inRange(h: Historique): boolean {
    const f = this.from ? this.parseLocalDate(this.from) : null;
    const t = this.to ? this.parseLocalDate(this.to) : null;
    if (!f && !t) return true;
    const de = this.parseLocalDate(h.dateEntree ?? undefined);
    if (!de) return false;
    if (f && de < f) return false;
    if (t && de > t) return false;
    return true;
  }

  private matchesText(h: Historique): boolean {
    const q = this.q.trim().toLowerCase();
    if (!q) return true;
    const uid = (h.badge?.uid ?? '').toLowerCase();
    const dest = (h.destination?.nom ?? '').toLowerCase();
    const nom = (h.visiteur?.nom ?? '').toLowerCase();
    const prenom = (h.visiteur?.prenom ?? '').toLowerCase();
    return uid.includes(q) || dest.includes(q) || nom.includes(q) || prenom.includes(q);
  }

  private matchesUid(h: Historique): boolean {
    const q = this.qUid.trim().toLowerCase();
    if (!q) return true;
    return (h.badge?.uid ?? '').toLowerCase().includes(q);
  }

  private matchesDest(h: Historique): boolean {
    const q = this.qDest.trim().toLowerCase();
    if (!q) return true;
    return (h.destination?.nom ?? '').toLowerCase().includes(q);
  }

  private sortCompare(a: Historique, b: Historique): number {
    const dir = this.sortDir === 'asc' ? 1 : -1;
    switch (this.sortKey) {
      case 'badgeUid':
        return dir * ((a.badge?.uid ?? '').localeCompare(b.badge?.uid ?? ''));
      case 'destination':
        return dir * ((a.destination?.nom ?? '').localeCompare(b.destination?.nom ?? ''));
      case 'dateSortie': {
        const da = this.parseLocalDate(a.dateSortie ?? undefined);
        const db = this.parseLocalDate(b.dateSortie ?? undefined);
        if (!da && !db) return 0;
        if (!da) return 1;
        if (!db) return -1;
        return dir * (da.getTime() - db.getTime());
      }
      case 'dateEntree':
      default: {
        const da = this.parseLocalDate(a.dateEntree ?? undefined);
        const db = this.parseLocalDate(b.dateEntree ?? undefined);
        if (!da && !db) return 0;
        if (!da) return 1;
        if (!db) return -1;
        return dir * (da.getTime() - db.getTime());
      }
    }
  }

  /** Liste filtrée + triée (sans pagination) */
  get filtered(): Historique[] {
    let rows = this.historiqueList;
    if (this.onlyOpen) rows = rows.filter((r) => this.isOpen(r));
    rows = rows.filter((r) => this.inRange(r) && this.matchesText(r) && this.matchesUid(r) && this.matchesDest(r));
    return rows.slice().sort((a, b) => this.sortCompare(a, b));
  }

  /** Pagination */
  get total(): number { return this.filtered.length; }
  get pagesCount(): number { return Math.max(1, Math.ceil(this.total / this.pageSize)); }

  get pageItems(): Historique[] {
    const start = this.pageIndex * this.pageSize;
    return this.filtered.slice(start, start + this.pageSize);
  }

  setPage(i: number): void {
    const max = this.pagesCount - 1;
    this.pageIndex = Math.min(Math.max(0, i), max);
  }
  next(): void { this.setPage(this.pageIndex + 1); }
  prev(): void { this.setPage(this.pageIndex - 1); }
  resetPaging(): void { this.pageIndex = 0; }

  /** A appeler quand un filtre change (ngModelChange) */
  onFiltersChanged(): void { this.resetPaging(); }

  /** Optimisation *ngFor */
  trackById(_: number, row: Historique): number | undefined { return row.id; }

  // -------- KPIs --------
  private durationSeconds(h: Historique): number {
    if ((h as any).dureeSecondes != null) return Number((h as any).dureeSecondes);
    if ((h as any).duree != null) return Number((h as any).duree);
    const de = this.parseLocalDate(h.dateEntree ?? undefined);
    const ds = this.parseLocalDate(h.dateSortie ?? undefined);
    if (!de || !ds) return 0;
    return Math.max(0, Math.floor((ds.getTime() - de.getTime()) / 1000));
    }
  private fmtHHMM(totalSec: number): string {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(h)}:${pad(m)}`;
  }
  get totalOpen(): number { return this.filtered.reduce((n, r) => n + (this.isOpen(r) ? 1 : 0), 0); }
  get totalClosed(): number { return this.filtered.reduce((n, r) => n + (!this.isOpen(r) ? 1 : 0), 0); }
  get totalDuration(): string {
    const sum = this.filtered.reduce((acc, r) => acc + this.durationSeconds(r), 0);
    return this.fmtHHMM(sum);
  }

  // -------- Exports (ADMIN only dans le template) --------
  exportCsv(): void {
    const headers = ['Badge UID','Destination','Date entrée','Date sortie','Durée (HH:mm)'];
    const rows = this.filtered.map((h) => {
      const sec = this.durationSeconds(h);
      const dur = this.fmtHHMM(sec);
      const esc = (s: any) => {
        const str = (s ?? '').toString().replace(/"/g, '""');
        return /[",;\n]/.test(str) ? `"${str}"` : str;
      };
      return [
        esc(h.badge?.uid ?? ''),
        esc(h.destination?.nom ?? ''),
        esc(h.dateEntree ?? ''),
        esc(h.dateSortie ?? ''),
        esc(dur),
      ].join(';');
    });
    // ✅ BOM UTF‑8 pour Excel
    const content = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const nom = this.visiteur ? `historique-visiteur-${this.visiteur.id}` : 'historique-global';
    a.href = url; a.download = `${nom}_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  exportPdf(): void {
    const head = ['Badge UID','Destination','Date entrée','Date sortie','Durée'];
    const body = this.filtered.map(h => {
      const sec = this.durationSeconds(h);
      return [
        h.badge?.uid ?? '',
        h.destination?.nom ?? '',
        h.dateEntree ?? '',
        h.dateSortie ?? '',
        this.fmtHHMM(sec),
      ];
    });
    const title = this.visiteur
      ? `Historique — ${this.visiteur.nom} ${this.visiteur.prenom}`
      : 'Historique (global)';

    const doc = this.pdf.createDoc('l');
    this.pdf.addTableWithHeader(doc, title, head, body);
    this.pdf.save(doc, this.visiteur ? `historique-visiteur-${this.visiteur.id}` : 'historique-global');
  }

 exportExcelPro(): void {
  const columns = [
    { header: 'Badge UID',     key: 'badgeUid' },        // ⬅️ clé alignée
    { header: 'Destination',   key: 'dest' },
    { header: 'Date entrée',   key: 'entree',  type: 'datetime' },
    { header: 'Date sortie',   key: 'dateSortie', type: 'datetime' }, // ⬅️ clé alignée
    { header: 'Durée (HH:mm)', key: 'duree' },
  ] as const;

  const rows = this.filtered.map(h => ({
    badgeUid: h.badge?.uid ?? '',        // ⬅️ badgeUid
    dest:     h.destination?.nom ?? '',
    entree:   h.dateEntree ?? '',
    dateSortie: h.dateSortie ?? '',      // ⬅️ dateSortie
    duree:    this.fmtHHMM(this.durationSeconds(h)),
  }));

  const base = this.visiteur ? `historique-visiteur-${this.visiteur.id}` : 'historique-global';
  this.xlsx.exportVisiteursReport({
    fileBaseName: base,
    columns: columns as any,
    rows
  });
}

    
}
