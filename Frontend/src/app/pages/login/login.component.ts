import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';   // ✅ *ngIf, pipes…
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';

  showPwd = false;
  remember = false;
  loading = false;
  error: string | null = null;

  currentYear = new Date().getFullYear();

  ngOnInit(): void {
    const saved = localStorage.getItem('bf.rememberEmail');
    if (saved) {
      this.email = saved;
      this.remember = true;
    }
  }

  submit(): void {
    if (this.loading || !this.email || !this.password) return;
    this.error = null;
    this.loading = true;

    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        if (this.remember && this.email) {
          localStorage.setItem('bf.rememberEmail', this.email);
        } else {
          localStorage.removeItem('bf.rememberEmail');
        }
        this.loading = false;
        this.router.navigateByUrl('/dashboard');
      },
      error: () => {
        this.loading = false;
        this.error = 'Identifiants invalides';
      },
    });
  }
}
