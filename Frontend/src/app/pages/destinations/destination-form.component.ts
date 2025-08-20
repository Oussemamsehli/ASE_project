import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DestinationService, Destination } from '../services/destination.service';

@Component({
  selector: 'app-destination-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './destination-form.component.html',
  styleUrls: ['./destination-form.component.css']
})
export class DestinationFormComponent implements OnInit {
  private readonly fb     = inject(FormBuilder);
  private readonly srv    = inject(DestinationService);
  private readonly ar     = inject(ActivatedRoute);
  private readonly router = inject(Router);

  id     = signal<number | null>(null);
  saving = signal(false);
  error  = signal<string | null>(null);

  form = this.fb.group({
    nom: this.fb.control<string>('', { validators: [Validators.required, Validators.minLength(2)] }),
    description: this.fb.control<string | null>(''),
  });

  isEdit = computed(() => this.id() !== null);

  ngOnInit() {
    const idParam = this.ar.snapshot.paramMap.get('id');
    if (idParam) {
      this.id.set(+idParam);
      this.srv.get(+idParam).subscribe({
        next: d => this.form.patchValue({
          nom: d.nom,
          description: d.description ?? ''
        }),
        error: err => this.error.set(err?.error?.message || 'Destination introuvable')
      });
    }
  }

  enregistrer() {
    if (this.form.invalid) return;
    this.saving.set(true);

    const payload: Destination = {
      nom: (this.form.value.nom ?? '').trim(),
      description: (this.form.value.description ?? '').trim()
    };

    const obs = this.isEdit()
      ? this.srv.update(this.id()!, payload)
      : this.srv.create(payload);

    obs.subscribe({
      next: () => this.router.navigateByUrl('/destinations'),
      error: err => {
        this.error.set(err?.error?.message || 'Erreur d’enregistrement');
        this.saving.set(false);
      }
    });
  }
}
