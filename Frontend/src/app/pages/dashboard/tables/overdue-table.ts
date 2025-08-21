// src/app/pages/dashboard/tables/overdue-table.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DashboardService } from '../dashboard.service';
import { ExportService } from '../export.service';
import { OverdueRowDto } from '../models';

@Component({
  selector: 'app-overdue-table',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './overdue-table.html',
  styleUrls: ['./overdue-table.css']
})
export class OverdueTableComponent implements OnInit {
  private readonly api = inject(DashboardService);
  private readonly exporter = inject(ExportService);

  rows: OverdueRowDto[] = [];
  threshold = 120;

  ngOnInit() { this.load(); }
  load() { this.api.overdue(this.threshold).subscribe(v => this.rows = v); }

  // ---- helpers ----
  private p2 = (n: number) => String(n).padStart(2, '0');

  private fmtDate(iso: string) {
    const d = new Date(iso);
    return `${d.getFullYear()}-${this.p2(d.getMonth()+1)}-${this.p2(d.getDate())} ${this.p2(d.getHours())}:${this.p2(d.getMinutes())}`;
  }

  /** 90 -> "1h30" */
  fmtHM(totalMinutes: number | null | undefined): string {
    const mins = Math.max(0, Math.floor(totalMinutes ?? 0));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h${this.p2(m)}`;
  }

  /** Stats en chaînes formatées h:m (plus lisible à l’écran/export) */
  private stats() {
    const n = this.rows.length;
    const total = this.rows.reduce((s, r) => s + (r.minutes || 0), 0);
    const avg   = n ? Math.round(total / n) : 0;
    const maxi  = this.rows.reduce((m, r) => Math.max(m, r.minutes || 0), 0);
    return {
      'Nombre de retards': n,
      'Durée totale': this.fmtHM(total),
      'Durée moyenne': this.fmtHM(avg),
      'Durée max': this.fmtHM(maxi),
      'Seuil (min)': this.threshold
    };
  }

  // ---- exports ----
  exportXLSX() {
    this.exporter.toXLSXReport({
      filename: 'overdue.xlsx',
      sheetName: 'Retards',
      columns: [
        { header: 'Nom',         key: (r: OverdueRowDto) => `${r.nom ?? ''} ${r.prenom ?? ''}`.trim(), width: 22 },
        { header: 'Badge',       key: 'badgeUid',   width: 14 },
        { header: 'Destination', key: 'destination', width: 18 },
        { header: 'Entrée',      key: (r: OverdueRowDto) => this.fmtDate(r.dateEntree), type: 'date' },
        // Affichage en heures:minutes
        { header: 'Écoulé (h)',  key: (r: OverdueRowDto) => this.fmtHM(r.minutes) }
      ],
      rows: this.rows,
      totals: {
        label: 'Totaux',
        // On garde seulement le count (la somme ne s’applique plus aux chaînes "h:m")
        calc: { 'Nom': 'count' }
      },
      summary: this.stats(),
      defaultDateFmt: 'yyyy-mm-dd hh:mm'
    });
  }

  exportPDF() {
    this.exporter.toPDFTable({
      title: 'Badges en retard',
      subtitle: `Seuil ≥ ${this.threshold} min`,
      columns: [
        { header: 'Nom',         key: (r: OverdueRowDto) => `${r.nom ?? ''} ${r.prenom ?? ''}`.trim() },
        { header: 'Badge',       key: 'badgeUid' },
        { header: 'Destination', key: 'destination' },
        { header: 'Entrée',      key: (r: OverdueRowDto) => this.fmtDate(r.dateEntree) },
        { header: 'Écoulé (h)',  key: (r: OverdueRowDto) => this.fmtHM(r.minutes) }
      ],
      rows: this.rows,
      summary: this.stats(),
      filename: 'overdue.pdf'
    });
  }

  // Pour *ngFor
  trackById = (_: number, r: OverdueRowDto) => r.historiqueId;
}
