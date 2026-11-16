import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  NO_ERRORS_SCHEMA,
  OnInit,
  inject,
} from "@angular/core";
import { MatDialogModule } from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import VideoplayerComponent from "../videoplayer/videoplayer.component";
import AudioPlayerComponent from "../audio-player/audio-player.component";
import { SectionService } from "@services/section.service";
import { Post } from "@interfaces/post";
import { AuthService } from "@services/auth.service";
import PostComponent from "../post/post.component";
import HeaderComponent from "../home/header/header.component";
import { FooterComponent } from "@shared/components/layout/footer/footer.component";
import { RoleService } from "../../services/role.service";
import { EventCatcherService } from "@shared/services/event-catcher.service";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import {
  isContentUnavailableInRegion,
  isMediaUnavailableInLanguage,
  showContentUnavailable,
} from "@shared/utils/content-unavailable";
@Component({
  selector: "app-player",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
    VideoplayerComponent,
    AudioPlayerComponent,
    PostComponent,
    HeaderComponent,
    FooterComponent,
  ],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: "./player.component.html",
  styleUrl: "./player.component.scss",
})
export class PlayerComponent implements OnInit {
  private sectionService = inject(SectionService);
  private authservice = inject(AuthService);
  readonly roleService = inject(RoleService);
  private eventCatcherService = inject(EventCatcherService);
  private languageService = inject(WeglotLanguageService);

  isVideo: boolean = false;
  isAudio: boolean = false;
  slug: string = "";
  urlPlayer: string = "";
  urlImg: string = "";
  setItem: any;
  slugcomplete: any;
  type: any;
  category: any;
  next: any;
  prev: any;
  private router = inject(Router);
  deviceInfo: any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;

  constructor(private route: ActivatedRoute, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.route.params.subscribe((params) => {
      this.detectDevice();
      this.slug = params["slug"]; // Aquí capturamos el slug de la URL
      const category = params["category"];
      const subCategory = params["subCategory"];
      const slug = params["slug"];

      this.slugcomplete = category + "/" + subCategory + "/" + slug;
      this.dataInitial();
      this.router.events.subscribe();
    });
  }

  detectDevice() {
    const userAgent = navigator.userAgent;

    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }

  onChanges() {
    this.detectDevice();
  }

  dataInitial() {
    this.sectionService
      .getPost2(this.slugcomplete)
      .subscribe({
        next: (response: Post) => {
          if (
            isMediaUnavailableInLanguage(
              response,
              this.languageService.contentLanguage(),
              this.languageService.isEnabled() || this.languageService.getExplicitLanguage() !== null,
            )
          ) {
            void showContentUnavailable(this.router, "language");
            return;
          }
          this.type = response.postType.name;

          this.urlImg = this.isMobile
            ? response.postDetail.coverMobile
            : response.postDetail.coverWeb;
          this.category = response.category.name;

          // Asegurar que se actualice la URL del player
          const newUrlPlayer = response.postDetail.videoUrl
            ? response.postDetail.videoUrl
            : response.postDetail.audioUrl;

          // Solo actualizar si la URL cambió
          if (this.urlPlayer !== newUrlPlayer) {
            this.urlPlayer = newUrlPlayer;
          }

          this.setItem = response;
          this.next = response.nextSlug;
          this.prev = response.prevSlug;

          this.eventCatcherService.trackContentView({
            content_id: response.id?.toString() ?? "",
            content_type: response.postType?.name ?? "",
            content_category: response.category?.name ?? "",
            content_subcategory: response.subcategory?.name ?? "",
            content_title: response.title ?? "",
          });

          // Forzar detección de cambios
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error("Error al cargar post por slug:", this.slugcomplete, err);
          if (isContentUnavailableInRegion(err)) {
            void showContentUnavailable(this.router);
          } else if (err?.status === 404) {
            this.router.navigate(["/404"]);
          }
        },
      });
  }

  isUnLock(item: any) {
    return this.authservice.isUnLock(item);
  }
}
