import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatSliderChange, MatSliderModule } from '@angular/material/slider';
import { BodyTest, TypeTest, AnswerTest } from '@interfaces/test.interface';
import { TestService, TestServiceData } from '@services/test.service';
import { FeelingCardComponent } from '../feeling_card/feeling_card.component';
import { Router } from '@angular/router';
import { TestProgressComponent } from '../test_progress/test_progress.component';

@Component({
  selector: 'app-test-item',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatSliderModule,
    FeelingCardComponent,
    TestProgressComponent
  ],
  templateUrl: './test-item.component.html',
  styleUrl: './test-item.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TestItemComponent implements OnInit {

  @Input({ required: true }) set setTest(test: BodyTest) {
    this.test.set(test);
    (this.test()!.type == this.type_test.multiple || this.test()?.type == this.type_test.select_icon) && (this.multiList = this.test()!.answers);
    this.test()!.type == this.type_test.range && this.setRangeValues();
    this.test()!.type == this.type_test.select_single && (this.select.set(this.test()!.answers[0].id));
    this.setValueHistory()
  };
  @Input() percentProgress:number = 0;
  @Input() titleProgress:string = ''; 
  public selectedContent = signal('');
  public selectedImage = '';
  public type_test = TypeTest;

  private testService = inject(TestService);
  private cdr= inject(ChangeDetectorRef)
  @Output() nextStepEmitter = new EventEmitter<boolean>();
  @ViewChild('textElement') textElement!: ElementRef;
  private router = inject(Router);
  isOneLine = false;
  isTwoLines = false;
  public test = signal<BodyTest | null>(null);

  // * TYPE RANGE
  public percent = new FormControl();
  public percentSignal = toSignal(this.percent.valueChanges);

  public firstValue = signal('');
  public lastValue = signal('');
  public currentSliderValue: number = 0;
  calculatedTransformValue: string = '';
  private feelings_data =
    {
      first: "assets/images/feelings/icoNoSeguro4.png",
      second: "assets/images/feelings/icoEstresado2.png",
      three: "assets/images/feelings/icoIndiferente3.png",
      four: "assets/images/feelings/mood.png",
      five: "assets/images/feelings/icoEntusiasmado1.png",
    }

    public feeling = computed(() => {
      const value = this.percentSignal() || 0;
      // //console.log('chontaduro',value)
      if (value <= 20) {
        return this.feelings_data.first;
      } else if (value <= 40) {
        return this.feelings_data.second;
      } else if (value <= 60) {
        return this.feelings_data.three;
      } else if (value <= 80) {
        return this.feelings_data.four;
      } else {
        return this.feelings_data.five;
      }
    });



    // onSliderChange(event: any) {
    //   const value = event?.value || event.target?.value || 0; // Obtenemos el valor del slider
 
    //   // Encuentra el índice del valor correspondiente en base a la ponderación
    //   const index = this.test()?.answers.findIndex((answer) => value <= answer.ponderation);
    //   const selectedAnswer = this.test()?.answers[index!];
    //   //console.log('respuesta en net ',selectedAnswer)
    //   this.currentSliderValue = +value; 
    //   this.calculatedTransformValue = `translateX(-${this.percent.value}%)`;
    //   if (selectedAnswer) {
    //     //console.log('testnet',selectedAnswer)
    //     this.selectedContent.set(selectedAnswer.content); // Actualiza el contenido mostrado debajo del slider
    //     this.percent.setValue(value);
    //     this.currentSliderValue=selectedAnswer.ponderation
    //     this.calculatedTransformValue = `translateX(-${this.currentSliderValue}%)`;
    
    //   }
    // }

    onSliderChange(event: any) {
      const value = event?.value || event.target?.value || 0; // Obtenemos el valor del slider
   
      const index = this.test()?.answers.findIndex((answer) => value <= answer.ponderation);
      const selectedAnswer = this.test()?.answers[index!];
      this.currentSliderValue = +value;
      this.calculatedTransformValue = `translateX(-${this.percent.value}%)`;
  
      if (selectedAnswer) {
        this.selectedContent.set(selectedAnswer.content); // Actualiza el contenido mostrado debajo del slider
        this.percent.setValue(value);
        this.currentSliderValue = selectedAnswer.ponderation;
        this.calculatedTransformValue = `translateX(-${this.currentSliderValue}%)`;
        
        // Forzar la actualización del cambio en la vista
        this.cdr.markForCheck();
      }
    }
  

    getTextSlider(event:any): string {

      return `12`;
    }



  // * TYPE MULTI
  public multiList: AnswerTest[] = [];
  public multiSelected = signal<AnswerTest[]>([])


  // * SINGLE SELECT
  public select = signal<number | null>(null);

  // * SELECT ICON

  public selectIcon = signal<boolean>(false);


  questionAnswer = signal<any>(null);
  public testData = computed<TestServiceData>(() => this.testService.testData());
  public testProgress: any = computed<TestServiceData>(() => this.testService.testProgress());

  ngOnInit(): void {
    this.onSliderChange(this.percent.value || 1);
    this.calculatedTransformValue = `translateX(-${this.currentSliderValue}%)`;
 
   
  }

  

  // nexStep() {
  //   this.test()!.type == this.type_test.select_single && this.updateProgress([this.select()]);

  //   if (this.test()!.type == this.type_test.range) {
  //     const pond:any = this.test()!.answers.find((ans: any) => this.percent.value <= ans.ponderation)
  //     this.onSliderChange({value:pond.ponderation});
  //     const index = this.test()?.answers.findIndex((value) => this.percent.value <= value.ponderation);
  //     this.updateProgress([this.test()?.answers[index!].id])
  //   }

  //   this.test()!.type == this.type_test.multiple && this.updateProgress(this.multiSelected().map(value => value.id));

  //   this.testService.setProgress(this.questionAnswer());

  //   this.testService.test.update(value => ({ ...value, focus: this.percent.value }));
  //   this.nextStepEmitter.emit(true);
  // }
ngOnChanges(){
  // this.checkTextLines();
  const res = this.testProgress()?.guestAnswers.find((data: any) => data.questionId == this.test()!.id)

  if (res) {
    if (this.test()!.type == this.type_test.range) {
      const pond:any = this.test()!.answers.find((ans: any) => ans.id == res.answers[0])
      this.percent.setValue(pond.ponderation)
      //console.log('esto',{value:pond.ponderation})
       this.onSliderChange({value:pond.ponderation});
       this.cdr.markForCheck();
    }
  }else{
    this.onSliderChange(this.percent.value || 1);
    this.calculatedTransformValue = `translateX(-${this.currentSliderValue}%)`;
    this.cdr.markForCheck();
  } 

}
  nexStep() {
    this.test()!.type == this.type_test.select_single && this.updateProgress([this.select()]);

    if (this.test()!.type == this.type_test.range) {
      const pond: any = this.test()!.answers.find((ans: any) => this.percent.value <= ans.ponderation);
      this.onSliderChange({ value: pond.ponderation });
      const index = this.test()?.answers.findIndex((value) => this.percent.value <= value.ponderation);
      this.updateProgress([this.test()?.answers[index!].id]);

      // Asegurarse de que selectedContent se actualice inmediatamente
      const selectedAnswer = this.test()?.answers[index!];
      if (selectedAnswer) {
        this.selectedContent.set(selectedAnswer.content);
      }

      // Forzar la actualización del cambio en la vista
      this.cdr.markForCheck();
    }

    this.test()!.type == this.type_test.multiple && this.updateProgress(this.multiSelected().map(value => value.id));

    this.testService.setProgress(this.questionAnswer());

    this.testService.test.update(value => ({ ...value, focus: this.percent.value }));
    this.nextStepEmitter.emit(true);
  }
  
  toogleSelect(answer: AnswerTest) {

    const index = this.multiSelected().findIndex(value => value.id == answer.id);
    index < 0 ?
      this.multiSelected.update(value => [...value, answer]) :
      this.multiSelected.update(value => {
        value.splice(index, 1)
        return value;
      });
    // this.testService.test.update(value => ({...value, interests: this.multiSelected()}));

  }

  isSelected(answer: AnswerTest) {
    return this.multiSelected().findIndex(value => value.id == answer.id) > -1;
  }

  setRangeValues() {
    this.percent.setValue(0);
    this.test.update((value) => (
      {
        ...value!,
        answers: this.test()?.answers.map(
          (data, index) => (
            {
              ...data,
              ponderation: (100 / this.test()!.answers.length) * (index + 1)
            }
          )
        )!
      }));
    this.firstValue.set(this.test()!.answers[0].content);
    this.lastValue.set(this.test()!.answers[this.test()!.answers.length - 1].content);
  }

  selectFeel(feeling: any) {
    this.updateFeelingsSelect(feeling)
    // this.test.update((data) => ({
    //   ...data,
    //   feeling
    // }));

  };

  updateFeelingsSelect(feeling: any) {
    const index: number = this.test()?.answers.findIndex((value) => value.id == feeling.id)!;
    let answers: AnswerTest[] = [...this.multiList];
    answers.splice(index, 1, { ...feeling, selected: true })
    this.test.update((value) => {
      return { ...value!, answers: answers };
    })
    this.selectIcon.set(true)
    this.updateProgress([feeling.id]);
  }

  updateProgress(answers: any) {
    const questionId = this.test()?.id;
    this.questionAnswer.set({ questionId, answers });
  }

  setValueHistory() {

    const res = this.testProgress()?.guestAnswers.find((data: any) => data.questionId == this.test()!.id)

    if (res) {
      if (this.test()!.type == this.type_test.range) {
        const pond:any = this.test()!.answers.find((ans: any) => ans.id == res.answers[0])
        this.percent.setValue(pond.ponderation)
        //console.log('esto',{value:pond.ponderation})
         this.onSliderChange({value:pond.ponderation});
      }
      if (this.test()!.type == this.type_test.select_icon) {
        const pond:any = this.test()!.answers.find((ans: any) => ans.id == res.answers[0])
        this.updateFeelingsSelect(pond)
      }
      if (this.test()!.type == this.type_test.select_single) {
        const pond:any = this.test()!.answers.find((ans: any) => ans.id == res.answers[0])
        this.select.set(pond.id)
      }
    }

  }

  ngAfterViewInit() {
    this.checkTextLines();
  }

  

  checkTextLines() {
    const element = this.textElement.nativeElement;
    const lineHeight = parseInt(window.getComputedStyle(element).lineHeight, 10);
    const height = element.offsetHeight;
    
    const numberOfLines = Math.floor(height / lineHeight);

    if (numberOfLines === 1) {
      this.isOneLine = true;
      this.isTwoLines = false;
      //console.log('esto1',this.isTwoLines)
    } else if (numberOfLines === 2) {
      this.isOneLine = false;
      this.isTwoLines = true;
      //console.log('esto2',this.isTwoLines)
    } else {
      this.isOneLine = false;
      this.isTwoLines = false;
      //console.log('esto3',this.isTwoLines)
    }

    //console.log('esto',this.isTwoLines)
    this.cdr.detectChanges();
  }
  golater(){
    this.router.navigate(['/']);
  }
}
