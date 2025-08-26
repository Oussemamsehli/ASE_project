import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AjouterVisiteur } from './ajouter-visiteur';

describe('AjouterVisiteur', () => {
  let component: AjouterVisiteur;
  let fixture: ComponentFixture<AjouterVisiteur>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AjouterVisiteur]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AjouterVisiteur);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
