import { AfterViewInit, Component, ElementRef, ViewChild, inject, OnDestroy } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common'; // Confirmé
import { Chart } from 'chart.js/auto';
import { Subscription } from 'rxjs';

// Définition d'une interface pour les données API
interface EntryData {
  hour: string;
  count: number;
}

import { DashboardService } from '../dashboard.service';
import { DashboardStateService } from '../dashboard-state.service';

@Component({
  selector: 'app-entries-24h-chart',
  standalone: true,
  imports: [CommonModule, NgIf], // Vérifié et maintenu
  templateUrl: './entries-24h-chart.html',
  styleUrls: ['./entries-24h-chart.css'],
})
export class Entries24hChartComponent implements AfterViewInit, OnDestroy {
  private readonly api = inject(DashboardService);
  private readonly state = inject(DashboardStateService);

  @ViewChild('cv', { static: false }) cv!: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;
  private sub?: Subscription;

  showNote = false;
  loading = true;
  error: string | null = null;
  noData = false;

  private isOneDayRange(from: string, to: string): boolean {
    const delta = new Date(to).getTime() - new Date(from).getTime();
    return delta <= 24 * 60 * 60 * 1000 + 60 * 1000;
  }

  ngAfterViewInit() {
    this.sub = this.state.range$.subscribe(r => {
      this.showNote = !this.isOneDayRange(r.from, r.to);

      this.loading = true; this.error = null; this.noData = false;
      this.api.entries24h().subscribe({
        next: (data: EntryData[]) => {
          const labels = data.map(d => new Date(d.hour).toLocaleTimeString([], { hour: '2-digit', hour12: false }));
          const values = data.map(d => d.count);
          this.noData = values.every(v => v === 0) || values.length === 0;

          if (this.chart) this.chart.destroy();
          const ctx = this.cv.nativeElement.getContext('2d');
          if (ctx) {
            this.chart = new Chart(ctx, {
              type: 'bar',
              data: {
                labels,
                datasets: [{
                  label: 'Entrées',
                  data: values,
                  backgroundColor: '#36A2EB',
                  borderColor: '#1E90FF',
                  borderWidth: 1
                }]
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { display: false },
                  tooltip: { enabled: true, mode: 'index', intersect: false }
                },
                scales: {
                  x: {
                    grid: { display: false },
                    ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 12 }
                  },
                  y: { beginAtZero: true, ticks: { precision: 0 } }
                }
              }
            });
          }
          this.loading = false;
        },
        error: (err: any) => {
          this.error = 'Impossible de charger les entrées. Réessayez.';
          console.error('entries24h error', err);
          this.loading = false;
        }
      });
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
    this.chart?.destroy();
  }
}