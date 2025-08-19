import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HistoriqueComponent } from './historique.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { HistoriqueService } from '../services/historique.service';

describe('HistoriqueComponent', () => {
  let component: HistoriqueComponent;
  let fixture: ComponentFixture<HistoriqueComponent>;

  const routeStub = { snapshot: { paramMap: new Map([['id', '1']]) } } as any;
  const mockSrv = {
    getByVisiteur: jasmine.createSpy('getByVisiteur').and.returnValue(of([])),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistoriqueComponent, HttpClientTestingModule],
      providers: [
        { provide: ActivatedRoute, useValue: routeStub },
        { provide: HistoriqueService, useValue: mockSrv },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HistoriqueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
