// src/app/pages/dashboard/tables/presences-table.component.ts
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { DashboardService } from '../dashboard.service';
import { ExportService } from '../export.service';
import { PresenceRowDto } from '../models';

@Component({
  selector: 'app-presences-table',
  standalone: true,
  imports: [CommonModule, NgIf, NgFor],
  templateUrl: './presences-table.html',
  styleUrls: ['./presences-table.css'],
})
export class PresencesTableComponent implements OnInit, OnDestroy {
  private readonly api = inject(DashboardService);
  private readonly exporter = inject(ExportService);

  rows: PresenceRowDto[] = [];
  private timer?: any;

  ngOnInit() {
    this.load();
    // refresh des durées affichées chaque minute
    this.timer = setInterval(() => (this.rows = [...this.rows]), 60_000);
  }
  ngOnDestroy() { if (this.timer) clearInterval(this.timer); }
  load() { this.api.presences().subscribe(v => this.rows = v); }

  // ---- helpers ----
  private p2 = (n: number) => String(n).padStart(2, '0');

  minutesFrom(iso: string): number {
    return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  }
  private fmtDate(iso: string) {
    const d = new Date(iso);
    return `${d.getFullYear()}-${this.p2(d.getMonth()+1)}-${this.p2(d.getDate())} ${this.p2(d.getHours())}:${this.p2(d.getMinutes())}`;
  }
  /** 90 -> "1h30" */
  fmtHMFrom(iso: string): string {
    const mins = this.minutesFrom(iso);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h${this.p2(m)}`;
  }

  private stats() {
    const n = this.rows.length;
    const mins = this.rows.map(r => this.minutesFrom(r.dateEntree));
    const total = mins.reduce((a, b) => a + b, 0);
    const avg   = n ? Math.round(total / n) : 0;
    const max   = mins.reduce((m, x) => Math.max(m, x), 0);
    return {
      'Présents': n,
      'Durée totale': this.fmtHMFromValue(total),
      'Durée moyenne': this.fmtHMFromValue(avg),
      'Durée max': this.fmtHMFromValue(max)
    };
  }
  private fmtHMFromValue(mins: number): string {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h${this.p2(m)}`;
  }

  // ---- exports ----
  exportXLSX() {
    this.exporter.toXLSXReport({
      filename: 'presences.xlsx',
      sheetName: 'Présents',
      columns: [
        { header: 'Nom',         key: (r: PresenceRowDto) => `${r.nom ?? ''} ${r.prenom ?? ''}`.trim(), width: 22 },
        { header: 'Badge',       key: 'badgeUid', width: 14 },
        { header: 'Destination', key: 'destination', width: 18 },
        { header: 'Entrée',      key: (r: PresenceRowDto) => this.fmtDate(r.dateEntree), type: 'date' },
        // Affichage heures:minutes
        { header: 'Durée (h)',   key: (r: PresenceRowDto) => this.fmtHMFrom(r.dateEntree) }
      ],
      rows: this.rows,
      totals: {
        label: 'Totaux',
        calc: { 'Nom': 'count' } // pas de somme sur la chaîne "h:m"
      },
      summary: this.stats()
    });
  }

  exportPDF() {
    this.exporter.toPDFTable({
      title: 'Visiteurs présents',
      columns: [
        { header: 'Nom',         key: (r: PresenceRowDto) => `${r.nom ?? ''} ${r.prenom ?? ''}`.trim() },
        { header: 'Badge',       key: 'badgeUid' },
        { header: 'Destination', key: 'destination' },
        { header: 'Entrée',      key: (r: PresenceRowDto) => this.fmtDate(r.dateEntree) },
        { header: 'Durée (h)',   key: (r: PresenceRowDto) => this.fmtHMFrom(r.dateEntree) }
      ],
      rows: this.rows,
      summary: this.stats(),
      filename: 'presences.pdf'
    });
  }

  trackById = (_: number, r: PresenceRowDto) => r.historiqueId;
}
