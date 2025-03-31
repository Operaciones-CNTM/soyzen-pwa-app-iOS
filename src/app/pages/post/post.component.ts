import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject, OnInit, signal, TemplateRef, ViewChild, AfterViewInit, ElementRef, Input } from '@angular/core';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { Roles } from '@services/auth.service';
import { CardArticleComponent } from '@shared/components/card_article/card_article.component';
import { SectionService, SectionServiceData } from '@services/section.service';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { VgApiService, VgCoreModule } from '@videogular/ngx-videogular/core';
import { VgControlsModule } from '@videogular/ngx-videogular/controls';
import { VgOverlayPlayModule } from '@videogular/ngx-videogular/overlay-play';
import { VgBufferingModule } from '@videogular/ngx-videogular/buffering';
import { Post } from '@interfaces/post';
import { Sanitizer } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ClevertapService } from '@shared/services/clevertap.service';
import { StripHtmlPipe } from '@shared/pipe/stripHtml.pipe';


@Component({
  selector: 'app-post',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDividerModule,
    CardArticleComponent,
    RouterModule,
    VgCoreModule,
    VgControlsModule,
    VgOverlayPlayModule,
    VgBufferingModule,
    StripHtmlPipe
  ],
  templateUrl: './post.component.html',
  styleUrls: ['./post.component.scss','./post-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas:[CUSTOM_ELEMENTS_SCHEMA]

})
export default class PostComponent  implements OnInit{

  private _snackBar = inject(MatSnackBar);

  deviceInfo:any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  loading: boolean = false
  @Input() next:string = '';
  @Input() prev:string = '';
  $audio!: HTMLAudioElement;
  @Input() set setItem(item:any){
    this.post.set(item);
    this.loadSection(item.category.id)
    //console.log('veamos si no mintio',item.category)
  };

  private vgPlayer:VgApiService | undefined;
  public isPlaying = signal(false);

  post = signal<any>(null);
  section:any | undefined;
  idpost:any
  idsection:any
  potsitos = signal<any>([])
  private role = localStorage.getItem('role');
  public subscribe = localStorage.getItem('role') == Roles.SUBSCRIBE;
  private urlMedia = environment.urlMedia;

  private router = inject(Router);
  private sectionService = inject(SectionService)
  private activatedRoute = inject(ActivatedRoute);
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  // public role = signal<string | null>('');
  clevertapService = inject(ClevertapService);
  constructor(
    private sanitizer: DomSanitizer,

    ) {
      this.email.set(localStorage.getItem('email'));
      // this.role.set( localStorage.getItem('role'));
      this.phone.set(localStorage.getItem('phone'));
    }

    detectDevice() {
      const userAgent = navigator.userAgent;

      this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
      this.isTablet = /iPad|Tablet/i.test(userAgent);
      this.isDesktop = !this.isMobile && !this.isTablet;
    }

    extractAndRoundTime(input:string) {
      const match = input.match(/^([\d.]+)([a-zA-Z]+)$/);

      if (match) {
          const number = Math.floor(parseFloat(match[1]));
          const unit = match[2];

          return `${number} ${unit}`;
      } else {
          // Si el formato no es correcto, retornamos null o algún mensaje de error
          return null;
      }
  }

  ngOnInit(): void {

    this.detectDevice()

    this.activatedRoute.params.subscribe(param => {
      this.idpost=param['idPost']
      this.idsection=param['idSection']
      // this.loadPost(param['idPost'])
      // this.loadSection(param['idSection']);
    })
    this.sendEventClevertap();
  }

  onPlayerReady(api: VgApiService) {
    this.vgPlayer = api;
  }
  sanitizeContent(content: string) {
    return this.sanitizer.bypassSecurityTrustHtml(content);
  }
  loadPost(id:any){

    this.loading = true
    this.sectionService.getPost(id).subscribe((data)=>{

      this.post.set(data);
      this.viewPost()
      this.loading = false

      if (data) {
        if (data.postType.name !== 'blog') {
          this._snackBar.open('Este post ha cambiado de tipo. Por favor, regrese al inicio e intente nuevamente.', '', {
            duration:10000,
            horizontalPosition: 'left',
            verticalPosition: 'bottom',
            panelClass:'snack-red'
          });

        }
      }

    },(error:any)=>{
      //console.log('error',error);
      this.loading = false

    })
  }
   loadSection(id:any){
    if(id){
       this.sectionService.getCategory(id).subscribe((data)=>{
        // this.potsitos.set(data.posts);
        this.section=JSON.parse(JSON.stringify(data)).content
      })
    }
  }
  goToPreviousPost() {
    const slug = this.prev; // Obtén el slug completo
    const slugParts = slug.split('/'); // Divide el slug en partes
    const category = slugParts[0]; // 'yoga'
    const subCategory = slugParts[1]; // 'vinyasa'
    const itemSlug = slugParts[2]; 
    this.router.navigate(['/home', slugParts[0], slugParts[1], slugParts[2]]);
  }

  goToNextPost() {
    const slug = this.next; // Obtén el slug completo
    const slugParts = slug.split('/'); // Divide el slug en partes
    const category = slugParts[0]; // 'yoga'
    const subCategory = slugParts[1]; // 'vinyasa'
    const itemSlug = slugParts[2]; 
    this.router.navigate(['/home', slugParts[0], slugParts[1], slugParts[2]]);
  }

  playPause(){
    this.isPlaying() ?
      this.vgPlayer?.pause() :
      this.vgPlayer?.play();
    this.isPlaying.update(e=> !e);
  }

  getImg2(url:string){
    return `${this.urlMedia}${url}`;
  }

  getImgDesktop(post:any){
    if(post){

      if (post?.coverWeb) {
        return this.getImg2(post.coverWeb)
      }else{
        return this.getImg2(post.thumbnail)
      }
    }else{
      return null
    }
  }
 
  getImgMobile(post:any){
    if(post){
      if (post?.coverMobile) {
        return this.getImg2(post?.coverMobile)
      }else{
        return this.getImg2(post.thumbnail)
      }
    }else{
      return null
    }
  }

  isUnLock(item:Post){

    return item.tier?.name == Roles.GUEST ||
          (item.tier?.name == Roles.REGISTER && this.role != Roles.GUEST) ||
            (item.tier?.name == Roles.SUBSCRIBE && this.role == Roles.SUBSCRIBE);
  }


  viewPost(){
    this.sectionService.setViewPost(this.post()!.id)?.subscribe()
  }

  transform(html: string): any {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  goBack() {
    // this.router.events.subscribe((event) => {
    //   if (event instanceof NavigationEnd) {
        // this.previousUrl = this.currentUrl;
        // this.currentUrl = event.url;
       const goba=localStorage.getItem('goback')

       if (goba === 'home') {
        //console.log('entro1', goba);
        localStorage.removeItem('goback');
        this.router.navigate(['/home']);
      } else if (goba) {
        //console.log('entro2', goba);
        localStorage.removeItem('goback');
        this.router.navigate([goba]);
      } else {
        //console.log('entro3', goba);
        localStorage.removeItem('goback');
        this.router.navigate(['/home']);
      }
       

   
  }
  sendEventClevertap(){
      const userId= this.phone() ?? this.email()
        const dataClevertap = {
        timestamp: new Date(),
        user_id: userId ?? '',
        device_type: this.clevertapService.detectDevice(),
        user_subscription: this.role ?? 'guest',
        category:this.post()?.category.name,
        title:this.post()?.title
      }
      console.log("Post clevertap",dataClevertap);
      const category = this.post()?.category.name + " Iniciada";
      this.clevertapService.sendEvent(category, dataClevertap);
  }
}
