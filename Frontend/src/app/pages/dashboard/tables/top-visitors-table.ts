import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { DashboardService } from '../dashboard.service';
import { DashboardStateService, DateRange } from '../dashboard-state.service';
import { ExportService } from '../export.service';
import { TopVisitorDto } from '../models';

@Component({
  selector: 'app-top-visitors-table',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './top-visitors-table.html',
  styleUrls: ['./top-visitors-table.css']
})
export class TopVisitorsTableComponent implements OnInit, OnDestroy {
  private readonly api = inject(DashboardService);
  private readonly state = inject(DashboardStateService);
  private readonly exporter = inject(ExportService);

  rows: TopVisitorDto[] = [];
  limit = 5;

  private sub?: Subscription;
  private range?: DateRange;

  ngOnInit() {
    this.sub = this.state.range$.subscribe(r => { this.range = r; this.load(r.from, r.to); });
  }
  ngOnDestroy(){ this.sub?.unsubscribe(); }

  load(from: string, to: string) {
    this.api.topVisitors(from, to, this.limit).subscribe(v => this.rows = v);
  }
  onLimitChange(newLimit: number){ this.limit = Number(newLimit); if (this.range) this.load(this.range.from, this.range.to); }

  private stats() {
    const n=this.rows.length;
    const total=this.rows.reduce((s,r)=>s+(r.visits||0),0);
    const avg=n? +(total/n).toFixed(2):0;
    const max=this.rows.reduce((m,r)=>Math.max(m,r.visits||0),0);
    const best=this.rows.find(r=>(r.visits||0)===max);
    return {
      'Nombre listés': n,
      'Total visites': total,
      'Moyenne': avg,
      'Meilleur visiteur': best ? `${(best.nom??'')} ${(best.prenom??'')}`.trim(): '—',
      'Meilleur score': max
    };
  }

  exportXLSX() {
    const indexed = this.rows.map((r,i)=>({ ...r, index: i+1, fullName: `${r.nom??''} ${r.prenom??''}`.trim() }));
    this.exporter.toXLSXReport({
      filename: 'top_visiteurs.xlsx',
      sheetName: 'Top',
      columns: [
        { header:'#',       key:'index', type:'number', fmt:'#,##0', width: 6 },
        { header:'Nom',     key:'fullName', width: 24 },
        { header:'Visites', key:'visits', type:'number', fmt:'#,##0', width: 10 }
      ],
      rows: indexed,
      totals: { label: 'Totaux', calc: { 'Visites': 'sum', '#': 'count' } },
      summary: this.stats()
    });
  }

  exportPDF() {
    const subtitle = this.range ? `Période ${this.range.from.replace('T',' ').slice(0,16)} → ${this.range.to.replace('T',' ').slice(0,16)}` : undefined;
    const indexed = this.rows.map((r,i)=>({ ...r, index: i+1, fullName: `${r.nom??''} ${r.prenom??''}`.trim() }));
    this.exporter.toPDFTable({
      title: `Top visiteurs (Top ${this.limit})`,
      subtitle,
      columns: [
        { header:'#',      key:(r:any)=> r.index },
        { header:'Nom',    key:(r:any)=> r.fullName },
        { header:'Visites',key:'visits' }
      ],
      rows: indexed,
      summary: this.stats(),
      filename: 'top_visiteurs.pdf'
    });
  }

  trackById = (_: number, r: TopVisitorDto) => r.visiteurId;
}
