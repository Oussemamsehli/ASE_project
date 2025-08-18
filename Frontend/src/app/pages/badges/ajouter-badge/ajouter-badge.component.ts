import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BadgeService, BadgeStatut } from '../../services/badge.service';

@Component({
  selector: 'app-ajouter-badge',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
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

  // Form avec statut par défaut = 'Disponible'
  form = this.fb.group({
    uid: this.fb.control('', {
      validators: [Validators.required, Validators.minLength(3), Validators.maxLength(60)]
    }),
    statut: this.fb.control<BadgeStatut>('Disponible') // valeur par défaut
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');

    if (idParam) {
      // Mode modification
      this.editMode.set(true);
      this.id = Number(idParam);
      this.form.get('statut')?.enable();      // on rend éditable en modif
      this.fetch();
    } else {
      // Mode création
      this.form.get('statut')?.setValue('Disponible');
      this.form.get('statut')?.disable();     // on cache + on empêche l’édition
    }
  }

  fetch(): void {
    if (!this.id) return;
    this.loading.set(true);
    this.error.set(null);

    this.badgeSrv.get(this.id).subscribe({
      next: b => {
        // En modif : on patch les valeurs et on garde statut éditable
        this.form.patchValue({ uid: b.uid, statut: b.statut });
        this.form.get('statut')?.enable();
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

    // getRawValue() inclut les champs désactivés => on a bien statut='Disponible' en création
    const payload = this.form.getRawValue();

    // Par sécurité, on force le statut en création
    if (!this.editMode()) {
      payload.statut = 'Disponible';
    }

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
