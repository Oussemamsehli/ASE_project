import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AjouterVisiteurComponent } from './ajouter-visiteur.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { AjouterVisiteurService } from '../../services/ajouter-visiteur.service';

describe('AjouterVisiteurComponent', () => {
  let component: AjouterVisiteurComponent;
  let fixture: ComponentFixture<AjouterVisiteurComponent>;

  const mockSrv = {
    create: jasmine.createSpy('create').and.returnValue(of({ id: 1 })),
    listBadges: jasmine.createSpy('listBadges').and.returnValue(of([])),
    listDestinations: jasmine.createSpy('listDestinations').and.returnValue(of([])),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AjouterVisiteurComponent, HttpClientTestingModule],
      providers: [{ provide: AjouterVisiteurService, useValue: mockSrv }],
    }).compileComponents();

    fixture = TestBed.createComponent(AjouterVisiteurComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
