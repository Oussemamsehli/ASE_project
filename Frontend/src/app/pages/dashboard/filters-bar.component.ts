import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common'; // 👈 NgIf ajouté
import { FormsModule } from '@angular/forms';
import { DashboardStateService, PeriodPreset } from './dashboard-state.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-filters-bar',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf], // 👈 NgIf ajouté ici
  templateUrl: './filters-bar.component.html',
  styleUrls: ['./filters-bar.component.css']
})
export class FiltersBarComponent implements OnInit, OnDestroy {
  private readonly state = inject(DashboardStateService);
  private sub?: Subscription;

  preset: PeriodPreset = 'week';
  fromLocal = '';
  toLocal = '';
  error: string | null = null;

  ngOnInit() {
    this.sub = this.state.range$.subscribe(r => {
      this.fromLocal = r.from.slice(0, 16);
      this.toLocal   = r.to.slice(0, 16);
    });
  }

  ngOnDestroy() { this.sub?.unsubscribe(); }

  onPresetChange() {
    this.error = null;
    this.state.setPreset(this.preset);
  }

  applyCustomRange() {
    this.error = null;
    if (!this.fromLocal || !this.toLocal) {
      this.error = 'Veuillez choisir une date de début et de fin.';
      return;
    }
    const from = new Date(this.fromLocal);
    const to   = new Date(this.toLocal);
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      this.error = 'Dates invalides.';
      return;
    }
    if (to <= from) {
      this.error = 'La date de fin doit être supérieure à la date de début.';
      return;
    }
    this.state.setRange(from, to);
  }

  resetToPreset(p: PeriodPreset) {
    this.preset = p;
    this.onPresetChange();
  }
}
