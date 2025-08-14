import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VisiteursComponent } from './visiteurs.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { VisiteurService } from '../services/visiteur.service';

describe('VisiteursComponent', () => {
  let component: VisiteursComponent;
  let fixture: ComponentFixture<VisiteursComponent>;

  const mockSrv = {
    list: jasmine.createSpy('list').and.returnValue(of([])),
    search: jasmine.createSpy('search').and.returnValue(of([])),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VisiteursComponent, HttpClientTestingModule],
      providers: [{ provide: VisiteurService, useValue: mockSrv }],
    }).compileComponents();

    fixture = TestBed.createComponent(VisiteursComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
