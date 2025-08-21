import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, map } from 'rxjs';
import { DashboardService } from './dashboard.service';
import { KpisDto, DayCountDto } from './models';

@Component({
  selector: 'app-kpi-cards',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="kpis" *ngIf="kpis; else loading">
    <!-- Visiteurs -->
    <div class="card">
      <div class="label">Visiteurs</div>
      <div class="value">{{kpis.totalVisiteurs}}</div>
      <div class="sub">{{kpis.visiteursActifs}} actifs • {{kpis.visiteursInactifs}} inactifs</div>
    </div>

    <!-- Badges -->
    <div class="card">
      <div class="label">Badges</div>
      <div class="value">{{kpis.totalBadges}}</div>
      <div class="sub">{{kpis.badgesDisponibles}} dispo • {{kpis.badgesAttribues}} attribués</div>
    </div>

    <!-- Tendance Visites (remplace Alertes) -->
    <div class="card trend">
      <div class="label">Tendance visites</div>

      <div class="trend-row">
        <div class="trend-block">
          <div class="trend-title">Δ Semaine</div>
          <div class="trend-value" [class.up]="week.delta>0" [class.down]="week.delta<0">
            <span class="arrow">{{ arrow(week.delta) }}</span>
            <span class="pct">{{ pct(week.delta) }}</span>
            <span class="abs">({{ absSigned(week.diff) }})</span>
          </div>
          <div class="trend-sub">
            {{ week.currTotal }} vs {{ week.prevTotal }}
            <span class="muted">/ 7j</span>
          </div>
        </div>

        <div class="sep"></div>

        <div class="trend-block">
          <div class="trend-title">Δ Jour</div>
          <div class="trend-value" [class.up]="day.delta>0" [class.down]="day.delta<0">
            <span class="arrow">{{ arrow(day.delta) }}</span>
            <span class="pct">{{ pct(day.delta) }}</span>
            <span class="abs">({{ absSigned(day.diff) }})</span>
          </div>
          <div class="trend-sub">
            {{ day.currTotal }} vs {{ day.prevTotal }}
            <span class="muted">/ 24h</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Présences en cours -->
    <div class="card ok">
      <div class="label">Présences en cours</div>
      <div class="value">{{kpis.historiquesOuverts}}</div>
      <div class="sub">visiteurs à l'intérieur</div>
    </div>
  </div>

  <ng-template #loading>
    <div class="skeleton"></div>
  </ng-template>
  `,
  styles: [`
    .kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:14px}
    .card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px;min-height:84px}
    .card.ok{border-color:#16a34a55}
    .card.trend{border-color:#60a5fa55}

    .label{color:var(--muted);font-size:12px}
    .value{font-size:28px;font-weight:800;margin:2px 0 4px}
    .sub{color:var(--muted);font-size:12px}

    .trend-row{display:flex;gap:10px;align-items:stretch;margin-top:6px}
    .trend-block{flex:1;display:flex;flex-direction:column}
    .trend-title{font-size:11px;color:var(--muted);letter-spacing:.2px}
    .trend-value{display:flex;align-items:baseline;gap:6px;font-weight:700;margin:2px 0}
    .trend-value .pct{font-size:20px}
    .trend-value .arrow{font-size:18px;line-height:1}
    .trend-value .abs{font-size:12px;color:var(--muted)}
    .trend-value.up{color:#22c55e}
    .trend-value.down{color:#ef4444}
    .trend-sub{font-size:12px;color:var(--muted)}
    .sep{width:1px;background:var(--line);opacity:.6;border-radius:1px}

    .skeleton{height:84px;border-radius:14px;border:1px dashed var(--line)}
    @media (max-width: 1000px){.kpis{grid-template-columns:repeat(2,1fr)}}
    @media (max-width: 640px){.kpis{grid-template-columns:1fr}}
  `]
})
export class KpiCardsComponent implements OnInit {
  private readonly api = inject(DashboardService);

  kpis!: KpisDto;

  week = { delta: 0, diff: 0, currTotal: 0, prevTotal: 0 };
  day  = { delta: 0, diff: 0, currTotal: 0, prevTotal: 0 };

  ngOnInit() {
    // Charge KPI (inchangé)
    this.api.kpis().subscribe({
      next: v => this.kpis = v,
      error: e => console.error('kpis error', e)
    });

    // Charge tendances
    this.loadTrends();
  }

  /* ---------------- Tendances ---------------- */

  private loadTrends() {
    const now = new Date();

    // Semaine courante (7j glissants) / semaine précédente
    const curr7_from = this.isoStartOfDay(this.addDays(now, -6));
    const curr7_to   = this.isoEndOfDay(now);
    const prev7_from = this.isoStartOfDay(this.addDays(now, -13));
    const prev7_to   = this.isoEndOfDay(this.addDays(now, -7));

    // Jour courant / veille
    const today_from = this.isoStartOfDay(now);
    const today_to   = this.isoEndOfDay(now);
    const yest_from  = this.isoStartOfDay(this.addDays(now, -1));
    const yest_to    = this.isoEndOfDay(this.addDays(now, -1));

    forkJoin({
      curr7: this.api.visitsByDay(curr7_from, curr7_to),
      prev7: this.api.visitsByDay(prev7_from, prev7_to),
      today: this.api.visitsByDay(today_from, today_to),
      yest:  this.api.visitsByDay(yest_from, yest_to),
    })
    .pipe(
      map(({curr7, prev7, today, yest}) => ({
        week: this.makeTrend(curr7, prev7),
        day:  this.makeTrend(today, yest),
      }))
    )
    .subscribe({
      next: ({week, day}) => { this.week = week; this.day = day; },
      error: (e) => console.error('trend error', e)
    });
  }

  private makeTrend(curr: DayCountDto[], prev: DayCountDto[]) {
    const sum = (a: DayCountDto[]) => (a ?? []).reduce((s, r) => s + (r.count || 0), 0);
    const currTotal = sum(curr);
    const prevTotal = sum(prev);
    const diff = currTotal - prevTotal;
    const delta = prevTotal > 0 ? (diff / prevTotal) : (currTotal > 0 ? 1 : 0);
    return { delta, diff, currTotal, prevTotal };
  }

  /* ---------------- Utils dates ---------------- */

  private addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  private isoStartOfDay(d: Date) { const x = new Date(d); x.setHours(0,0,0,0); return this.toIsoLocal(x); }
  private isoEndOfDay(d: Date)   { const x = new Date(d); x.setHours(23,59,59,999); return this.toIsoLocal(x); }

  private toIsoLocal(d: Date) {
    // yyyy-MM-ddTHH:mm:ss (local, sans Z)
    const p = (n:number)=>String(n).padStart(2,'0');
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  /* ---------------- UI helpers ---------------- */

  arrow(delta: number) { return delta > 0 ? '▲' : delta < 0 ? '▼' : '→'; }
  pct(delta: number) {
    if (!isFinite(delta)) return '—';
    const v = Math.round(delta * 100);
    return (v > 0 ? '+' : '') + v + '%';
  }
  absSigned(diff: number) {
    if (diff === 0) return '±0';
    return (diff > 0 ? '+' : '−') + Math.abs(diff);
  }
}
