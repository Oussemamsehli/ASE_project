import { Component, HostListener, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgClass, NgFor, NgIf } from '@angular/common';

import { HasAnyRoleDirective } from '../../shared/has-any-role.directive';
import { AuthService, UserRole } from '../../core/auth/auth.service';

interface MenuItem {
  label: string;
  icon?: string;
  route?: string;
  danger?: boolean;
  onlyAdmin?: boolean;
  group?: string; // visiteurs | badges | destinations
}

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NgClass,
    NgIf,
    NgFor,
    HasAnyRoleDirective, // pour *appHasAnyRole dans le template
  ],
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.css'],
})
export class AdminLayoutComponent {
  /* --- état UI --- */
  collapsed = signal(localStorage.getItem('rfid_sb_collapsed') === '1');
  openMobile = signal(false);
  search = signal('');

  groupsOpen = signal<Record<string, boolean>>(
    JSON.parse(localStorage.getItem('rfid_groups') || '{"visiteurs":true,"badges":true,"destinations":true}')
  );

  /* --- menu --- */
  mainItems: MenuItem[] = [
    { label: 'Dashboard',  icon: 'dashboard', route: '/dashboard' },
    { label: 'Historique', icon: 'history',   route: '/historique' }, // filtré via *appHasAnyRole dans le HTML
  ];

  groupVisiteurs: MenuItem[] = [
    { label: 'Visiteurs',         icon: 'groups',     route: '/visiteurs',         group: 'visiteurs' },
    { label: 'Ajouter visiteur',  icon: 'person_add', route: '/ajouter-visiteur',  group: 'visiteurs', onlyAdmin: true },
  ];

  groupBadges: MenuItem[] = [
    { label: 'Badges',        icon: 'verified',   route: '/badges',      group: 'badges' }, // visible admin+agent
    { label: 'Ajouter badge', icon: 'add_circle', route: '/badges/add',  group: 'badges', onlyAdmin: true },
  ];

  groupDestinations: MenuItem[] = [
    { label: 'Destinations',          icon: 'explore',     route: '/destinations',      group: 'destinations' },
    { label: 'Ajouter destination',   icon: 'add_circle',  route: '/destinations/add',  group: 'destinations', onlyAdmin: true }, // ✅ chemin corrigé
  ];

  dangerItem: MenuItem = { label: 'Logout', icon: 'logout', danger: true };

  constructor(private router: Router, private auth: AuthService) {
    // ouvrir la section "destinations" par défaut pour ADMIN
    this.groupsOpen.update(g => ({ ...g, destinations: this.isAdmin() }));
  }

  /* --- actions --- */
  toggleCollapse() {
    this.collapsed.update(v => !v);
    localStorage.setItem('rfid_sb_collapsed', this.collapsed() ? '1' : '0');
  }
  openSidebarMobile() { this.openMobile.set(true); }
  closeSidebarMobile() { this.openMobile.set(false); }

  toggleGroup(name: string) {
    const next = { ...this.groupsOpen() };
    next[name] = !next[name];
    this.groupsOpen.set(next);
    localStorage.setItem('rfid_groups', JSON.stringify(next));
  }

  /** Mode dev (si tu gardes un switch de rôle manuel) */
  switchRole(next: UserRole) {
    this.auth.setRoleForDev(next);
    this.groupsOpen.update(g => ({ ...g, destinations: next === 'ADMIN' }));
  }

  logout() {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  /* --- helpers --- */
  isAdmin(): boolean { return this.auth.getRole() === 'ADMIN'; }

  fitQuery(label: string): boolean {
    const q = this.search().trim().toLowerCase();
    return !q || label.toLowerCase().includes(q);
  }

  filtered<T extends MenuItem>(items: T[]): T[] {
    return items.filter(i => !!i.route && this.fitQuery(i.label) && (!i.onlyAdmin || this.isAdmin()));
  }

  onSearch(v: string) { this.search.set(v ?? ''); }
  isOpen(name: string): boolean { return !!this.groupsOpen()[name]; }

  @HostListener('document:click', ['$event'])
  onDocClick(ev: MouseEvent) {
    if (!this.openMobile()) return;
    const target = ev.target as HTMLElement;
    const insideSidebar = !!target.closest('.sidebar');
    const isToggle = !!target.closest('.open-sidebar-btn');
    if (!insideSidebar && !isToggle) this.closeSidebarMobile();
  }
}
