import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BibliotecaDetailsComponent } from './biblioteca-details.component';

describe('BibliotecaDetailsComponent', () => {
  let component: BibliotecaDetailsComponent;
  let fixture: ComponentFixture<BibliotecaDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BibliotecaDetailsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BibliotecaDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
