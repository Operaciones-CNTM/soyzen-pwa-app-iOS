import { ModalService } from "@shared/services/modal.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { UtilsService } from "./../../../shared/utils/utils.service";

import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  AfterViewInit,
  computed,
  ChangeDetectorRef,
  OnInit,
  HostListener,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { MatDividerModule } from "@angular/material/divider";
import {
  AuthService,
  AuthServiceData,
  LinkServiceData,
  Roles,
} from "@services/auth.service";
import { MatMenuModule } from "@angular/material/menu";
import { NavigationEnd, Router, RouterModule } from "@angular/router";
import { NofityItemComponent } from "@shared/components/nofity-item/nofity-item.component";
import { notifyItem, typeNotify } from "@interfaces/notify-item";
import { Subject, debounceTime, filter, tap } from "rxjs";
import { SectionService, SectionServiceData } from "@services/section.service";
import { environment } from "../../../../environments/environment";
import { FormsModule } from "@angular/forms";
import { MatDialogModule } from "@angular/material/dialog";
import {
  MatBottomSheetModule,
} from "@angular/material/bottom-sheet";import { toSignal } from "@angular/core/rxjs-interop";
import { ClevertapService } from "@shared/services/clevertap.service";
import {
  SearchComponent,
  SearchConfig,
} from "@shared/components/search/search.component";
import { HeadbandComponent } from "./components/headband/headband.component";
import { MenuComponent } from "./components/menu/menu.component";
@Component({
  selector: "app-header",
  standalone: true,
  imports: [
    MatIconModule,
    MatDividerModule,
    MatMenuModule,
    FormsModule,
    RouterModule,
    NofityItemComponent,
    MatDialogModule,
    MatBottomSheetModule,
    SearchComponent,
    HeadbandComponent,
    MenuComponent
],
  templateUrl: "./header.component.html",
  styleUrls: ["./header.component.scss", "./header-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class HeaderComponent implements OnInit, AfterViewInit {
  tryandbuy: boolean = false;
  deviceInfo: any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  loading: boolean = false;

  private urlMedia = environment.urlMedia;
  public readonly router = inject(Router);
  private readonly sectionService = inject(SectionService);
  private readonly authService = inject(AuthService);
  readonly clevertapService = inject(ClevertapService);

  public roles = Roles;
  public role = signal<string | null>("");
  public listNotify: notifyItem[] = [
    {
      type: typeNotify.zen,
      title: "Te quedan 8 días de Programa Gratis",
      time: "1 hr",
    },
    {
      type: typeNotify.yoga,
      title: "¡Es hora de tu clase de Yoga!",
      time: "1 min",
    },
    {
      type: typeNotify.meditation,
      title: "Meditación para dormir",
      time: "3 hrs",
    },
    {
      type: typeNotify.taroscope,
      title: "Taróscopo por Fabiola Bejarano - 26 Oct.",
      time: "2 días",
    },
    {
      type: typeNotify.peace_mind,
      title: "Sin salud mental no hay nada",
      time: "1 sem",
    },
  ];

  private readonly routeActive = inject(Router);
  public notifications = signal<notifyItem[]>([]);
  private inputSubject = new Subject<string>();
  public sectionData = computed<SectionServiceData>(() =>
    this.sectionService.sectionData()
  );
  public authData = computed<AuthServiceData>(() =>
    this.authService.authData()
  );
  public linkData = computed<LinkServiceData>(() =>
    this.authService.linkData()
  );
  public route = toSignal(
    this.routeActive.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      tap(() => this.routeActual.set(this.router.url))
    )
  );

  public searchText: string = "";
  public listSearch = signal<null | [] | any>(null);
  public showSearch = signal<boolean>(false);
  public showNotify = signal<boolean>(false);

  // Configuración del nuevo componente de búsqueda
  public searchConfig: SearchConfig = {
    placeholder: "¿En qué te enfocarás hoy?",
    debounceTime: 500,
    minCharacters: 1,
    hideOnRoutes: ["section", "programa", "profile"],
    maxWidth: "350px",
    showOnMobile: false, // Mantener comportamiento actual del header
  };

  public routeActual = signal<string>("");
  public nombre = signal<string | null>("");
  public email = signal<string | null>("");
  public phone = signal<string | null>("");
  urlPlayer: string = "";
  url_img: string = "";
  title: string = "";
  category: string = "";
  test: any;
  responseTry: any;

  constructor(
    private readonly tryAndBuyService: TryAndBuyService,
    private readonly cdr: ChangeDetectorRef,
    private readonly utilsService: UtilsService,
    private readonly modalService: ModalService
  ) {
    this.notifications.set(this.listNotify);
    this.routeActual.set(this.router.url);
    this.nombre.set(localStorage.getItem("name"));
    this.email.set(localStorage.getItem("email"));
    this.role.set(localStorage.getItem("role"));
    this.phone.set(localStorage.getItem("phone"));
    this.tryAndBuyService.tryAndBuy$.subscribe((tryAndBuy) => {
      this.responseTry = tryAndBuy;
      this.tryandbuy = tryAndBuy ? tryAndBuy.active : false;
      this.cdr.markForCheck();
    });
  }

  @HostListener("window:resize", ["$event"])
  onResize(): void {
    this.detectDevice();
  }

  ngOnInit() {
    this.detectDevice();
  }

  ngAfterViewInit(): void {
    this.inputSubject.pipe(debounceTime(500)).subscribe((e: any) => {
      this.searchInvestigator(e);
    });
    this.authService.getNotification();
  }

  detectDevice() {
    const [isMobile, isTablet, isDesktop] = this.utilsService.detectDevice();
    this.isMobile = isMobile;
    this.isTablet = isTablet;
    this.isDesktop = isDesktop;
  }

  searchInvestigator(data: any) {
    if (data == "") {
      this.listSearch.set(null);
      this.showSearch.set(false);
      return;
    }

    this.sectionService.searchPosts(data).subscribe((res) => {
      const formattedData = res.map((item: any) => {
        const searchTerms = [data]; // Replace with actual search terms
        item.title = item.title.replace(
          new RegExp(searchTerms.join("|"), "gi"),
          (match: any) =>
            `<b class="text-[14px] leading-[19.07px]">${match}</b>`
        );
        return item;
      });

      this.listSearch.set(formattedData);
      this.showSearch.set(true);
    });
  }

  onInputChange(value: any) {
    this.inputSubject.next(value.target.value);
  }

  getImage(img: string) {
    return `${this.urlMedia}${img}`;
  }

  logout() {
    const dataClevertap = {
      timestamp: new Date(),
      user_id: this.phone() ?? this.email(),
      device_type: this.clevertapService.detectDevice(),
      user_subscription: this.role() ?? "",
    };

    // Enviar evento de logout a Clevertap
    this.clevertapService.sendEvent("Logout", dataClevertap);

    // Restablecer signals locales
    this.nombre.set(null);
    this.email.set(null);
    this.role.set("guest");
    this.phone.set(null);

    // Forzar la detección de cambios
    this.cdr.markForCheck();

    // Limpiar la sesión y redirigir al home (el AuthService ya maneja la navegación)
    this.authService.logout();
  }

  clearNotify(event: any) {
    event.stopPropagation();
    this.authService.clearNotification();
  }

  openAlertSubscribe() {
    this.modalService.openManageSubscriptionModal();
  }

  showInput() {
    return (
      !this.routeActual().includes("section") &&
      !this.routeActual().includes("programa") &&
      !this.routeActual().includes("profile")
    );
  }

  openNotify() {
    this.showNotify.set(true);
  }

  closeNotify() {
    this.showNotify.set(false);
  }

  sendEventClevertapTryAndBuy() {
    if (this.tryandbuy) {
      const userId = this.phone() ?? this.email();
      const dataClevertap = {
        timestamp: new Date(),
        user_id: userId ?? "",
        device_type: this.clevertapService.detectDevice(),
        user_subscription: this.role() ?? "guest",
      };
      this.clevertapService.sendEvent("Try And Buy", dataClevertap);
    }
  }
}
