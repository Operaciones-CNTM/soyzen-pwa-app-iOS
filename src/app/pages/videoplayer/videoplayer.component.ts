import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  Input,
  OnDestroy,
  OnInit,
  Output,
  signal,
  OnChanges,
  SimpleChanges,
  ChangeDetectorRef,
} from "@angular/core";
import { VgApiService, VgCoreModule } from "@videogular/ngx-videogular/core";
import { VgControlsModule } from "@videogular/ngx-videogular/controls";
import { VgOverlayPlayModule } from "@videogular/ngx-videogular/overlay-play";
import { VgBufferingModule } from "@videogular/ngx-videogular/buffering";
import { MatIconModule } from "@angular/material/icon";
import { MatTooltipModule } from "@angular/material/tooltip";
import {
  MatDialogModule,
} from "@angular/material/dialog";
import { environment } from "../../../environments/environment";
import {
  MatBottomSheetModule,
} from "@angular/material/bottom-sheet";
import { Post } from "@interfaces/post";
import { SectionService } from "@services/section.service";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { AuthService } from "@services/auth.service";
import { ModalSubscriptionComponent } from "@shared/components/modal-subscription/modal-subscription.component";
import { LanguageSwitcherComponent } from "@shared/components/language-switcher/language-switcher.component";
import { SkipAutoTranslateDirective } from "@shared/directives/skip-auto-translate.directive";
import { NavigationService } from "@shared/services/navigation.service";
import { GamificationService } from "@shared/services/gamification.service";
import { StreakEventSource, StreakEventType } from "@shared/enums/gamification.enum";
import { Capacitor, SystemBars } from "@capacitor/core";

@Component({
  selector: "app-videoplayer",
  standalone: true,
  imports: [
    CommonModule,
    VgCoreModule,
    VgControlsModule,
    VgOverlayPlayModule,
    VgBufferingModule,
    MatDialogModule,
    MatIconModule,
    MatTooltipModule,
    MatBottomSheetModule,
    RouterModule,
    ModalSubscriptionComponent,
    LanguageSwitcherComponent,
    SkipAutoTranslateDirective,
  ],
  templateUrl: "./videoplayer.component.html",
  styleUrls: [
    "./videoplayer.component.scss",
    "./videoplayer-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class VideoplayerComponent
  implements OnChanges, OnInit, OnDestroy
{
  private activatedRoute = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  @Input() urlPlayer = "";
  @Input() next = "";
  @Input() prev = "";
  @Input() isLock = false;

  private engagementSent = false;
  private readonly gamificationService = inject(GamificationService);
  private readonly onOrientationChange = () => {
    void this.hideSystemBarsOnAndroid();
  };

  @Input() set pause(pause: boolean) {
    this.feelSelect.set(null);
    if (pause && this.isPlaying()) {
      this.vgPlayer?.pause();
      this.isPlaying.update((e) => !e);
    }
  }

  @Input() set setItem(item: Post) {
    this.post.set(item);
  }
  @Output() nextMedia = new EventEmitter<boolean>();
  @Output() prevMedia = new EventEmitter<boolean>();
  public email = signal<string | null>("");
  public phone = signal<string | null>("");
  public role = signal<string | null>("");
  private navigationService = inject(NavigationService);

  constructor(
    private router: Router,
  ) {
    this.email.set(localStorage.getItem("email"));
    this.role.set(localStorage.getItem("role"));
    this.phone.set(localStorage.getItem("phone"));
  }

  private vgPlayer: VgApiService | undefined;
  private currentVideoUrl: string = "";

  public urlMedia = environment.urlMedia;
  public isPlaying = signal(false);
  public feelSelect = signal<number | null>(null);
  public post = signal<Post | null>(null);
  private sectionService = inject(SectionService);
  private authService = inject(AuthService);

  public controlVideoPlayer = signal({
    isOver: false,
    hideTop: true,
  });

  private timeOut: any;

  async ngOnInit(): Promise<void> {
    await this.hideSystemBarsOnAndroid();
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android") {
      document.body.classList.add("video-immersive-android");
    }
    window.addEventListener("orientationchange", this.onOrientationChange);
    screen.orientation?.addEventListener?.("change", this.onOrientationChange);
  }

  async ngOnDestroy(): Promise<void> {
    window.removeEventListener("orientationchange", this.onOrientationChange);
    screen.orientation?.removeEventListener?.(
      "change",
      this.onOrientationChange,
    );
    document.body.classList.remove("video-immersive-android");
    await this.showSystemBarsOnAndroid();
  }

  ngOnChanges(changes: SimpleChanges) {
    // Detectar cambios en urlPlayer
    if (
      changes["urlPlayer"] &&
      changes["urlPlayer"].currentValue !== changes["urlPlayer"].previousValue
    ) {
      const newUrl = this.getMedia();
      this.engagementSent = false;

      // Solo actualizar si la URL realmente cambió
      if (newUrl !== this.currentVideoUrl) {
        this.currentVideoUrl = newUrl;
        this.reloadVideo();
      }
    }
  }

  getMedia() {
    return `${this.urlMedia}${this.urlPlayer}`;
  }

  /**
   * Poster/thumbnail antes de play.
   * En Android WebView sin poster el video se ve gris hasta reproducir.
   */
  getPoster(): string {
    const detail = this.post()?.postDetail;
    if (!detail) {
      return "";
    }
    const path =
      detail.coverMobile || detail.thumbnail || detail.coverWeb || detail.imageUrl;
    if (!path) {
      return "";
    }
    if (/^https?:\/\//i.test(path)) {
      return path;
    }
    return `${this.urlMedia}${path}`;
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
          const videoElement = this.vgPlayer.getDefaultMedia()
            .elem as HTMLVideoElement;
          if (videoElement) {
            // Cambiar la src del source para forzar recarga
            const sourceElement = videoElement.querySelector("source");
            if (sourceElement) {
              const newSrc = this.getMedia();
              sourceElement.src = newSrc;
            }

            const poster = this.getPoster();
            if (poster) {
              videoElement.setAttribute("poster", poster);
            } else {
              videoElement.removeAttribute("poster");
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

    this.vgPlayer.getDefaultMedia().subscriptions.ended.subscribe(() => {
      this.vgPlayer!.getDefaultMedia().currentTime = 0;
      this.viewPost();
    });

    this.vgPlayer.getDefaultMedia().subscriptions.error.subscribe((error) => {
      console.error("Video error:", error);
    });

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
        contentType: StreakEventSource.VIDEO,
        contentId: this.post()!.id.toString(),
        metrics: {
          currentTime,
          duration,
        },
      });
    }
  }

  playPause() {
    this.isPlaying() ? this.vgPlayer?.pause() : this.vgPlayer?.play();
    this.isPlaying.update((e) => !e);
  }

  stop() {
    this.vgPlayer?.pause();
    this.vgPlayer!.currentTime = 0;
    this.isPlaying() && this.isPlaying.update((e) => !e);
  }

  Replay() {
    let time = this.vgPlayer?.currentTime;
    this.vgPlayer!.currentTime = time - 10 < 0 ? 0 : time - 10;
  }

  Forward() {
    let time = this.vgPlayer?.currentTime;
    this.vgPlayer!.currentTime =
      time + 10 > this.vgPlayer?.duration
        ? this.vgPlayer?.duration - 1
        : time + 10;
  }

  ReplayMore() {
    // this.prevMedia.emit(true);
    const slug = this.prev; // Obtén el slug completo
    const slugParts = slug.split("/"); // Divide el slug en partes
    const category = slugParts[0]; // 'yoga'
    const subCategory = slugParts[1]; // 'vinyasa'
    const itemSlug = slugParts[2];
    this.router.navigate(["/home", slugParts[0], slugParts[1], slugParts[2]]);
  }

  ForwardMore(isModal: boolean = false) {
    // this.nextMedia.emit(!isModal);
    const slug = this.next; // Obtén el slug completo
    const slugParts = slug.split("/"); // Divide el slug en partes
    const category = slugParts[0]; // 'yoga'
    const subCategory = slugParts[1]; // 'vinyasa'
    const itemSlug = slugParts[2];
    this.router.navigate(["/home", slugParts[0], slugParts[1], slugParts[2]]);
  }
  showTopControl() {
    if (!this.controlVideoPlayer().isOver) {
      this.controlVideoPlayer.update((value) => ({
        ...value,
        isOver: true,
        hideTop: false,
      }));
    }
    clearTimeout(this.timeOut);

    this.timeOut = setTimeout(() => {
      this.controlVideoPlayer.update((value) => ({ ...value, hideTop: true }));
      setTimeout(() => {
        this.controlVideoPlayer.update((value) => ({
          ...value,
          isOver: false,
        }));
      }, 500);
    }, 1000);
  }

  viewPost() {
    this.sectionService.setViewPost(this.post()!.id)?.subscribe();
  }

  getImg(url: string) {
    return `${this.urlMedia}${url}`;
  }

  isLock2(item: Post) {
    return !this.authService.isUnLock(item);
  }

  /**
   * Oculta status bar + barra de navegación Android (portrait y landscape).
   * SystemBars.hide() sin `bar` oculta ambas.
   */
  private async hideSystemBarsOnAndroid(): Promise<void> {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
      return;
    }
    try {
      await SystemBars.hide();
    } catch (error) {
      console.warn("No se pudieron ocultar SystemBars en video:", error);
    }
  }

  private async showSystemBarsOnAndroid(): Promise<void> {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
      return;
    }
    try {
      await SystemBars.show();
    } catch (error) {
      console.warn("No se pudieron mostrar SystemBars al salir de video:", error);
    }
  }
}
