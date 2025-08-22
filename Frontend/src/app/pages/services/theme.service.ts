import { Injectable } from '@angular/core';

const THEME_KEY = 'theme'; // 'light' | 'dark'

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private _isLight = false;

  constructor() {
    // 1) préférence sauvegardée
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      this.apply(saved === 'light');
      return;
    }
    // 2) sinon, préférence système
    const prefersLight = window.matchMedia?.('(prefers-color-scheme: light)').matches ?? false;
    this.apply(prefersLight);
  }

  isLight(): boolean {
    return this._isLight;
  }

  toggle(): void {
    this.apply(!this._isLight);
  }

  private apply(light: boolean) {
    this._isLight = light;
    const root = document.documentElement.classList;
    if (light) {
      root.add('light');
      localStorage.setItem(THEME_KEY, 'light');
    } else {
      root.remove('light');
      localStorage.setItem(THEME_KEY, 'dark');
    }
  }
}
