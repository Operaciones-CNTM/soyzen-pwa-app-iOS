import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component,  CUSTOM_ELEMENTS_SCHEMA, ElementRef, inject, Input, signal, ViewChild, AfterViewInit  } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { SectionPost } from '@interfaces/section_post';
import { AuthService, Roles } from '@services/auth.service';
import { CardComponent } from '@shared/components/card/card.component';
import { CardArticleComponent } from '@shared/components/card_article/card_article.component';
import { environment } from '../../../../../environments/environment';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ReelComponent } from '@shared/components/reel/reel.component';
import { ReelService } from '@services/reel.service';

import { Post } from '@interfaces/post';

@Component({
  selector: 'app-section-home',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    CardComponent,
    RouterModule,
    CardArticleComponent,
    ReelComponent
  ],
  templateUrl: './section_home.component.html',
  styleUrls: ['./section_home.component.scss','./section_home-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export class SectionHomeComponent implements AfterViewInit {
  @ViewChild("swiper")
  swiperRef: ElementRef | undefined;


  @Input({required: true}) set setSection(section:SectionPost){
    this.section.set(section);
    // (this.section()!.type == this.type_test.multiple || this.section()?.type == this.type_test.select_icon) && (this.multiList = this.test()!.answers);
    // this.section()!.type == this.type_test.range && this.setRangeValues();
    // this.section()!.type == this.type_test.select_single && (this.select.set(this.test()!.answers[0].id));
  };
  public activeSlideIndex = 0;
  private dialog = inject(MatDialog);
  private reelService = inject(ReelService);
  private authService = inject(AuthService);
  private role = localStorage.getItem('role');
  public section = signal<SectionPost | null>(null);
  private urlMedia = environment.urlMedia;
  public screenWidth: any;
  isMobile: boolean = false;
  @Input() epomScriptLoaded: boolean = false;
  scriptLoaded = false;
  constructor(){
    this.screenWidth = window.innerWidth;
  }
  
  ngOnInit(){
    this.detectDevice();
    console.log('Iniciando sección con anuncios:', {
      epomScriptLoaded: this.epomScriptLoaded,
      isMobile: this.isMobile,
      hasAds: this.section()?.hasAds,
      isAcustico: this.section()?.url_ads ? this.isAcustico(this.section()?.url_ads) : false
    });
  
    if(this.epomScriptLoaded && this.isMobile && this.section()?.hasAds && this.isAcustico(this.section()?.url_ads)){
      console.log('Intentando cargar script Epom para móvil');
      this.loadEpomMobile();
    }
    if(this.epomScriptLoaded && !this.isMobile && this.section()?.hasAds && this.isAcustico(this.section()?.url_ads)){
      console.log('Intentando cargar script Epom para escritorio');
      this.loadEpomDesktop();
    }
  }

  ngAfterViewInit() {
    // Inicializar el swiper
    setTimeout(() => {
      if (this.swiperRef && this.swiperRef.nativeElement) {
        const swiperEl = this.swiperRef.nativeElement;
        // Configurar el swiper con los parámetros necesarios
        const swiperParams = {
          slidesPerView: 'auto',
          centeredSlides: true,
          speed: 500,
          grabCursor: true,
          centerInsufficientSlides: true
        };
        
        // Aplicar la configuración
        Object.assign(swiperEl, swiperParams);
        
        // Inicializar el swiper si aún no lo está
        if (!swiperEl.swiper) {
          swiperEl.initialize();
        }
        
        // Asegurar que el wrapper del swiper esté centrado
        setTimeout(() => {
          const wrapper = document.querySelector('.swiper-wrapper');
          if (wrapper) {
            wrapper.classList.add('centered-wrapper');
          }
        }, 100);
      }
    }, 100);
  }

  detectDevice() {
    const userAgent = navigator.userAgent;
    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
  }
  isUnLock(item:Post){
    return this.authService.isUnLock(item);
  }

  getImg(){
    return this.section()?.background != '' ?  `${this.urlMedia}${this.section()?.background}` : '/assets/images/bg_yoga.webp'
  }

  getImg2(url:string){
    return `${this.urlMedia}${url}`;
  }

  openReel(index:number, item:Post){
    if(!this.isUnLock(item)) return;

    // if(this.section()?.name == 'Mood Zen del día'){
      this.reelService.setSectionPost(this.section()!.posts, index);
      this.dialog.open(ReelComponent, {
        width: '100%',
        height:'100%',
        maxWidth:'100%',
        panelClass: 'full-screen-modal'
      });
    // }
  }
  getIndexByItem(item:Post){
    let filterPost = this.section()?.posts
    let index = filterPost?.findIndex(data=> data == item);
    return index;
  }
  onSwiper() {
    this.activeSlideIndex = this.swiperRef?.nativeElement.swiper.activeIndex;
  }

  loadEpomDesktop(){
    if(this.scriptLoaded) {
      console.log('Script ya cargado previamente, no se volverá a cargar');
      return;
    }
    this.scriptLoaded = true;
    console.log('Cargando script Epom para escritorio');
    
    // Método mejorado para cargar el script
    const script = document.createElement('script');
    script.src = 'https://cdn77.aj3021.bid/c76be367.js';
    script.async = true;
    script.onload = () => console.log('Script Epom cargado correctamente');
    script.onerror = (e) => console.error('Error al cargar script Epom:', e);
    document.body.appendChild(script);
  }
  
  loadEpomMobile(){
    if(this.scriptLoaded) {
      console.log('Script ya cargado previamente, no se volverá a cargar');
      return;
    }
    this.scriptLoaded = true;
    console.log('Cargando script Epom para móvil');
    
    // Método mejorado para cargar el script
    const script = document.createElement('script');
    script.src = 'https://cdn77.aj3021.bid/c76be367.js';
    script.async = true;
    script.onload = () => console.log('Script Epom cargado correctamente');
    script.onerror = (e) => console.error('Error al cargar script Epom:', e);
    document.body.appendChild(script);
  }

  isAcustico(url:any){
    return url && url.includes('aqustico.com');
  }

}
