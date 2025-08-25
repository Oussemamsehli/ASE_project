import { Component, EventEmitter, Output, signal, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'scan-bar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="scanbar" role="search">
      <input
        #cinInput
        type="text"
        [ngModel]="cin()"
        (ngModelChange)="cin.set($event)"
        (keydown.enter)="submit()"
        inputmode="numeric"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        placeholder="Scanner / saisir un CIN puis Entrée…"
        aria-label="Champ de scan CIN"
      />
      <button class="btn" type="button" (click)="submit()" aria-label="Valider le CIN">Valider</button>
    </div>
  `,
  styles: [`
    .scanbar{display:flex; gap:8px; align-items:center; width:100%;}
    .scanbar input{
      flex:1; height:40px; padding:10px 12px; border-radius:10px;
      border:1px solid var(--border, #263043); background:var(--panel, #0b1220); color:var(--text, #e5e7eb);
      outline:none;
    }
    .scanbar input:focus{ box-shadow:0 0 0 3px var(--focus, rgba(59,130,246,.35)); }
    .btn{
      height:40px; padding:0 14px; border-radius:10px; border:1px solid var(--border, #263043);
      background:var(--primary, #0f172a); color:var(--text, #e5e7eb); cursor:pointer;
    }
  `]
})
export class ScanBarComponent implements AfterViewInit {
  @Output() scanned = new EventEmitter<string>();
  cin = signal<string>('');

  @ViewChild('cinInput') cinInput!: ElementRef<HTMLInputElement>;

  ngAfterViewInit() {
    setTimeout(() => this.cinInput?.nativeElement.focus(), 0);
  }

  submit() {
    const v = (this.cin() || '').trim();
    if (!v) return;
    this.scanned.emit(v);
    this.cin.set('');
    setTimeout(() => this.cinInput?.nativeElement.focus(), 0);
  }
}
