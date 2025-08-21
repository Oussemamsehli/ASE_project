import { AfterViewInit, Component, ElementRef, ViewChild, inject, OnDestroy } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common';
import { Chart } from 'chart.js/auto';
import { Subscription } from 'rxjs';

import { DashboardService } from '../dashboard.service';
import { DashboardStateService, DateRange } from '../dashboard-state.service';

@Component({
  selector: 'app-visits-7d-chart',
  standalone: true,
  imports: [CommonModule, NgIf],
  templateUrl: './visits-7d-chart.html',
  styleUrls: ['./visits-7d-chart.css'],
})
export class Visits7dChartComponent implements AfterViewInit, OnDestroy {
  private readonly api   = inject(DashboardService);
  private readonly state = inject(DashboardStateService);

  @ViewChild('cv', { static: false }) cv!: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;
  private sub?: Subscription;

  loading = true;
  error: string | null = null;
  noData = false;
  current?: DateRange; // pour afficher la période dans le titre

  ngAfterViewInit() {
    this.sub = this.state.range$.subscribe(r => {
      this.current = r;
      this.load(r.from, r.to);
    });
  }

  private load(from: string, to: string) {
    this.loading = true; this.error = null; this.noData = false;

    this.api.visitsByDay(from, to).subscribe({
      next: data => {
        const labels = data.map(d => d.day.slice(5)); // "MM-DD"
        const values = data.map(d => d.count);
        this.noData = values.length === 0 || values.every(v => v === 0);

        if (this.chart) this.chart.destroy();
        this.chart = new Chart(this.cv.nativeElement.getContext('2d')!, {
          type: 'line',
          data: { labels, datasets: [{ label: 'Visites', data: values, tension: .35, fill: false }] },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
          }
        });
        this.loading = false;
      },
      error: err => {
        // si tu vois ce log => endpoint côté backend absent / 404 / 500
        console.error('visits-by-day error', err);
        this.error = 'Endpoint /visits-by-day indisponible (vérifie le backend).';
        this.loading = false;
      }
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
    this.chart?.destroy();
  }

  // utils pour l’affichage
  fmt(d: string) { return d.replace('T',' ').slice(0,16); }
}
