import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BadgeService, BadgeStatut } from '../../services/badge.service';

@Component({
  selector: 'app-ajouter-badge',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './ajouter-badge.component.html',
  styleUrls: ['./ajouter-badge.component.css']
})
export class AjouterBadgeComponent implements OnInit {
  private fb = inject(NonNullableFormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private badgeSrv = inject(BadgeService);

  editMode = signal<boolean>(false);
  loading = signal<boolean>(false);
  saving = signal<boolean>(false);
  error = signal<string | null>(null);

  id: number | null = null;

  // ✅ Non-nullable controls => plus de `string | null`
  form = this.fb.group({
    uid: this.fb.control('', { validators: [Validators.required, Validators.minLength(3), Validators.maxLength(60)] }),
    statut: this.fb.control<BadgeStatut>('Disponible', { validators: [Validators.required] })
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.editMode.set(true);
      this.id = Number(idParam);
      this.fetch();
    }
  }

  fetch(): void {
    if (!this.id) return;
    this.loading.set(true);
    this.error.set(null);
    this.badgeSrv.get(this.id).subscribe({
      next: b => {
        // Patch avec des valeurs non nulles
        this.form.patchValue({ uid: b.uid, statut: b.statut });
        this.loading.set(false);
      },
      error: err => {
        this.error.set('Impossible de charger ce badge.');
        console.error(err);
        this.loading.set(false);
      }
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);

    // ✅ getRawValue est typé: { uid: string; statut: BadgeStatut }
    const payload = this.form.getRawValue();

    const req$ = this.editMode()
      ? this.badgeSrv.update(this.id!, payload)
      : this.badgeSrv.create(payload);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/badges']);
      },
      error: err => {
        this.error.set('Échec de l’enregistrement. Réessaie.');
        console.error(err);
        this.saving.set(false);
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/badges']);
  }

  // Helpers d’affichage d’erreurs
  hasErr(name: string, err: string) {
    const c = this.form.get(name);
    return !!(c && c.touched && (c.errors ?? {})[err]);
  }
}
