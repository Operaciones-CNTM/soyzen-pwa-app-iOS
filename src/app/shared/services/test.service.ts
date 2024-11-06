import { Injectable, computed, inject, signal } from '@angular/core';
import { BodyTest, Test, TestGet } from '@interfaces/test.interface';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';


export interface TestServiceData{
  loading:boolean,
  tests:BodyTest[],
  ip:string,
  name:string | null,
  epoch:string
}


@Injectable({
  providedIn: 'root'
})
export class TestService {

  private http = inject(HttpClient);
  private router = inject(Router);
  private urlApi = environment.apiUrl;

  #testData = signal<TestServiceData>({
    loading:false,
    tests:[],
    ip: '',
    name:null,
    epoch:''
  });

  #testProgressQuestions = signal<any>(null);

  public testData = computed(() => this.#testData());
  public testProgress = computed(() => this.#testProgressQuestions());
  // form = this.formBuilder.group({
  //   name: ['', Validators.required],
  //   code: ['', Validators.required],
  //   trayectos: [[], Validators.required],
  // })


  constructor(){

  }

  public test = signal<Test>({
    name:'',
    focus:0,
    dream:1,
    energy:1,
    feeding:1,
    goals:0,
    kindness:1,
    patient:0,
    physical_activity:1,
    stress:0,
    behavior:1,
  });

  saveName(name:string){
    localStorage.setItem('name',name)
    this.#testData.update(
      value=> ({...value, name:name})
    );
    this.generateUuidToken().subscribe()
  }

  getTests():Observable<TestGet | null>{
    this.#testData.update(
      value=> ({...value, loading:true})
    );

    const response = this.http.get<TestGet>(`${this.urlApi}/questions/grouped-by-pillar/1`);
    this.#testData.update(
      value=> ({...value, loading:false})
    );
    return response;
  }


  generateUuidToken(){
    this.#testData.update(
      value=> ({...value, loading:true})
    );
    const response = this.http.get<any>(`${this.urlApi}/questions/grouped-by-pillar/1`).pipe(
      tap(data=>{
        // const ip = data.ip.replaceAll('.','');
        const epoch = new Date(2010, 6, 26).getTime() / 1000;
        localStorage.setItem('uuidToken', `${this.#testData().name}${epoch}`);
        this.#testData.update(
          value=> ({...value, loading:false,  epoch: epoch.toString()})
        );
        this.saveProgressTest();
      })
    );

    return response;

  }


  async saveProgressTest() {
    this.#testData.update(value => ({ ...value, loading: true }));
  
    const uuidToken = localStorage.getItem('uuidToken');
    
    try {
      // Realizamos la petición HTTP y esperamos su respuesta
      await this.http.post<any>(`${this.urlApi}/guest/answer`, {
        "uuidToken": uuidToken,
        "ipAddress": this.#testData().ip,
        "name": this.#testData().name,
        questions: this.#testProgressQuestions()?.guestAnswers ?? []
      }).toPromise();
  
      // Si no hay respuestas de invitado, obtenemos el progreso
      if (!this.#testProgressQuestions()?.guestAnswers) {
        await this.getProgress(uuidToken!).toPromise();
      }
  
      // Actualizamos el estado de loading a false
      this.#testData.update(value => ({ ...value, loading: false }));
      
    } catch (error) {
      console.error('Error guardando el progreso', error);
      
      // Aseguramos que loading sea false en caso de error
      this.#testData.update(value => ({ ...value, loading: false }));
    }
  }

  setProgress(question:any){
    const list = this.#testProgressQuestions()?.guestAnswers.filter((dat:any)=> dat.questionId != question.questionId)
    this.#testProgressQuestions.update((value:any)=>({...value, guestAnswers:[...list, question]}))
  }

  getProgress(uuidToken : string):Observable<any | null>{

      return this.http.get<any>(`${this.urlApi}/guest/bytoken/${uuidToken}`).pipe(
        tap((data)=>{
          const {name, uuidToken, ipAddress} = data;
          //console.log('resp ', data)
          this.#testData.update(
            value=> ({...value, loading:false, name, ip:ipAddress})
          );
          this.#testProgressQuestions.set(data);
        })
      );
  }

}
