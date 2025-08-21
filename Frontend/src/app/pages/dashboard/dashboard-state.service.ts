import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type PeriodPreset = 'day' | 'week' | 'month' | 'year';
export interface DateRange { from: string; to: string; } // ISO local yyyy-MM-ddTHH:mm:ss

@Injectable({ providedIn: 'root' })
export class DashboardStateService {
  private rangeSubject = new BehaviorSubject<DateRange>(this.computePreset('week')); // défaut: 1 semaine
  readonly range$ = this.rangeSubject.asObservable();

  // yyyy-MM-ddTHH:mm:ss (sans timezone, interprété en local côté backend)
  private isoLocal(d: Date) {
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
  }

  private computePreset(p: PeriodPreset): DateRange {
    const to = new Date();
    const from = new Date();
    if (p === 'day')   from.setDate(to.getDate() - 1);
    if (p === 'week')  from.setDate(to.getDate() - 7);
    if (p === 'month') from.setDate(to.getDate() - 30);
    if (p === 'year')  from.setFullYear(to.getFullYear() - 1);
    return { from: this.isoLocal(from), to: this.isoLocal(to) };
  }

  setPreset(preset: PeriodPreset) {
    this.rangeSubject.next(this.computePreset(preset));
  }

  // Sélection libre depuis la barre de filtres
  setRange(from: Date, to: Date) {
    this.rangeSubject.next({ from: this.isoLocal(from), to: this.isoLocal(to) });
  }

  get current(): DateRange { return this.rangeSubject.value; }
}
