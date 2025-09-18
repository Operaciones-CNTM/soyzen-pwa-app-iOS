import { TermConditionsOperatorComponent } from './term-conditions-operator.component';
import { ComponentFixture, TestBed } from '@angular/core/testing';


describe('TermConditionsOperatorComponent', () => {
  let component: TermConditionsOperatorComponent;
  let fixture: ComponentFixture<TermConditionsOperatorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TermConditionsOperatorComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TermConditionsOperatorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
