import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal, AfterViewInit, computed, Renderer2, ViewChild, ElementRef, TemplateRef, ChangeDetectorRef } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {MatDividerModule} from '@angular/material/divider';
import { AuthService, AuthServiceData, LinkServiceData, Roles } from '@services/auth.service';
import {MatMenuModule} from '@angular/material/menu';
import { ActivatedRoute, NavigationEnd, NavigationStart, Router, RouterModule } from '@angular/router';
import { NofityItemComponent } from '@shared/components/nofity-item/nofity-item.component';
import { notifyItem, typeNotify } from '@interfaces/notify-item';
import { FooterComponent } from '@shared/components/layout/footer/footer.component';
import { Subject, debounceTime, filter, tap } from 'rxjs';
import { SectionService, SectionServiceData } from '@services/section.service';
import { environment } from '../../../../environments/environment';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatBottomSheet, MatBottomSheetConfig, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import VideoplayerComponent from '../../videoplayer/videoplayer.component';
import AudioPlayerComponent from '../../audio-player/audio-player.component';
import { ModalSubscribeAlertComponent } from '@shared/components/modal-subscribe-alert/modal-subscribe-alert.component';
import { PostMediaType } from '@interfaces/post';
import { toSignal } from '@angular/core/rxjs-interop';
import { ClevertapService } from '@shared/services/clevertap.service';
import { ModalSubscriptionComponent } from '@shared/components/modal-subscription/modal-subscription.component';
import { AppComponent } from '../../../app.component';
import { OperatorsComponent } from '@shared/components/operators/operators.component';
import { SearchComponent, SearchItem, SearchConfig } from '@shared/components/search/search.component';
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDividerModule,
    MatMenuModule,
    FormsModule,
    RouterModule,
    NofityItemComponent,
    FooterComponent,
    VideoplayerComponent,
    AudioPlayerComponent,
    MatDialogModule,
    MatBottomSheetModule,
    ModalSubscribeAlertComponent,
    ModalSubscriptionComponent,
    OperatorsComponent,
    SearchComponent
  ],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss','./header-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})

export default class HeaderComponent implements AfterViewInit {
tryandbuy: boolean = false;
  deviceInfo:any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  loading: boolean = false

  @ViewChild('modalVideo') modalVideo!: TemplateRef<any>;
  @ViewChild('modalAudio') modalAudio!: TemplateRef<any>;
  @ViewChild('modalEvent') modalEvent!: TemplateRef<any>;
  @ViewChild('modalSubscribeAlert') modalSubscribeAlert!: TemplateRef<any>;

  private urlMedia = environment.urlMedia;
  public router = inject(Router);
  private sectionService = inject(SectionService);
  private renderer = inject(Renderer2);
  private dialog = inject(MatDialog);
  private bottomSheet = inject(MatBottomSheet);
  private authService = inject(AuthService);
  clevertapService = inject(ClevertapService);

  public roles = Roles;
  public role = signal<string | null>('');
  public listNotify: notifyItem[] = [
    {
      type: typeNotify.zen,
      title: 'Te quedan 8 días de Programa Gratis',
      time: '1 hr'
    },
    {
      type: typeNotify.yoga,
      title: '¡Es hora de tu clase de Yoga!',
      time: '1 min'
    },
    {
      type: typeNotify.meditation,
      title: 'Meditación para dormir',
      time: '3 hrs'
    },
    {
      type: typeNotify.taroscope,
      title: 'Taróscopo por Fabiola Bejarano - 26 Oct.',
      time: '2 días'
    },
    {
      type: typeNotify.peace_mind,
      title: 'Sin salud mental no hay nada',
      time: '1 sem'
    },
  ];

  private routeActive = inject(Router);
  public notifications = signal<notifyItem[]>([]);
  private inputSubject = new Subject<string>();
  public sectionData = computed<SectionServiceData>(()=> this.sectionService.sectionData());
  public authData = computed<AuthServiceData>(()=> this.authService.authData());
  public linkData = computed<LinkServiceData>(()=> this.authService.linkData());
  public route = toSignal(this.routeActive.events.pipe(
    filter(event => event instanceof NavigationEnd),
    tap(
      (data)=> this.routeActual.set(this.router.url)
    )
)
 );

  public searchText:string = '';
  public listSearch = signal<null | [] | any>(null);
  public showSearch = signal<boolean>(false);
  public showNotify = signal<boolean>(false);
  
  // Configuración del nuevo componente de búsqueda
  public searchConfig: SearchConfig = {
    placeholder: '¿En qué te enfocarás hoy?',
    debounceTime: 500,
    minCharacters: 1,
    hideOnRoutes: ['section', 'programa', 'profile'],
    maxWidth: '350px',
  };
  
  public routeActual = signal<string>('');
  public nombre = signal<string | null>('');
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  urlPlayer:string = '';
  url_img:string = '';
  title:string = '';
  category:string = '';
  test:any
  responseTry:any
  
  constructor(
    private appComponent: AppComponent,
    private cdr: ChangeDetectorRef
  ){
    this.notifications.set(this.listNotify);
    this.routeActual.set(this.router.url);
    this.nombre.set(localStorage.getItem('name'));
    this.email.set(localStorage.getItem('email'));
    this.role.set( localStorage.getItem('role'));
    this.phone.set(localStorage.getItem('phone'));
    this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
      this.responseTry = tryAndBuy;
      this.tryandbuy = tryAndBuy ? tryAndBuy.active : false;
      this.cdr.markForCheck();
    });
  }

  detectDevice() {
    const userAgent = navigator.userAgent;

    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }
  ngOnInit(){
    this.detectDevice()
  }
ngOnchanges(){
  this.routeActual.set(this.router.url);
  this.nombre.set(localStorage.getItem('name'));
  this.email.set(localStorage.getItem('email'));
  this.role.set( localStorage.getItem('role'));
}
  ngAfterViewInit(): void {
    this.inputSubject.pipe(debounceTime(500)).subscribe((e:any) => {
      this.searchInvestigator(e)
    });
    this.authService.getNotification();
    // this.authService.getCancelar()


  }

  searchInvestigator(data:any) {
    if(data == ''){
      this.listSearch.set(null);
      this.showSearch.set(false);
      return;
    }

    this.sectionService.searchPosts(data).subscribe((res) => {
      const formattedData = res.map((item:any) => {
        const searchTerms = [data]; // Replace with actual search terms
        item.title = item.title.replace(new RegExp(searchTerms.join('|'), 'gi'), (match:any) => `<b class="text-[14px] leading-[19.07px]">${match}</b>`);
        return item;
      });

      this.listSearch.set(formattedData);
      this.showSearch.set(true);

    });


  }

  onInputChange(value: any) {
    this.inputSubject.next(value.target.value);
  }

  getImage(img:string){
    return `${this.urlMedia}${img}`
  }

  logout(){
    const dataClevertap = {
      timestamp: new Date(),
      user_id: this.phone() ?? this.email(),
      device_type: this.clevertapService.detectDevice(),
      user_subscription: this.role() ?? ''
    }
    
    // Enviar evento de logout a Clevertap
    this.clevertapService.sendEvent("Logout", dataClevertap);
    
    // Limpiar la sesión usando el servicio de autenticación
    this.authService.logout();
    
    // Restablecer signals locales
    this.nombre.set(null);
    this.email.set(null);
    this.role.set('guest');
    this.phone.set(null);
    
    // Forzar la detección de cambios
    this.cdr.markForCheck();

    // Recargar la página actual para forzar la actualización completa del estado
    window.location.reload();
  }

  clearNotify(event:any){
    event.stopPropagation();
    this.authService.clearNotification()
  }

  openPost(item:any){


    if(this.isUnLock(item)){
      this.test=item
      this.urlPlayer = item.audioUrl
      this.url_img = item.thumbnail
      this.title = item.title
      this.category = item.category

      if(item.posttype == PostMediaType.audio){
        this.dialog.open(this.modalAudio, {
          width: '100%',
          height: '100%',
          maxWidth:'100%',
          // data:
          panelClass: 'full-screen-modal-player'
        });
      }

      else if(item.posttype == PostMediaType.video){
        this.urlPlayer = item.videoUrl

        this.dialog.open(this.modalVideo, {
          width: '100%',
          height: '100%',
          maxWidth:'100%',
          panelClass: 'full-screen-modal-player'
        });
      } else{
        this.router.navigateByUrl(`home/post/${item.id}`);
      }
    }else{
      this.dialog.open(this.modalEvent, {
        width: this.isMobile ? '343px' : '505px',
        height: this.isMobile ? '251px' : '320px',
        panelClass: 'full-screen-modal'
      });
    }
  }

  isUnLock(item:any){

    return item.tier == Roles.GUEST ||
          (item.tier == Roles.REGISTER && this.role() != Roles.GUEST) ||
            (item.tier == Roles.SUBSCRIBE && this.role() == Roles.SUBSCRIBE);
  }
  close(){
    this.dialog.closeAll()
  }

  openAlertSubscribe(){
    this.dialog.open(this.modalSubscribeAlert, {
      width: '100%',
        // height: '100%',
        // maxHeight:'420px',
        maxWidth: this.isMobile ? '343px': '505px',
      panelClass: 'panel-suscription'

      // data:
    });
  }

  showInput(){
    return !this.routeActual().includes('section') && !this.routeActual().includes('programa')&& !this.routeActual().includes('profile')
  }

  openNotify(){
    this.showNotify.set(true)
  }
  closeNotify(){
    this.showNotify.set(false)
  }

  openDialog(item:any): void {
    // //console.log('Post data:', this.post());
    if(this.isUnLock(item)){
    
      const postTypeName = item.posttype;  // Usa el operador opcional
    
  
      if (postTypeName !== PostMediaType.ads) {
        // this.router.navigate(['home/postModal', this.post()!.id,  postTypeName]);
        if(postTypeName==PostMediaType.video){
          const slug = item.slug; // Obtén el slug completo
          const slugParts = slug.split('/'); // Divide el slug en partes
          const category = slugParts[0]; // 'yoga'
          const subCategory = slugParts[1]; // 'vinyasa'
          const itemSlug = slugParts[2]; 
          this.router.navigate(['/home', slugParts[0], slugParts[1], slugParts[2]]);
        }else if(postTypeName==PostMediaType.audio || postTypeName==PostMediaType.blog){
          //console.log('entramos buscador',item)
          const slug = item.slug; // Obtén el slug completo
          const slugParts = slug.split('/'); // Divide el slug en partes
          const category = slugParts[0]; // 'yoga'
          const subCategory = slugParts[1]; // 'vinyasa'
          const itemSlug = slugParts[2]; 
          this.router.navigate(['/home',slugParts[0], slugParts[1], slugParts[2]]);
        }
        // this.openVideoModal(this.post()!.id);
      } else {
        this.router.navigateByUrl('home');
      }
    } else {
      this.dialog.open(this.modalEvent, {
        width: this.isMobile ? '343px' : '505px',
        height: this.isMobile ? '251px' : '320px',
        panelClass: 'full-screen-modal'
      });
    }
  }

  sendEventClevertapTryAndBuy(){
    if (this.tryandbuy) {
      const userId= this.phone() ?? this.email()
        const dataClevertap = {
        timestamp: new Date(),
        user_id: userId ?? '',
        device_type: this.clevertapService.detectDevice(),
        user_subscription: this.role() ?? 'guest'
      }
      console.log("Try and buy",dataClevertap);
      this.clevertapService.sendEvent("Try And Buy", dataClevertap);
    }
  }

  openOperatorsModal() {
    if (this.isMobile) {
      const config: MatBottomSheetConfig = {
        panelClass: 'custom-bottom-sheet',
        disableClose: false,
        hasBackdrop: true,
        backdropClass: 'bottom-sheet-backdrop',
      };
      this.bottomSheet.open(OperatorsComponent, config);
    } else {
      this.dialog.open(OperatorsComponent, {
        width: '770px',
        maxWidth: '770px',
        height: '384px',
        maxHeight: '384px',
        panelClass: 'operators-modal'
      });
    }
  }

  // Método para manejar la selección de elementos de búsqueda
  onSearchItemSelected(item: SearchItem) {
    // Usar el método existente openDialog que ya maneja toda la lógica
    this.openDialog(item);
  }

  // Método para manejar cambios en el estado de búsqueda
  onSearchStateChange(isActive: boolean) {
    // Opcionalmente manejar el estado de búsqueda activa/inactiva
    // Por ejemplo, para ocultar otros elementos cuando está activa la búsqueda
  }
}
