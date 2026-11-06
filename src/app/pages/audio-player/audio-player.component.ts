import { CommonModule,Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, OnDestroy, Output, TemplateRef, ViewChild, inject, signal } from '@angular/core';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { VgBufferingModule } from '@videogular/ngx-videogular/buffering';
import { VgControlsModule } from '@videogular/ngx-videogular/controls';
import { VgApiService, VgCoreModule } from '@videogular/ngx-videogular/core';
import { VgOverlayPlayModule } from '@videogular/ngx-videogular/overlay-play';
import { environment } from '../../../environments/environment';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { Post } from '@interfaces/post';
import { SectionService } from '@services/section.service';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '@services/auth.service';
import { ModalSubscriptionComponent } from '@shared/components/modal-subscription/modal-subscription.component';
import { LanguageSwitcherComponent } from '@shared/components/language-switcher/language-switcher.component';
import { SkipAutoTranslateDirective } from '@shared/directives/skip-auto-translate.directive';
import { NavigationService } from '@shared/services/navigation.service';
import { GamificationService } from '@shared/services/gamification.service';
import { StreakEventSource, StreakEventType } from '@shared/enums/gamification.enum';
import { Capacitor, SystemBars } from '@capacitor/core';
@Component({
  selector: 'app-audio-player',
  standalone: true,
  imports: [
    CommonModule,
    VgCoreModule,
    VgControlsModule,
    VgOverlayPlayModule,
    VgBufferingModule,
    MatIconModule,
    MatTooltipModule,
    MatBottomSheetModule,
    MatDialogModule,
    RouterModule,
    ModalSubscriptionComponent,
    LanguageSwitcherComponent,
    SkipAutoTranslateDirective,
  ],
  templateUrl: './audio-player.component.html',
  styleUrls: ['./audio-player.component.scss', './audio-player-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class AudioPlayerComponent implements OnInit, OnDestroy {

  @ViewChild('modalFeel') modalFeel!: TemplateRef<any>;
  @ViewChild('modalInfo') modalInfo!: TemplateRef<any>;
  @ViewChild('modalFeelMeditation') modalFeelMeditation!: TemplateRef<any>;

  private sectionService = inject(SectionService);

  private vgPlayer:VgApiService | undefined;
  public isPlaying = signal(false);
  private dialog = inject(MatDialog);
  private location= inject(Location)
  private router= inject(Router)
  private authService = inject(AuthService);
  private navigationService = inject(NavigationService);
  private readonly onOrientationChange = () => {
    void this.hideSystemBarsOnAndroid();
  };
  @Input() urlPlayer:string = '';
  @Input() url_img:string = '';
  @Input({required: true}) title!:string;
  @Input() category!:string | null;
  @Input() isLock:boolean = false;
  @Input() next:string = '';
  @Input() prev:string = '';
  @Input() set pause(pause:boolean){
    this.feelSelect.set(null)
    if(pause && this.isPlaying()){
      this.vgPlayer?.pause();
      this.isPlaying.update(e=> !e);
    }
  };
  private ctrlModals:MatDialogRef<any> | null = null;

  private engagementSent = false;
  private readonly gamificationService = inject(GamificationService);

  @Input() set setItem(item:Post){
    this.post.set(item);
  };
  @Output() nextMedia = new EventEmitter<boolean>();
  @Output() prevMedia = new EventEmitter<boolean>();
  private  _bottomSheet = inject(MatBottomSheet);
  public post = signal<Post | null>(null);
  private modalFeelCtrl:any;

  public urlMedia = environment.urlMedia;
  public controlVideoPlayer = signal({
    isOver:false,
    hideTop:true,

  });


  private timeOut:any;
  public feelSelect = signal<number | null>(null);
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  public role = signal<string | null>('');

  getMedia(){
    return `${this.urlMedia}${this.urlPlayer}`;
  }
  onChanges(){
  
  }
  ngOnInit() {
    this.email.set(localStorage.getItem('email'));
    this.role.set( localStorage.getItem('role'));
    this.phone.set(localStorage.getItem('phone'));
    void this.hideSystemBarsOnAndroid();
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
      document.body.classList.add('audio-immersive-android');
    }
    window.addEventListener('orientationchange', this.onOrientationChange);
    screen.orientation?.addEventListener?.('change', this.onOrientationChange);
  }
  onPlayerReady(api: VgApiService) {
    this.vgPlayer = api;
    this.vgPlayer.getDefaultMedia().subscriptions.ended.subscribe(
      () => {
          this.vgPlayer!.getDefaultMedia().currentTime = 0;
          this.viewPost()
      })

    this.vgPlayer.getDefaultMedia().subscriptions.timeUpdate.subscribe(() => {
      this.checkEngagement();
    });
  }

  checkEngagement() {
    if (this.engagementSent || !this.vgPlayer || !this.post()) return;

    const currentTime = this.vgPlayer.currentTime;
    const duration = this.vgPlayer.duration;

    if (currentTime >= 60 || (duration > 0 && currentTime >= duration * 0.25)) {
      this.engagementSent = true;
      this.gamificationService.registerEvent({
        type: StreakEventType.ENGAGEMENT_COMPLETE,
        contentType: StreakEventSource.AUDIO,
        contentId: this.post()!.id.toString(),
        metrics: {
          currentTime,
          duration,
        },
      });
    }
  }

  ngOnDestroy() {
    window.removeEventListener('orientationchange', this.onOrientationChange);
    screen.orientation?.removeEventListener?.(
      'change',
      this.onOrientationChange,
    );
    document.body.classList.remove('audio-immersive-android');
    void this.showSystemBarsOnAndroid();
  }

  playPause(){
    this.isPlaying() ?
      this.vgPlayer?.pause() :
      this.vgPlayer?.play();
    this.isPlaying.update(e=> !e);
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

  getImg(url:string){
    return `${this.urlMedia}${url}`;

  }

  titleBold(){
      // Expresión regular para buscar la etiqueta a reemplazar
    const regex = /<b class="text-\[14px\] leading-\[19\.07px\]">/;

    // Reemplazar la etiqueta con la nueva
    const nuevoTexto = this.title.replace(regex, '<b class="text-[20px] leading-[19.07px]">');

    return nuevoTexto;
  }

  openBottomSheet(): void {
    this._bottomSheet.open(this.modalInfo, {
      panelClass: 'audio-player-bottom-sheet'
    });
  }

  openFeelModal(){
    this.modalFeelCtrl = this.dialog.open(this.modalFeel, {
      width: '100%',
      height: '100%',
      maxHeight:'320px',
      maxWidth:'505px',
      panelClass: 'panel-feel'
    })
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }

  close(){
    this.dialog.closeAll()
  }

  viewPost(){
    this.sectionService.setViewPost(this.post()!.id)?.subscribe()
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

  getFeedBack(){
    this.sectionService.getFeedback(this.post()!.id)?.subscribe(
      (data)=>{
        this.feelSelect.set(data.id);
      }
    )
  }

  getContentFromHtmlString(htmlString: string | undefined): string | null {
    if (!htmlString) {
      return null;
    }
    if(htmlString.includes('<b')){

      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlString, 'text/html');
      return doc.querySelector('b')?.textContent || null;
    }else{
      return htmlString;
    }
  }
  goBack() {
    // Usar el NavigationService unificado para la navegación de retorno
    this.navigationService.goBack();
  }
  isLock2(item: Post) {
    return !this.authService.isUnLock(item);
  }

  private async hideSystemBarsOnAndroid(): Promise<void> {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
      return;
    }
    try {
      await SystemBars.hide();
    } catch (error) {
      console.warn('No se pudieron ocultar SystemBars en audio:', error);
    }
  }

  private async showSystemBarsOnAndroid(): Promise<void> {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
      return;
    }
    try {
      await SystemBars.show();
    } catch (error) {
      console.warn('No se pudieron mostrar SystemBars al salir de audio:', error);
    }
  }
 }
