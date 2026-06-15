import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  Input,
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
import { ClevertapService } from "@shared/services/clevertap.service";
import { NavigationService } from "@shared/services/navigation.service";
import { GamificationService } from "@shared/services/gamification.service";
import { StreakEventSource, StreakEventType } from "@shared/enums/gamification.enum";
import { EventCatcherService } from "@shared/services/event-catcher.service";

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
  ],
  templateUrl: "./videoplayer.component.html",
  styleUrls: [
    "./videoplayer.component.scss",
    "./videoplayer-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class VideoplayerComponent implements OnChanges {
  private activatedRoute = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  @Input() urlPlayer = "";
  @Input() next = "";
  @Input() prev = "";
  @Input() isLock = false;

  private engagementSent = false;
  private contentViewTracked = false;
  private readonly gamificationService = inject(GamificationService);
  private readonly eventCatcherService = inject(EventCatcherService);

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
  clevertapService = inject(ClevertapService);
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

    this.vgPlayer.getDefaultMedia().subscriptions.play.subscribe(() => {
      this.trackContentViewOnce();
    });
  }

  private trackContentViewOnce(): void {
    if (this.contentViewTracked) return;
    const item = this.post();
    if (!item) return;
    this.contentViewTracked = true;
    this.eventCatcherService.trackContentView({
      content_id: item.id?.toString() ?? "",
      content_type: item.postType?.name ?? "video",
      content_category: item.category?.name ?? "",
      content_subcategory: item.subcategory?.name ?? "",
      content_title: item.title ?? "",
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
    this.sendEventClevertap();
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

  sendEventClevertap() {
    if (this.isPlaying()) {
      const userId = this.phone() ?? this.email();
      const dataClevertap = {
        timestamp: new Date(),
        user_id: userId ?? "",
        device_type: this.clevertapService.detectDevice(),
        user_subscription: this.role() ?? "guest",
        category: this.post()?.category.name,
        title: this.post()?.title,
      };
      const category = this.post()?.category.name + " Iniciada";
      this.clevertapService.sendEvent(category, dataClevertap);
    }
  }
}
