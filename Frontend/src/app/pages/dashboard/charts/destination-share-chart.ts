import { AfterViewInit, Component, ElementRef, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart } from 'chart.js/auto';
import { Subscription } from 'rxjs';

import { DashboardService } from '../dashboard.service';
import { DashboardStateService } from '../dashboard-state.service';

@Component({
  selector: 'app-destination-share-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="panel">
      <div class="title">Répartition par destination</div>
      <div class="chart-container"><canvas #cv></canvas></div>
    </div>
  `,
  styleUrls: ['./destination-share-chart.css'],
})
export class DestinationShareChartComponent implements AfterViewInit, OnDestroy {
  @ViewChild('cv', { static: false }) cv!: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;
  private sub?: Subscription;

  constructor(private api: DashboardService, private state: DashboardStateService) {}

  ngAfterViewInit() {
    this.sub = this.state.range$.subscribe(r => {
      this.api.destinationShare(r.from, r.to).subscribe(data => {
        if (!data || data.length === 0) {
          console.warn('No data received for destination share chart');
          if (this.chart) this.chart.destroy();
          return;
        }
        const labels = data.map(d => d.destination || 'Sans destination');
        const values = data.map(d => d.count || 0);

        if (this.chart) this.chart.destroy();
        const ctx = this.cv.nativeElement.getContext('2d');
        if (ctx) {
          this.chart = new Chart(ctx, {
            type: 'pie',
            data: {
              labels,
              datasets: [{
                data: values,
                backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'bottom' } },
              layout: { padding: 10 }
            }
          });
        } else {
          console.error('Canvas context is null');
        }
      }, error => console.error('API Error:', error));
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    if (this.chart) this.chart.destroy();
  }
}