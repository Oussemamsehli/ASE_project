import { Directive, Input, TemplateRef, ViewContainerRef, OnInit, OnChanges, SimpleChanges, inject } from '@angular/core';
import { AuthService } from '../core/auth/auth.service';

@Directive({
  selector: '[appHasAnyRole]',
  standalone: true,
})
export class HasAnyRoleDirective implements OnInit, OnChanges {
  @Input('appHasAnyRole') allowed: string[] = [];
  private tpl = inject(TemplateRef<any>);
  private vcr = inject(ViewContainerRef);
  private auth = inject(AuthService);

  ngOnInit() { this.update(); }
  ngOnChanges(_: SimpleChanges) { this.update(); }

  private update() {
    const role = (this.auth.getRole() ?? localStorage.getItem('rfid_role') ?? '').toUpperCase();
    const ok = this.allowed.map(r => r.toUpperCase()).includes(role);
    this.vcr.clear();
    if (ok) this.vcr.createEmbeddedView(this.tpl);
  }
}
