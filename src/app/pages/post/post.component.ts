import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject, OnInit, signal, TemplateRef, ViewChild, AfterViewInit, ElementRef, Input, Injector, createComponent, ApplicationRef, ChangeDetectorRef } from '@angular/core';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { Roles } from '@services/auth.service';
import { CardArticleComponent } from '@shared/components/card_article/card_article.component';
import { SectionService, SectionServiceData } from '@services/section.service';
import { ActivatedRoute } from '@angular/router';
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
import { MatDialogModule, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ModalSubscriptionComponent } from '@shared/components/modal-subscription/modal-subscription.component';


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
    StripHtmlPipe,
    MatDialogModule,
    ModalSubscriptionComponent
  ],
  templateUrl: './post.component.html',
  styleUrls: ['./post.component.scss','./post-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas:[CUSTOM_ELEMENTS_SCHEMA]

})
export default class PostComponent  implements OnInit, AfterViewInit{

  private _snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  deviceInfo:any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  loading: boolean = false;
  loadingRelated: boolean = false;
  @Input() next:string = '';
  @Input() prev:string = '';
  $audio!: HTMLAudioElement;
  @Input() set setItem(item:any){
    this.post.set(item);
    if (item) {
      this.loadSection(item.category.id);
      // Actualizar next y prev si vienen del elemento
      if (item.nextSlug) {
        this.next = item.nextSlug;
      }
      if (item.prevSlug) {
        this.prev = item.prevSlug;
      }
    }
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
  @ViewChild('modalEvent') modalEvent!: TemplateRef<any>;
  private dialog = inject(MatDialog);
  private dialogRef: MatDialogRef<any> | null = null;
  public hasAccess = true;
  // Variable para controlar si ya se mostró la modal
  private modalShown = false;

  constructor(
    private sanitizer: DomSanitizer,
  ) {
    this.email.set(localStorage.getItem('email'));
    // this.role.set( localStorage.getItem('role'));
    this.phone.set(localStorage.getItem('phone'));
    
    // Limpiar flags que puedan haber quedado
    localStorage.removeItem('showModalAfterNavigation');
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
  // Resetear el estado de la modal al cargar un nuevo post
  this.modalShown = false;

  this.activatedRoute.params.subscribe(param => {
    this.idpost = param['idPost']
    this.idsection = param['idSection']
    
    // Si hay un idPost, cargar el post y verificar acceso
    if (this.idpost) {
      console.log('🔍 CARGANDO POST:', this.idpost);
      this.loadPostAndCheckAccess(this.idpost);
      
      // Cargar relacionados después de un tiempo si no se han cargado
      setTimeout(() => {
        if (!this.section || (Array.isArray(this.section) && this.section.length === 0)) {
          console.log('⏱️ Intentando cargar relacionados nuevamente...');
          if (this.post() && this.post().category && this.post().category.id) {
            this.loadSection(this.post().category.id);
            
            // Último intento - Cargar posts recientes como fallback
            setTimeout(() => {
              if (!this.section || (Array.isArray(this.section) && this.section.length === 0)) {
                console.log('🚨 Último intento con fallback de artículos recientes');
                this.loadFallbackRelated();
              }
            }, 5000);
          }
        }
      }, 1500);
    }
  })
  
  // IMPORTANTE: Solo mostrar modal si la clave showModalAfterNavigation existe y es true
  const showModal = localStorage.getItem('showModalAfterNavigation');
  if (showModal === 'true') {
    console.log('Se detectó navegación a post restringido, mostrando modal');
    setTimeout(() => {
      this.showSubscriptionModal();
      localStorage.removeItem('showModalAfterNavigation');
    }, 500);
  } else {
    console.log('No se necesita mostrar modal después de navegación');
    // Asegurar que el flag está limpio
    localStorage.removeItem('showModalAfterNavigation');
  }
  
  this.sendEventClevertap();
}

ngAfterViewInit(): void {
  // Verificar acceso después de que la vista se inicialice
  setTimeout(() => {
    console.log('Verificando post en ngAfterViewInit', this.post());
    if (this.post() && !this.loading) {
      // Verificar el acceso directamente PERO SIN MOSTRAR MODAL
      const hasAccess = this.checkAccessWithoutModal(this.post());
      console.log('=======================');
      console.log('🔐 ESTADO DE CONTENIDO EN AFTER VIEW INIT:', hasAccess ? 'DESBLOQUEADO ✅' : 'BLOQUEADO 🔒');
      console.log('=======================');
      
      // IMPORTANTE: Solo mostrar modal si NO tiene acceso
      if (!hasAccess && !this.modalShown) {
        console.log('📌 MOSTRANDO MODAL DESDE AFTER VIEW INIT - CONTENIDO BLOQUEADO');
        this.showSubscriptionModal();
      } else if (hasAccess) {
        console.log('✅ Contenido desbloqueado en AfterViewInit, NO se muestra modal');
      }

      // Intentar cargar artículos relacionados después de que la vista se inicialice
      if (this.post() && this.post().category && (!this.section || (Array.isArray(this.section) && this.section.length === 0))) {
        console.log('🔄 Cargando artículos relacionados desde AfterViewInit');
        this.loadSection(this.post().category.id);
        
        // Configurar intentos adicionales con tiempos de espera diferentes
        const retryTimes = [1000, 2500, 5000]; // Tiempos de espera en ms
        
        retryTimes.forEach(time => {
          setTimeout(() => {
            if (!this.section || (Array.isArray(this.section) && this.section.length === 0)) {
              console.log(`⏱️ Reintentando carga (${time}ms) de artículos relacionados...`);
              if (this.post() && this.post().category) {
                this.loadSection(this.post().category.id);
              }
            }
          }, time);
        });
      }
    }
  }, 500);
}

onPlayerReady(api: VgApiService) {
  this.vgPlayer = api;
}
sanitizeContent(content: string) {
  return this.sanitizer.bypassSecurityTrustHtml(content);
}
// Método para verificar si el usuario tiene permiso para ver el post
checkIfUserHasAccess(data: any): boolean {
  // Actualizar el rol actual del usuario (por si cambió desde otra pestaña)
  this.role = localStorage.getItem('role');
  this.subscribe = this.role == Roles.SUBSCRIBE;
  
  // Verificar acceso PERO sin mostrar modal aquí
  const hasAccess = this.checkAccessWithoutModal(data);
  
  console.log('👮‍♂️ Verificando acceso en checkIfUserHasAccess:', hasAccess ? 'TIENE ACCESO ✅' : 'NO TIENE ACCESO ❌');
  
  // SOLO mostrar modal si NO tiene acceso
  if (!hasAccess && !this.modalShown) {
    console.log('📌 MOSTRANDO MODAL DESDE checkIfUserHasAccess');
    // Asegurarse de que el modal se muestre (pequeño retraso para asegurar que el DOM esté listo)
    setTimeout(() => this.showSubscriptionModal(), 100);
  }
  
  return hasAccess;
}

loadPostAndCheckAccess(id: any) {
  this.loading = true;
  // Resetear el estado de la modal al cargar un nuevo post
  this.modalShown = false;
  
  // También resetear section para eliminar datos antiguos
  this.section = null;
  
  this.sectionService.getPost(id).subscribe((data) => {
    this.post.set(data);
    
    // Actualizar next y prev
    if (data.nextSlug) {
      this.next = data.nextSlug;
    }
    if (data.prevSlug) {
      this.prev = data.prevSlug;
    }
    
    this.viewPost();
    // Intentamos cargar la sección relacionada dos veces
    // Primera carga inmediata
    if (data.category && data.category.id) {
      console.log('⭐ Primera carga de artículos relacionados');
      this.loadSection(data.category.id);
      
      // Segunda carga después de un retraso (por si la primera falla)
      setTimeout(() => {
        if (!this.section || (Array.isArray(this.section) && this.section.length === 0)) {
          console.log('🔄 Reintentando carga de artículos relacionados...');
          this.loadSection(data.category.id);
        }
      }, 1000);
    }
    
    this.loading = false;
    
    // Verificar acceso sin mostrar modal
    const accessGranted = this.checkAccessWithoutModal(data);
    
    // Mostrar en consola si el contenido está bloqueado o no
    console.log('=======================');
    console.log('🔐 ESTADO DE CONTENIDO:', accessGranted ? 'DESBLOQUEADO ✅' : 'BLOQUEADO 🔒');
    console.log('Título:', data.title);
    console.log('ID Post:', data.id);
    console.log('Tier:', data.tier ? data.tier.name : 'Sin tier');
    console.log('Rol Usuario:', localStorage.getItem('role') || 'No definido');
    console.log('=======================');
    
    // IMPORTANTE: Sólo mostrar modal si NO tiene acceso Y no se ha mostrado antes
    if (!accessGranted && !this.modalShown) {
      console.log('📌 MOSTRANDO MODAL DESDE LOAD POST');
      this.showSubscriptionModal();
    } else if (accessGranted) {
      console.log('✅ Contenido desbloqueado, NO se muestra modal');
    }
    
    if (data && data.postType.name !== 'blog') {
      this._snackBar.open('Este post ha cambiado de tipo. Por favor, regrese al inicio e intente nuevamente.', '', {
        duration: 10000,
        horizontalPosition: 'left',
        verticalPosition: 'bottom',
        panelClass: 'snack-red'
      });
    }
  }, (error: any) => {
    this.loading = false;
    console.error('❌ Error al cargar el post:', error);
    this.goBack();
  });
}
 loadSection(id:any){
  if(id){
    console.log('🔍 Cargando sección relacionada para categoría ID:', id);
    this.loadingRelated = true; // Indicar que está cargando
    
    // Establecer un timeout máximo para el indicador de carga
    const loadingTimeout = setTimeout(() => {
      if (this.loadingRelated) {
        console.log('⏱️ Timeout de carga de artículos relacionados alcanzado');
        this.loadingRelated = false; // Forzar final de carga después de 10 segundos
        this.cdr.detectChanges(); // Forzar actualización de la vista
      }
    }, 10000);
    
    this.sectionService.getCategory(id).subscribe(
      (data: any) => {
        clearTimeout(loadingTimeout); // Limpiar el timeout si la respuesta llega
        console.log('✅ Datos de sección recibidos:', data);
        
        // Forzar la actualización a false primero
        this.loadingRelated = false; 
        
        // Procesar los datos solo si son válidos
        if (data && data.content && Array.isArray(data.content) && data.content.length > 0) {
          // Convertimos a JSON y de vuelta para crear una copia limpia
          const cleanData = JSON.parse(JSON.stringify(data.content));
          console.log('🧹 Datos procesados:', cleanData.length);
          
          // Asignamos datos limpios
          this.section = cleanData;
          console.log('📋 Artículos relacionados cargados:', this.section.length);
          
          // Asegurar actualización de la vista
          setTimeout(() => {
            console.log('🔄 Forzando actualización de la vista');
            this.cdr.detectChanges(); // Forzar actualización de la vista
          }, 0);
        } else {
          console.log('⚠️ No hay artículos relacionados disponibles');
          this.section = null; // Asegurar que section sea null cuando no hay datos
          this.cdr.detectChanges(); // Forzar actualización
        }
      },
      (error) => {
        clearTimeout(loadingTimeout); // Limpiar el timeout si hay error
        console.error('❌ Error al cargar artículos relacionados:', error);
        this.loadingRelated = false; // Indicar que terminó de cargar (con error)
        this.section = null; // Asegurar que section sea null en caso de error
        this.cdr.detectChanges(); // Forzar actualización
      }
    );
  } else {
    console.log('⚠️ No se proporcionó ID de categoría para cargar artículos relacionados');
    this.loadingRelated = false;
    this.section = null;
    this.cdr.detectChanges(); // Forzar actualización
  }
}
goToPreviousPost() {
  if (!this.prev) {
    return;
  }
  console.log('Navegando al post anterior:', this.prev);
  
  // Resetear el estado de la modal
  this.modalShown = false;
  
  // Obtener información sobre el post anterior (si está disponible)
  let prevPost;
  let hasAccess = true; // Por defecto, asumir que tiene acceso
  
  if (this.section) {
    // Buscar el post actual en la sección
    const currentIndex = this.section.findIndex((item: any) => item.id === this.post()?.id);
    if (currentIndex > 0) {
      prevPost = this.section[currentIndex - 1];
      
      // Si tenemos el post anterior, verificar acceso sin mostrar modal
      if (prevPost) {
        hasAccess = this.checkAccessWithoutModal(prevPost);
        console.log('=======================');
        console.log('🔄 NAVEGANDO A POST ANTERIOR');
        console.log('🔐 ESTADO DE ACCESO AL DESTINO:', hasAccess ? 'DESBLOQUEADO ✅' : 'BLOQUEADO 🔒');
        console.log('=======================');
      }
    }
  }
  
  // IMPORTANTE: Solo establecer flag de navegación a post restringido si realmente NO tiene acceso
  if (!hasAccess) {
    console.log('🚨 Usuario no tiene acceso al post anterior, marcando flag para mostrar modal después de navegación');
    localStorage.setItem('showModalAfterNavigation', 'true');
  } else {
    console.log('✅ Usuario tiene acceso al post anterior, eliminando flag de modal');
    localStorage.removeItem('showModalAfterNavigation');
  }
  
  // Navegar al post anterior
  const slug = this.prev;
  const slugParts = slug.split('/');
  this.router.navigate(['/home', slugParts[0], slugParts[1], slugParts[2]]);
}

goToNextPost() {
  if (!this.next) {
    return;
  }
  console.log('Navegando al post siguiente:', this.next);
  
  // Resetear el estado de la modal
  this.modalShown = false;
  
  // Obtener información sobre el post siguiente (si está disponible)
  let nextPost;
  let hasAccess = true; // Por defecto, asumir que tiene acceso
  
  if (this.section) {
    // Buscar el post actual en la sección
    const currentIndex = this.section.findIndex((item: any) => item.id === this.post()?.id);
    if (currentIndex !== -1 && currentIndex < this.section.length - 1) {
      nextPost = this.section[currentIndex + 1];
      
      // Si tenemos el post siguiente, verificar acceso sin mostrar modal
      if (nextPost) {
        hasAccess = this.checkAccessWithoutModal(nextPost);
        console.log('=======================');
        console.log('🔄 NAVEGANDO A POST SIGUIENTE');
        console.log('🔐 ESTADO DE ACCESO AL DESTINO:', hasAccess ? 'DESBLOQUEADO ✅' : 'BLOQUEADO 🔒');
        console.log('=======================');
      }
    }
  }
  
  // IMPORTANTE: Solo establecer flag de navegación a post restringido si realmente NO tiene acceso
  if (!hasAccess) {
    console.log('🚨 Usuario no tiene acceso al post siguiente, marcando flag para mostrar modal después de navegación');
    localStorage.setItem('showModalAfterNavigation', 'true');
  } else {
    console.log('✅ Usuario tiene acceso al post siguiente, eliminando flag de modal');
    localStorage.removeItem('showModalAfterNavigation');
  }
  
  // Navegar al post siguiente
  const slug = this.next;
  const slugParts = slug.split('/');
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

isUnLock(item: Post | null): boolean {
  // Obtener el resultado sin mostrar modal
  const hasAccess = this.checkAccessWithoutModal(item);
  
  if (!item || !item.tier) {
    console.log('🚫 No hay post o tier para verificar acceso');
    return false;
  }
  
  const currentRole = localStorage.getItem('role');
  
  console.log('👤 Rol actual:', currentRole);
  console.log('🔑 Tier requerido:', item.tier.name);
  console.log('=======================');
  console.log('🔐 ACCESO AL CONTENIDO:', hasAccess ? 'DESBLOQUEADO ✅' : 'BLOQUEADO 🔒');
  console.log('=======================');
  
  // IMPORTANTE: Solo mostrar modal si NO tiene acceso
  if (!hasAccess && !this.modalShown) {
    console.log('📌 MOSTRANDO MODAL DESDE isUnLock');
    this.showSubscriptionModal();
  }
  
  return hasAccess;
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

  // Método unificado para mostrar el modal
  showSubscriptionModal() {
    console.log('📲 Llamada a showSubscriptionModal, modalShown:', this.modalShown);
    
    // PROTECCIÓN ADICIONAL - No mostrar si el post actual tiene acceso
    if (this.post() && this.checkAccessWithoutModal(this.post())) {
      console.log('🛑 Cancelando mostrar modal porque el contenido actual está DESBLOQUEADO');
      return;
    }
    
    // Si ya se mostró la modal, no mostrarla de nuevo
    if (this.modalShown) {
      console.log('Modal ya fue mostrada, ignorando llamada');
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
        console.log('Abriendo modal usando template');
        this.dialogRef = this.dialog.open(this.modalEvent, {
          width: this.isMobile ? '343px' : '505px',
          height: this.isMobile ? '251px' : '320px',
          panelClass: 'full-screen-modal',
          disableClose: false
        });
        
        // Guardar referencia y manejar cierre
        this.dialogRef.afterClosed().subscribe(() => {
          console.log('Modal cerrado');
          this.dialogRef = null;
        });
      } else {
        console.error('Template del modal no encontrado');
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
    this.router.navigate(['/auth/free-trial']);
  }

  // Método sencillo para verificar acceso sin mostrar modal
  checkAccessWithoutModal(item: Post | null): boolean {
    if (!item || !item.tier) {
      console.log('🚫 No hay post o tier para verificar acceso');
      return false;
    }
    
    const currentRole = localStorage.getItem('role');
    console.log(`🔒 Verificando acceso - Tier requerido: ${item.tier.name}, Rol usuario: ${currentRole || 'No definido'}`);
    
    // Si el tier es GUEST, cualquiera tiene acceso
    if (item.tier.name === Roles.GUEST) {
      console.log('✅ Tier GUEST - Acceso permitido para todos');
      return true;
    }
    
    // Si el tier es REGISTER, sólo usuarios registrados y suscriptores tienen acceso
    if (item.tier.name === Roles.REGISTER) {
      const hasAccess = currentRole !== null && currentRole !== Roles.GUEST;
      console.log(hasAccess ? '✅ Tier REGISTER - Usuario registrado, acceso permitido' : '❌ Tier REGISTER - Usuario no registrado, acceso denegado');
      return hasAccess;
    }
    
    // Si el tier es SUBSCRIBE, sólo suscriptores tienen acceso
    if (item.tier.name === Roles.SUBSCRIBE) {
      const hasAccess = currentRole === Roles.SUBSCRIBE;
      console.log(hasAccess ? '✅ Tier SUBSCRIBE - Usuario suscriptor, acceso permitido' : '❌ Tier SUBSCRIBE - Usuario no suscriptor, acceso denegado');
      return hasAccess;
    }
    
    // Por defecto, denegar acceso para casos no contemplados
    console.log('❌ Caso no contemplado, denegando acceso por seguridad');
    return false;
  }

  // Nuevo método para cargar artículos relacionados como último recurso
  loadFallbackRelated() {
    if (this.post() && this.post().category && this.post().category.id) {
      console.log('🔄 Cargando artículos recientes como fallback');
      this.loadingRelated = true;
      
      // Establecer un timeout para asegurar que termina el indicador de carga
      const fallbackTimeout = setTimeout(() => {
        if (this.loadingRelated) {
          this.loadingRelated = false;
        }
      }, 8000);
      
      // Intentar obtener posts recientes de la misma categoría como fallback
      this.sectionService.getRecentPosts(4).subscribe(
        (data: any) => {
          clearTimeout(fallbackTimeout);
          console.log('✅ Datos de fallback recibidos:', data);
          this.loadingRelated = false;
          
          if (data && Array.isArray(data) && data.length > 0) {
            // Filtrar el post actual para que no aparezca en relacionados
            this.section = data.filter((post: any) => post.id !== this.post()?.id).slice(0, 4);
            console.log('📋 Artículos fallback cargados:', this.section.length);
          } else {
            console.log('⚠️ Sin artículos fallback disponibles');
            this.section = null;
            this.loadingRelated = false;
          }
        },
        (error: any) => {
          clearTimeout(fallbackTimeout);
          console.error('❌ Error al cargar artículos fallback:', error);
          this.section = null;
          this.loadingRelated = false;
        }
      );
    } else {
      this.loadingRelated = false;
    }
  }
}
