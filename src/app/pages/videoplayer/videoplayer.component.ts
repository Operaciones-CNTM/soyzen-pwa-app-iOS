import { CommonModule,Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, inject, Input, Output, signal, TemplateRef, ViewChild, OnChanges, SimpleChanges, ChangeDetectorRef} from '@angular/core';
import {VgApiService, VgCoreModule} from '@videogular/ngx-videogular/core';
import {VgControlsModule} from '@videogular/ngx-videogular/controls';
import {VgOverlayPlayModule} from '@videogular/ngx-videogular/overlay-play';
import {VgBufferingModule} from '@videogular/ngx-videogular/buffering';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { environment } from '../../../environments/environment';
import {MatBottomSheet, MatBottomSheetModule} from '@angular/material/bottom-sheet';
import { Post } from '@interfaces/post';
import { SectionService } from '@services/section.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '@services/auth.service';
import { ModalSubscriptionComponent } from '@shared/components/modal-subscription/modal-subscription.component';
import { ClevertapService } from '@shared/services/clevertap.service';
import { NavigationService } from '@shared/services/navigation.service';

@Component({
  selector: 'app-videoplayer',
  standalone: true,
  imports: [
    CommonModule,
    VgCoreModule,
    VgControlsModule,
    VgOverlayPlayModule,
    VgBufferingModule,
    MatDialogModule,
    MatIconModule,
    MatBottomSheetModule,
    RouterModule,
    ModalSubscriptionComponent
    
  ],
  templateUrl: './videoplayer.component.html',
  styleUrls: ['./videoplayer.component.scss', './videoplayer-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class VideoplayerComponent implements OnChanges {
  private activatedRoute = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  @Input() urlPlayer:string = '';
  @Input() next:string = '';
  @Input() prev:string = '';
  @Input() isLock:boolean = false;
  @ViewChild('modalFeel') modalFeel!: TemplateRef<any>;
  @ViewChild('modalFeelMeditation') modalFeelMeditation!: TemplateRef<any>;

  @ViewChild('modalInfo') modalInfo!: TemplateRef<any>;
  @Input() set pause(pause:boolean){
    this.feelSelect.set(null)
    if(pause && this.isPlaying()){
      this.vgPlayer?.pause();
      this.isPlaying.update(e=> !e);
    }
  };
 
  @Input() set setItem(item:Post){
    this.post.set(item);
    this.getFeedBack();
  };
  @Output() nextMedia = new EventEmitter<boolean>();
  @Output() prevMedia = new EventEmitter<boolean>();
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  public role = signal<string | null>('');
  clevertapService = inject(ClevertapService);
  private navigationService = inject(NavigationService);
  
  constructor(private location: Location, private router: Router){
    this.email.set(localStorage.getItem('email'));
    this.role.set( localStorage.getItem('role'));
    this.phone.set(localStorage.getItem('phone'));
  }

  private vgPlayer:VgApiService | undefined;
  private currentVideoUrl: string = '';

  public urlMedia = environment.urlMedia;
  private  _bottomSheet = inject(MatBottomSheet);
  private dialog = inject(MatDialog);
  public isPlaying = signal(false);
  public feelSelect = signal<number | null>(null);
  public post = signal<Post | null>(null);
  private sectionService = inject(SectionService);
  private authService = inject(AuthService);
  private ctrlModals:MatDialogRef<any> | null = null;

  public controlVideoPlayer = signal({
    isOver:false,
    hideTop:true,
  });


  private timeOut:any;

  ngOnChanges(changes: SimpleChanges) {
    // Detectar cambios en urlPlayer
    if (changes['urlPlayer'] && changes['urlPlayer'].currentValue !== changes['urlPlayer'].previousValue) {
      const newUrl = this.getMedia();
      
      // Solo actualizar si la URL realmente cambió
      if (newUrl !== this.currentVideoUrl) {
        this.currentVideoUrl = newUrl;
        this.reloadVideo();
      }
    }
  }

  getMedia(){
    return `${this.urlMedia}${this.urlPlayer}`;
  }

  reloadVideo() {
    if (this.vgPlayer) {
      // Pausar el video actual
      this.vgPlayer.pause();
      
      // Resetear el estado de reproducción
      this.isPlaying.set(false);
      
      // Resetear el tiempo actual
      this.vgPlayer.currentTime = 0;
      
      // Forzar la recarga del video a través del elemento HTML
      setTimeout(() => {
        if (this.vgPlayer) {
          // Acceder al elemento video directamente
          const videoElement = this.vgPlayer.getDefaultMedia().elem as HTMLVideoElement;
          if (videoElement) {
            // Cambiar la src del source para forzar recarga
            const sourceElement = videoElement.querySelector('source');
            if (sourceElement) {
              const newSrc = this.getMedia();
              sourceElement.src = newSrc;
              console.log('Actualizando source src:', newSrc);
            }
            
            // Cargar el nuevo video
            videoElement.load();
          }
          
          // Forzar detección de cambios
          this.cdr.detectChanges();
        }
      }, 100);
    }
  }

  goBack() {
    // Usar el NavigationService unificado para la navegación de retorno
    this.navigationService.goBack();
  }

  onPlayerReady(api: VgApiService) {
    this.vgPlayer = api;
    
    // Establecer la URL actual inicial
    this.currentVideoUrl = this.getMedia();

    this.vgPlayer.getDefaultMedia().subscriptions.ended.subscribe(
      () => {
          this.vgPlayer!.getDefaultMedia().currentTime = 0;
          this.viewPost()
      }
    );

    // Suscribirse a cambios en el estado del video
    this.vgPlayer.getDefaultMedia().subscriptions.loadStart.subscribe(() => {
      console.log('Video loading started:', this.currentVideoUrl);
    });

    this.vgPlayer.getDefaultMedia().subscriptions.canPlay.subscribe(() => {
      console.log('Video can play:', this.currentVideoUrl);
    });

    this.vgPlayer.getDefaultMedia().subscriptions.error.subscribe((error) => {
      console.error('Video error:', error);
    });
  }

  playPause(){
    this.isPlaying() ?
      this.vgPlayer?.pause() :
      this.vgPlayer?.play();
    this.isPlaying.update(e=> !e);
    this.sendEventClevertap()
  }

  stop(){
    this.vgPlayer?.pause();
    this.vgPlayer!.currentTime = 0;
    this.isPlaying() && this.isPlaying.update(e=> !e);

  }

  Replay(){
    let time = this.vgPlayer?.currentTime;
    this.vgPlayer!.currentTime = (time - 10 < 0) ? 0 : (time - 10);
  }

  Forward(){
    let time = this.vgPlayer?.currentTime;
    this.vgPlayer!.currentTime = (time + 10 > this.vgPlayer?.duration) ? (this.vgPlayer?.duration-1) : (time + 10);
  }

  ReplayMore(){
    // this.prevMedia.emit(true);
    const slug = this.prev; // Obtén el slug completo
    const slugParts = slug.split('/'); // Divide el slug en partes
    const category = slugParts[0]; // 'yoga'
    const subCategory = slugParts[1]; // 'vinyasa'
    const itemSlug = slugParts[2]; 
    this.router.navigate(['/home', slugParts[0], slugParts[1], slugParts[2]]);
  }

  ForwardMore(isModal: boolean = false){
    // this.nextMedia.emit(!isModal);
    const slug = this.next; // Obtén el slug completo
    const slugParts = slug.split('/'); // Divide el slug en partes
    const category = slugParts[0]; // 'yoga'
    const subCategory = slugParts[1]; // 'vinyasa'
    const itemSlug = slugParts[2]; 
    this.router.navigate(['/home', slugParts[0], slugParts[1], slugParts[2]]);
  }
  showTopControl(){
    if(!this.controlVideoPlayer().isOver){
      this.controlVideoPlayer.update(value=>({...value, isOver:true,hideTop:false}));
    }
    clearTimeout(this.timeOut);

    this.timeOut = setTimeout(()=>{
      this.controlVideoPlayer.update(value=>({...value, hideTop:true}));
      setTimeout(()=>{
        this.controlVideoPlayer.update(value=>({...value, isOver:false}));
      },500)
    },1000);
  }

  openFeelModal(){
    this.ctrlModals = this.dialog.open(this.modalFeel, {
      width: '100%',
      height: '100%',
      maxHeight:'320px',
      maxWidth:'505px',
      panelClass: 'panel-feel'
    });
  }

  openBottomSheet(): void {
    this._bottomSheet.open(this.modalInfo);
  }

  setFeedback(id:any,name:any){
    this.feelSelect.set(id)
    if(name == 'Sin ánimo'){
      this.ctrlModals?.close();
      this.dialog.open(this.modalFeelMeditation, {
        width: '100%',
        height: '100%',
        maxHeight:'320px',
        maxWidth:'505px',
        panelClass: 'panel-feel'
      });
    }
    this.sectionService.setFeelPost({idPost:this.post()?.id, feedback: id})
  }


  viewPost(){
    this.sectionService.setViewPost(this.post()!.id)?.subscribe()
  }

  getImg(url:string){
    return `${this.urlMedia}${url}`;
  }

  getFeedBack(){
    this.sectionService.getFeedback(this.post()!.id)?.subscribe(
      (data)=>{
        this.feelSelect.set(data.id);
      }
    )
  }
  isLock2(item:Post){
    return !this.authService.isUnLock(item);
  }

  sendEventClevertap(){
    if (this.isPlaying()) {
      const userId= this.phone() ?? this.email()
        const dataClevertap = {
        timestamp: new Date(),
        user_id: userId ?? '',
        device_type: this.clevertapService.detectDevice(),
        user_subscription: this.role() ?? 'guest',
        category:this.post()?.category.name,
        title:this.post()?.title
      }
      const category = this.post()?.category.name + " Iniciada";
      this.clevertapService.sendEvent(category, dataClevertap);
    }
  }
}
