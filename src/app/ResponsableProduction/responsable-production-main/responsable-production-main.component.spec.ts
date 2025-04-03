import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResponsableProductionMainComponent } from './responsable-production-main.component';

describe('ResponsableProductionMainComponent', () => {
  let component: ResponsableProductionMainComponent;
  let fixture: ComponentFixture<ResponsableProductionMainComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResponsableProductionMainComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ResponsableProductionMainComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
