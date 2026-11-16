import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  OnInit,
  signal,
  TemplateRef,
  ViewChild,
  AfterViewInit,
  Input,
  ChangeDetectorRef,
  OnDestroy,
  computed,
} from "@angular/core";
import { MatDividerModule } from "@angular/material/divider";
import { MatIconModule } from "@angular/material/icon";
import { RouterModule, Router } from "@angular/router";
import { AuthService, Roles } from "@services/auth.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";
import { CardArticleComponent } from "@shared/components/card_article/card_article.component";
import { SectionService } from "@services/section.service";
import { ActivatedRoute } from "@angular/router";
import { environment } from "../../../environments/environment";
import { VgApiService, VgCoreModule } from "@videogular/ngx-videogular/core";
import { VgControlsModule } from "@videogular/ngx-videogular/controls";
import { VgOverlayPlayModule } from "@videogular/ngx-videogular/overlay-play";
import { VgBufferingModule } from "@videogular/ngx-videogular/buffering";
import { Post } from "@interfaces/post";
import { DomSanitizer } from "@angular/platform-browser";
import { MatSnackBar } from "@angular/material/snack-bar";
import {
  MatDialogModule,
  MatDialog,
  MatDialogRef,
} from "@angular/material/dialog";
import { ModalSubscriptionComponent } from "@shared/components/modal-subscription/modal-subscription.component";
import { SkipAutoTranslateDirective } from "@shared/directives/skip-auto-translate.directive";
import { NavigationService } from "@shared/services/navigation.service";
import { RoleService } from "../../services/role.service";
import { GamificationService } from "@shared/services/gamification.service";
import { StreakEventSource, StreakEventType } from "@shared/enums/gamification.enum";
import { fromEvent, Subscription, timer } from "rxjs";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import {
  isContentUnavailableInRegion,
  isMediaUnavailableInLanguage,
  showContentUnavailable,
} from "@shared/utils/content-unavailable";
import { PageTitleService } from "@shared/services/page-title.service";

@Component({
  selector: "app-post",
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
    MatDialogModule,
    ModalSubscriptionComponent,
    SkipAutoTranslateDirective,
  ],
  templateUrl: "./post.component.html",
  styleUrls: ["./post.component.scss", "./post-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export default class PostComponent implements OnInit, AfterViewInit, OnDestroy {
  private _snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);
  private authService = inject(AuthService);
  readonly roleService = inject(RoleService);

  deviceInfo: any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  loading: boolean = false;
  loadingRelated: boolean = false;
  @Input() next: string = "";
  @Input() prev: string = "";
  $audio!: HTMLAudioElement;

  @Input() set setItem(item: any) {
    if (!item) return;
    this.post.set(item);
    this.setPostTitle(item);
    this.next = item.nextSlug ?? "";
    this.prev = item.prevSlug ?? "";
    if (item.category?.id) {
      this.loadSection(item.category.id);
    }
    if (!this.checkAccessWithoutModal(item) && !this.modalShown) {
      this.showSubscriptionModal();
    }
  }

  private vgPlayer: VgApiService | undefined;
  public isPlaying = signal(false);

  post = signal<any>(null);
  private readonly weglotLanguageService = inject(WeglotLanguageService);
  private readonly pageTitleService = inject(PageTitleService);
  /** El contenido ya viene traducido por la API: Weglot no debe retraducirlo. */
  readonly isContentInPageLanguage = computed(() =>
    this.weglotLanguageService.isServedInPageLanguage(this.post()?.servedLanguage)
  );
  section: any | undefined;
  idpost: any;
  idsection: any;
  potsitos = signal<any>([]);
  private role = localStorage.getItem("role");
  public subscribe = localStorage.getItem("role") == Roles.SUBSCRIBE;
  private urlMedia = environment.urlMedia;

  private router = inject(Router);
  private readonly subscriptionNavigationService = inject(SubscriptionNavigationService);
  private sectionService = inject(SectionService);
  private activatedRoute = inject(ActivatedRoute);
  public email = signal<string | null>("");
  public phone = signal<string | null>("");
  // public role = signal<string | null>('');
  @ViewChild("modalEvent") modalEvent!: TemplateRef<any>;
  private dialog = inject(MatDialog);
  private dialogRef: MatDialogRef<any> | null = null;
  public hasAccess = true;
  // Variable para controlar si ya se mostró la modal
  private modalShown = false;
  private navigationService = inject(NavigationService);

  private engagementSent = false;
  private timeActive = 0;
  private maxScrollReached = 0;
  private readonly gamificationService = inject(GamificationService);
  private scrollSubscription?: Subscription;
  private timerSubscription?: Subscription;

  constructor(private sanitizer: DomSanitizer) {
    this.email.set(localStorage.getItem("email"));
    // this.role.set( localStorage.getItem('role'));
    this.phone.set(localStorage.getItem("phone"));

    // Limpiar flags que puedan haber quedado
    localStorage.removeItem("showModalAfterNavigation");
  }

  detectDevice() {
    const userAgent = navigator.userAgent;

    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }

  extractAndRoundTime(input: string) {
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
    this.detectDevice();
    this.modalShown = false;

    this.activatedRoute.params.subscribe((param) => {
      this.idpost = param["idPost"];
      this.idsection = param["idSection"];

      if (this.idpost) {
        this.loadPostAndCheckAccess(this.idpost);
      }
    });

    const showModal = localStorage.getItem("showModalAfterNavigation");
    if (showModal === "true") {
      setTimeout(() => {
        this.showSubscriptionModal();
        localStorage.removeItem("showModalAfterNavigation");
      }, 500);
    } else {
      localStorage.removeItem("showModalAfterNavigation");
    }

    this.startEngagementTracking();
  }

  startEngagementTracking() {
    this.engagementSent = false;
    this.timeActive = 0;
    this.maxScrollReached = 0;

    // Track Scroll
    this.scrollSubscription = fromEvent(window, "scroll").subscribe(() => {
      this.updateScrollDepth();
    });

    // Track Time (seconds)
    this.timerSubscription = timer(1000, 1000).subscribe(() => {
      if (!document.hidden) {
        this.timeActive++;
        this.checkEngagement();
      }
    });
  }

  updateScrollDepth() {
    const scrollDepth = window.scrollY + window.innerHeight;
    const totalHeight = document.documentElement.scrollHeight;
    const currentDepth = scrollDepth / totalHeight;

    if (currentDepth > this.maxScrollReached) {
      this.maxScrollReached = currentDepth;
      this.checkEngagement();
    }
  }

  checkEngagement() {
    if (this.engagementSent || !this.post()) return;

    // Validar si es un artículo (usualmente postType.name === 'blog' o similar, 
    // pero según api_guide usamos StreakEventSource.ARTICLE)
    // Asumimos que PostComponent se usa para artículos si no tiene video/audio principal
    // o si el contentType es article.
    
    if (this.maxScrollReached >= 0.75 && this.timeActive >= 30) {
      this.engagementSent = true;
      this.gamificationService.registerEvent({
        type: StreakEventType.ARTICLE_ENGAGEMENT_COMPLETE,
        contentType: StreakEventSource.ARTICLE,
        contentId: this.post()!.id.toString(),
        metrics: {
          scrollDepth: Number(this.maxScrollReached.toFixed(2)),
          timeOnPage: this.timeActive,
        },
      });
    }
  }

  ngOnDestroy() {
    this.scrollSubscription?.unsubscribe();
    this.timerSubscription?.unsubscribe();
  }

  ngAfterViewInit(): void { }

  onPlayerReady(api: VgApiService) {
    this.vgPlayer = api;
  }
  sanitizeContent(content: string | null | undefined) {
    return this.sanitizer.bypassSecurityTrustHtml(content ?? "");
  }
  // Método para verificar si el usuario tiene permiso para ver el post
  checkIfUserHasAccess(data: any): boolean {
    // Actualizar el rol actual del usuario (por si cambió desde otra pestaña)
    this.role = localStorage.getItem("role");
    this.subscribe = this.role == Roles.SUBSCRIBE;

    // Verificar acceso PERO sin mostrar modal aquí
    const hasAccess = this.checkAccessWithoutModal(data);

    // SOLO mostrar modal si NO tiene acceso
    if (!hasAccess && !this.modalShown) {
      // Asegurarse de que el modal se muestre (pequeño retraso para asegurar que el DOM esté listo)
      setTimeout(() => this.showSubscriptionModal(), 100);
    }

    return hasAccess;
  }

  /** Título servido por la API: ya viene en el idioma del contenido. */
  private setPostTitle(post: { title?: string } | null): void {
    const title = post?.title?.trim();
    if (title) {
      this.pageTitleService.setTitle(`${title} | SoyZen`);
    }
  }

  loadPostAndCheckAccess(id: any) {
    this.loading = true;
    this.modalShown = false;
    this.section = null;

    this.sectionService.getPost(id).subscribe(
      (data) => {
        if (
          isMediaUnavailableInLanguage(
            data,
            this.weglotLanguageService.contentLanguage(),
            this.weglotLanguageService.isEnabled() || this.weglotLanguageService.getExplicitLanguage() !== null,
          )
        ) {
          this.loading = false;
          void showContentUnavailable(this.router, "language");
          return;
        }
        this.post.set(data);
        this.setPostTitle(data);
        this.next = data.nextSlug ?? "";
        this.prev = data.prevSlug ?? "";
        this.loading = false;

        this.viewPost();

        if (data.category?.id) {
          this.loadSection(data.category.id);
        }

        if (!this.checkAccessWithoutModal(data) && !this.modalShown) {
          this.showSubscriptionModal();
        }

        if (data?.postType.name !== "blog") {
          this._snackBar.open(
            "Este post ha cambiado de tipo. Por favor, regrese al inicio e intente nuevamente.",
            "",
            { duration: 10000, horizontalPosition: "left", verticalPosition: "bottom", panelClass: "snack-red" }
          );
        }
      },
      (error: any) => {
        this.loading = false;
        if (isContentUnavailableInRegion(error)) {
          void showContentUnavailable(this.router);
          return;
        }
        console.error("Error al cargar el post:", error);
        this.goBack();
      }
    );
  }
  loadSection(id: any) {
    this.loadingRelated = true;
    this.sectionService.getCategory(id).subscribe({
      next: (data: any) => {
        this.loadingRelated = false;
        this.section = data?.content?.length > 0 ? data.content : null;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loadingRelated = false;
        this.section = null;
        this.cdr.detectChanges();
      },
    });
  }
  goToPreviousPost() {
    if (!this.prev) {
      return;
    }

    // Resetear el estado de la modal
    this.modalShown = false;

    // Obtener información sobre el post anterior (si está disponible)
    let prevPost;
    let hasAccess = true; // Por defecto, asumir que tiene acceso

    if (this.section) {
      // Buscar el post actual en la sección
      const currentIndex = this.section.findIndex(
        (item: any) => item.id === this.post()?.id
      );
      if (currentIndex > 0) {
        prevPost = this.section[currentIndex - 1];

        // Si tenemos el post anterior, verificar acceso sin mostrar modal
        if (prevPost) {
          hasAccess = this.checkAccessWithoutModal(prevPost);
        }
      }
    }

    // IMPORTANTE: Solo establecer flag de navegación a post restringido si realmente NO tiene acceso
    if (hasAccess) {
      localStorage.removeItem("showModalAfterNavigation");
    } else {
      localStorage.setItem("showModalAfterNavigation", "true");
    }

    // Navegar al post anterior
    const slug = this.prev;
    const slugParts = slug.split("/");
    this.router.navigate(["/home", slugParts[0], slugParts[1], slugParts[2]]);
  }

  goToNextPost() {
    if (!this.next) {
      return;
    }

    // Resetear el estado de la modal
    this.modalShown = false;

    // Obtener información sobre el post siguiente (si está disponible)
    let nextPost;
    let hasAccess = true; // Por defecto, asumir que tiene acceso

    if (this.section) {
      // Buscar el post actual en la sección
      const currentIndex = this.section.findIndex(
        (item: any) => item.id === this.post()?.id
      );
      if (currentIndex !== -1 && currentIndex < this.section.length - 1) {
        nextPost = this.section[currentIndex + 1];

        // Si tenemos el post siguiente, verificar acceso sin mostrar modal
        if (nextPost) {
          hasAccess = this.checkAccessWithoutModal(nextPost);
        }
      }
    }

    // IMPORTANTE: Solo establecer flag de navegación a post restringido si realmente NO tiene acceso
    if (hasAccess) {
      localStorage.removeItem("showModalAfterNavigation");
    } else {
      localStorage.setItem("showModalAfterNavigation", "true");
    }

    // Navegar al post siguiente
    const slug = this.next;
    const slugParts = slug.split("/");
    this.router.navigate(["/home", slugParts[0], slugParts[1], slugParts[2]]);
  }

  playPause() {
    this.isPlaying() ? this.vgPlayer?.pause() : this.vgPlayer?.play();
    this.isPlaying.update((e) => !e);
  }

  getImg2(url: string) {
    return `${this.urlMedia}${url}`;
  }

  getImgDesktop(post: any) {
    if (post) {
      if (post?.coverWeb) {
        return this.getImg2(post.coverWeb);
      } else {
        return this.getImg2(post.thumbnail);
      }
    } else {
      return null;
    }
  }

  getImgMobile(post: any) {
    if (post) {
      if (post?.coverMobile) {
        return this.getImg2(post?.coverMobile);
      } else {
        return this.getImg2(post.thumbnail);
      }
    } else {
      return null;
    }
  }

  isUnLock(item: Post | null): boolean {
    // Obtener el resultado sin mostrar modal
    const hasAccess = this.checkAccessWithoutModal(item);

    if (!item || !item.tier) {
      return false;
    }

    // IMPORTANTE: Solo mostrar modal si NO tiene acceso
    if (!hasAccess && !this.modalShown) {
      this.showSubscriptionModal();
    }

    return hasAccess;
  }

  viewPost() {
    this.sectionService.setViewPost(this.post()!.id)?.subscribe();
  }

  transform(html: string): any {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  goBack() {
    // Usar el NavigationService unificado para la navegación de retorno
    this.navigationService.goBack();
  }

  // Método unificado para mostrar el modal
  showSubscriptionModal() {
    // PROTECCIÓN ADICIONAL - No mostrar si el post actual tiene acceso
    if (this.post() && this.checkAccessWithoutModal(this.post())) {
      return;
    }

    // Si ya se mostró la modal, no mostrarla de nuevo
    if (this.modalShown) {
      return;
    }

    // Marcar como mostrada
    this.modalShown = true;

    // Cerrar diálogos anteriores
    if (this.dialog.openDialogs.length > 0) {
      this.dialog.closeAll();
    }

    // Pequeño retraso para asegurar que los diálogos anteriores estén cerrados
    setTimeout(() => {
      // Abrir usando el template modalEvent
      if (this.modalEvent) {
        this.dialogRef = this.dialog.open(this.modalEvent, {
          width: this.isMobile ? "343px" : "505px",
          height: this.isMobile ? "251px" : "320px",
          panelClass: "full-screen-modal",
          disableClose: false,
        });

        // Guardar referencia y manejar cierre
        this.dialogRef.afterClosed().subscribe(() => {
          this.dialogRef = null;
        });
      } else {
        console.error("Template del modal no encontrado");
      }
    }, 50);
  }

  // Métodos para interactuar con el modal
  cerrarModal() {
    if (this.dialogRef) {
      this.dialogRef.close();
      this.dialogRef = null;
    }
    this.dialog.closeAll();
  }

  irASuscripcion() {
    this.dialog.closeAll();
    this.subscriptionNavigationService.navigateToSubscription();
  }

  // Método sencillo para verificar acceso sin mostrar modal
  checkAccessWithoutModal(item: Post | null): boolean {
    if (!item || !item.tier) {
      return false;
    }

    return this.authService.isUnLock(item);
  }

}
