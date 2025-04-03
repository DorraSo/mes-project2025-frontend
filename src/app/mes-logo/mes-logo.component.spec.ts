import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MesLogoComponent } from './mes-logo.component';

describe('MesLogoComponent', () => {
  let component: MesLogoComponent;
  let fixture: ComponentFixture<MesLogoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MesLogoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MesLogoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
