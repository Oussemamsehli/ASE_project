import { Component, Inject, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { LookupApi, Badge, Destination } from '../../core/api/lookup.api';

export type QuickAssignResult = { badgeId: number; destinationId: number } | null;

@Component({
  selector: 'quick-assign-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatDialogModule, MatButtonModule, MatFormFieldModule, MatSelectModule
  ],
  template: `
    <h2 mat-dialog-title>Affectation rapide</h2>

    <div class="content" mat-dialog-content>
      <p><strong>CIN :</strong> {{ data.cin }}</p>

      <mat-form-field appearance="fill" class="w">
        <mat-label>Badge (disponible)</mat-label>
        <mat-select [(ngModel)]="badgeId">
          <mat-option *ngFor="let b of badges()" [value]="b.id">
            {{ b.uid }} ({{ b.statut }})
          </mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field appearance="fill" class="w">
        <mat-label>Destination</mat-label>
        <mat-select [(ngModel)]="destinationId">
          <mat-option *ngFor="let d of destinations()" [value]="d.id">
            {{ d.nom }}
          </mat-option>
        </mat-select>
      </mat-form-field>

      <div class="hint" *ngIf="badges().length === 0">Aucun badge disponible pour le moment.</div>
    </div>

    <div class="actions" mat-dialog-actions>
      <button mat-button (click)="close(null)">Annuler</button>
      <button mat-raised-button color="primary"
              [disabled]="!badgeId || !destinationId"
              (click)="apply()">Appliquer</button>
    </div>
  `,
  styles: [`
    .w{width:100%}
    .content{display:grid; gap:12px; min-width:320px;}
    .actions{display:flex; justify-content:flex-end; gap:8px;}
    .hint{font-size:12px; opacity:.7}
  `]
})
export class QuickAssignDialogComponent {
  private readonly lookup = inject(LookupApi);
  private readonly ref = inject(MatDialogRef<QuickAssignDialogComponent, QuickAssignResult>);

  badges = signal<Badge[]>([]);
  destinations = signal<Destination[]>([]);
  badgeId: number | null = null;
  destinationId: number | null = null;

  constructor(@Inject(MAT_DIALOG_DATA) public data: { cin: string }) {
    this.lookup.listBadgesDisponibles().subscribe(bs => this.badges.set(bs ?? []));
    this.lookup.listDestinations().subscribe(ds => this.destinations.set(ds ?? []));
  }

  close(res: QuickAssignResult) { this.ref.close(res); }

  apply() {
    if (this.badgeId && this.destinationId) {
      this.close({ badgeId: this.badgeId, destinationId: this.destinationId });
    }
  }
}
