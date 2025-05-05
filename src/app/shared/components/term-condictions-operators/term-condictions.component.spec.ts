import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TermCondictionsComponent } from './term-condictions.component';

describe('TermCondictionsComponent', () => {
  let component: TermCondictionsComponent;
  let fixture: ComponentFixture<TermCondictionsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TermCondictionsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TermCondictionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
