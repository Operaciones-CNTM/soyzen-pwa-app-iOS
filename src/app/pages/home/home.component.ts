import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal, CUSTOM_ELEMENTS_SCHEMA, inject, computed, AfterViewInit, Renderer2, ViewChild, TemplateRef, ElementRef, HostListener, ChangeDetectorRef } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import {MatChipsModule} from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { filter_options_data } from './data/filter_options_data';
import { FilterOption } from '@interfaces/filter_option.interface';
import { ZenTodayListComponent } from './components/zen_today_list/zen_today_list.component';
import { SkeletonSectionComponent } from '@shared/components/skeleton_section/skeleton_section.component';
import { CollaboratorsComponent } from './components/collaborators/collaborators.component';
import { TaroscopeComponent } from './components/taroscope/taroscope.component';
import { YoguiLifeComponent } from './components/yogui_life/yogui_life.component';
import MeditationComponent from './components/meditation/meditation.component';
import { PeaceMindComponent } from './components/peace_mind/peace_mind.component';
import { DigitalLibraryComponent } from './components/digital_library/digital_library.component';
import { FooterComponent } from '@shared/components/layout/footer/footer.component';
import { BannerComponent } from './banner/banner.component';
import { SectionService, SectionServiceData } from '@services/section.service';
import { SectionHomeComponent } from './components/section_home/section_home.component';
import { environment } from '../../../environments/environment';
import { FormsModule } from '@angular/forms';
import { notifyItem } from '@interfaces/notify-item';
import { Subject, debounceTime } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { AuthService, Roles } from '@services/auth.service';
import VideoplayerComponent from '../../pages/videoplayer/videoplayer.component';
import AudioPlayerComponent from '../../pages/audio-player/audio-player.component';
import { CardComponent } from '@shared/components/card/card.component';
import { CardArticleComponent } from '@shared/components/card_article/card_article.component';
import { Post, PostMediaType } from '@interfaces/post';
import { ReelService } from '@services/reel.service';
import { ReelComponent } from '@shared/components/reel/reel.component';
import SwiperCore, { Swiper } from 'swiper';
import { ModalSubscriptionComponent } from '@shared/components/modal-subscription/modal-subscription.component';
import { LocationService } from '../../shared/services/location.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    ZenTodayListComponent,
    CommonModule,
    RouterModule,
    FormsModule,
    MatChipsModule,
    MatIconModule,
    SkeletonSectionComponent,
    CollaboratorsComponent,
    TaroscopeComponent,
    YoguiLifeComponent,
    MeditationComponent,
    PeaceMindComponent,
    DigitalLibraryComponent,
    FooterComponent,
    BannerComponent,
    SectionHomeComponent,
    VideoplayerComponent,
    AudioPlayerComponent,
    CardComponent,
    CardArticleComponent,
    ReelComponent,
    ModalSubscriptionComponent
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss','./home-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.Default,
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export default class HomeComponent implements AfterViewInit {

  deviceInfo:any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  loading: boolean = false

  @ViewChild('inputRef') inputElement!: ElementRef;
  @ViewChild('modalVideo') modalVideo!: TemplateRef<any>;
  @ViewChild('modalAudio') modalAudio!: TemplateRef<any>;
  @ViewChild('modalEvent') modalEvent!: TemplateRef<any>;
  @ViewChild('inputSearchHome') inputSearch: ElementRef | undefined;
  @ViewChild('menuHome') menu: ElementRef | undefined;
  @ViewChild('selectedChip', { static: false }) selectedChip!: ElementRef;
  @ViewChild('swiper', { static: false }) swiperRef: ElementRef | undefined;
  swiperComponent: Swiper | undefined;
  // filter_options = signal<FilterOption[]>([]);
  sectionService = inject(SectionService);
  private router = inject(Router);
  private urlMedia = environment.urlMedia;
  private renderer = inject(Renderer2);
  public role = localStorage.getItem('role');
  private authservice = inject(AuthService);
  private authService = inject(AuthService);
  public authData = computed(() => this.authService.authData());

  public notifications = signal<notifyItem[]>([]);
  private inputSubject = new Subject<string>();
  public sectionData = computed<SectionServiceData>(()=> this.sectionService.sectionData());

  public searchText:string = '';
  public listSearch = signal<null | [] | any>(null);
  public showSearch = signal<boolean>(false);
  private dialog = inject(MatDialog);
  private reelService = inject(ReelService);
  isEditing: boolean = false;
  urlPlayer:string = '';
  url_img:string = '';
  title:string = '';
  category:string = '';
  clickco=0
  postsForTwoColumns:any=[]
  taboolaScriptLoaded = false;
  public epomScriptLoaded = false;
  scriptLoaded = false;

  isVenezuela: boolean = true; // Valor predeterminado
  countryName: string = '';
  private titleService = inject(Title);
  private metaService = inject(Meta);
  
  constructor(private cdr: ChangeDetectorRef, private locationService: LocationService){
    // this.filter_options.set(filter_options_data);
    
    // Usar los valores del servicio centralizado
    this.isVenezuela = this.locationService.isInVenezuela;
    this.countryName = this.locationService.countryName;
    
    // Suscribirse a cambios en el estado de Venezuela
    this.locationService.isVenezuela$.subscribe(isVE => {
      this.isVenezuela = isVE;
      this.cdr.markForCheck();
    });
    
    // Suscribirse a cambios en el nombre del país
    this.locationService.countryName$.subscribe(name => {
      this.countryName = name;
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
    this.detectDevice();
    this.loadSectionData();
    this.setHomeSEO();
    this.cdr.markForCheck(); 
    /** Taboola Start */ 
    if(this.taboolaScriptLoaded){
      this.loadTaboolaScriptHead();
      this.loadTaboolaScript();
      this.loadTaboolaScriptFlush();
    }
    /** Taboola End */ 
    localStorage.setItem('goback','home')
  }

  /**
   * Establece el SEO específico para la página de home
   */
  private setHomeSEO(): void {
    // Establecer el title tag
    this.titleService.setTitle('Ejercicios para el bienestar cuerpo y mente | SoyZen');
    
    // Establecer el meta description
    this.metaService.updateTag({
      name: 'description',
      content: 'Conéctate con tu bienestar en cuerpo y mente. Encuentra paz, equilibrio y claridad en tu vida. Suscríbete y comienza tu viaje hacia una vida más plena.'
    });
  }

  loadSectionData() {
    this.sectionService.getSections(); // Método que obtiene las secciones
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event) {
    this.calculateRows();
  }

  calculateRows() {
    const windowWidth = window.innerWidth;
    let containerWidth
    if (this.isMobile) {
       containerWidth = (windowWidth ) - 27;
    }else{
       containerWidth = (windowWidth * 0.9) - 24;

    }
    let totalWidth = 0;
    let rowCount = 1;
    const marginBetweenPosts = 1;

    const posts = this.sectionData();
    const postsForTwoColumns: any[] = []; // Arreglo para almacenar los posts de las dos primeras columnas

    for (let post of posts?.posts) {
      let postWidth = 0;
      switch (post.postType.name) {
        case 'audio':
          const pixelsAudio = (44 / 100) * windowWidth
          postWidth = this.isMobile ? pixelsAudio : 202;
          break;
        case 'video':
          const pixelsVideo = (68 / 100) * windowWidth
          postWidth = this.isMobile ? pixelsVideo : 310;
          break;
        case 'blog':
          const pixelsBlog = (68 / 100) * windowWidth
          postWidth = this.isMobile ? pixelsBlog : 372;
          break;
        default:
          postWidth =this.isMobile ? 190 : 202;
      }



      if (totalWidth + postWidth + marginBetweenPosts > containerWidth) {
        rowCount++;
        totalWidth = 0;
      }

      totalWidth += postWidth + marginBetweenPosts;

      // Si el post está en las dos primeras columnas, agregarlo al arreglo

     if (this.isMobile) {
        if (rowCount <= 4) postsForTwoColumns.push(post);
      }else{
        if (rowCount <= 2) postsForTwoColumns.push(post);
      }

      // //console.log('postWidth', postWidth);
      // //console.log('post name', post.title);
    }

    this.postsForTwoColumns=postsForTwoColumns
    // //console.log('totalWidth', totalWidth);



    if(posts.posts.length>20 || ( posts.posts.length < 20 && !posts.page && posts.posts.length > this.postsForTwoColumns.length && this.clickco==1) &&  (posts.page! >2 ||  !posts.page   )  ){
      // //console.log('entramos')
      this.postsForTwoColumns=[]
          this.postsForTwoColumns=posts.posts
    }

    // if(posts.postsDetail.length>20 &&  posts.pageDetail! >2 ||  !posts.pageDetail   ){
    //   this.postsForTwoColumns=[]
    //   // this.postsForTwoColumns=this.sectionData().postsDetail
    // }

    // Aquí puedes hacer lo que necesites con postsForTwoColumns, como asignarlo a una propiedad de tu clase
    // this.postsForTwoColumns = postsForTwoColumns;

  }



  ngAfterViewInit(): void {
    const swiperEl = this.swiperRef?.nativeElement;
    if (swiperEl) {
      Object.assign(swiperEl, {
        injectStyles: [
          `.swiper-wrapper { display: flex; }`
        ],
      });
      swiperEl.initialize();
    }

    this.inputSubject.pipe(debounceTime(500)).subscribe((e:any) => {
      this.searchInvestigator(e)
    });
    this.cdr.detectChanges();
    //console.log('entramos 232')
  }
  scrollToChip(elementId: string, isCategory: boolean = false) {
    setTimeout(() => {
      const selectedChip = document.getElementById(elementId);
      if (selectedChip) {
        if (isCategory) {
          // Para Swiper en Angular 17
          const swiperEl = this.swiperRef?.nativeElement;
          if (swiperEl) {
            swiperEl.swiper.slideTo(0);
          }
        } else {
          selectedChip.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'nearest', 
            inline: 'start' 
          });
        }
      }
    }, 0);
  }

  searchInvestigator(data:any) {
    if(data == ''){
      this.listSearch.set(null);
      this.showSearch.set(false);
      return;
    }


    this.sectionService.searchPosts(data).subscribe((res) => {
      const formattedData = res.map((item:any) => {
        // Assuming 'searchTerms' is an array of words to make bold
        const searchTerms = [data]; // Replace with actual search terms

        // Replace words in item.title with bold tags
        item.title = item.title.replace(new RegExp(searchTerms.join('|'), 'gi'), (match:any) => `<b class="text-[14px] leading-[19.07px]">${match}</b>`);

        return item;
      });
      this.listSearch.set(formattedData);
      this.showSearch.set(true);
    })

  }

  onInputChange(value: any) {

    if(value?.target?.value){
      this.inputSubject.next(value.target.value);
    }else{
      this.inputSubject.next(value);
    }

  }

  getImg(url:string){
    return `${this.urlMedia}${url}`;
  }

  selectSection(id:number | null){
    this.sectionService.setIdCategoryHomeFilter(id);
    this.sectionService.clearIdSubCategoryHomeFilter();
    id ?  this.sectionService.filterSections(id) : this.sectionService.getSections();
    this.scrollToChip('chip-category-' + id);
  }

  selectSubCategory(id:number | null){
    this.sectionService.setIdSubCategoryHomeFilter(id);
    this.sectionService.clearPosts();
    if (id) {
      this.sectionService.filterSections(
        this.sectionData().idCategoryHomeFilter,
        id
      );
    } else {
      this.sectionService.getSections();
    }
    this.scrollToChip('chip-category-' + this.sectionData().idCategoryHomeFilter, true);
  }

  loadpaginate() {
    if (this.sectionData().idSubCategoryHomeFilter) {
      this.sectionService.filterSections(
        this.sectionData().idCategoryHomeFilter,
        this.sectionData().idSubCategoryHomeFilter
      );
    }
  }

  removeFilter(){
    this.sectionService.clearIdCategoryHomeFilter();
    this.sectionService.clearIdSubCategoryHomeFilter();
    this.sectionService.clearCategory()
    this.sectionService.clearSubCategory()
    this.sectionService.getSections()
  }

  removeSubCategory(){
    this.sectionService.clearIdSubCategoryHomeFilter();
    this.sectionService.filterSections(this.sectionData().idCategoryHomeFilter)
  }


  openPost(item:any){

    if(this.isUnLock(item)){
      this.urlPlayer = item.posttype=='video'? item.videoUrl : item.audioUrl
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

  openReel(index:number, item:Post){
    if(!this.isUnLock(item)) return;

    // if(this.section()?.name == 'Mood Zen del día'){
      this.reelService.setSectionPost(this.sectionData().posts, index);
      this.dialog.open(ReelComponent, {
        width: '100%',
        height:'100%',
        maxWidth:'100%',
        panelClass: 'full-screen-modal'
      });
    // }
  }

  isUnLock(item:any){
    return this.authService.isUnLock(item);
  }
  close(){
    this.dialog.closeAll()
  }

  closeFilterModal(){
    this.showSearch.set(false);
  }
  // enableEditing() {
  //   //console.log('holaa')
  //   this.isEditing = true;
  // }
  enableEditing() {
    this.isEditing = true;
    setTimeout(() => {
      this.inputElement.nativeElement.focus();
    }, 0);
  }

  disableEditing(event: any) {
    this.isEditing = false;
    this.searchText = event.target.value;
    this.onInputChange(event.target.value)
  }

  openDialog(item:any): void {
    //console.log('eeent')

    if(this.isUnLock(item)){
      const postTypeName = item.posttype;  // Usa el operador opcional


      if (postTypeName !== PostMediaType.ads) {
        
        //console.log('tipo',item)
        // this.router.navigate(['home/postModal', this.post()!.id,  postTypeName]);
        if(postTypeName==PostMediaType.video){
          const slug = item.slug; // Obtén el slug completo
          const slugParts = slug.split('/'); // Divide el slug en partes
          const category = slugParts[0]; // 'yoga'
          const subCategory = slugParts[1]; // 'vinyasa'
          const itemSlug = slugParts[2]; 
          this.router.navigate(['/home', slugParts[0], slugParts[1], slugParts[2]]);
        }else if(postTypeName==PostMediaType.audio || postTypeName == PostMediaType.blog){
          //console.log('menu');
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
  loadTaboolaScript(): void {
    const script = this.renderer.createElement('script');
    script.type = 'text/javascript';
    script.text = `
      window._taboola = window._taboola || [];
      _taboola.push({
        mode: 'alternating-thumbnails-a',
        container: 'taboola-below-article-thumbnails',
        placement: 'Below Article Thumbnails',
        target_type: 'mix'
      });
    `;
    this.renderer.appendChild(document.body, script);
  }

  loadTaboolaScriptFlush(): void {
    const script = this.renderer.createElement('script');
    script.type = 'text/javascript';
    script.text = `
      window._taboola = window._taboola || [];
      _taboola.push({flush: true});
    `;
    this.renderer.appendChild(document.body, script);
  }

  loadTaboolaScriptHead(): void {
    const script = this.renderer.createElement('script');
    script.type = 'text/javascript';
    script.text = `
      window._taboola = window._taboola || [];
  _taboola.push({article:'auto'});
  !function (e, f, u, i) {
    if (!document.getElementById(i)){
      e.async = 1;
      e.src = u;
      e.id = i;
      f.parentNode.insertBefore(e, f);
    }
  }(document.createElement('script'),
  document.getElementsByTagName('script')[0],
  '//cdn.taboola.com/libtrc/androvent/loader.js',
  'tb_loader_script');
  if(window.performance && typeof window.performance.mark == 'function')
    {window.performance.mark('tbl_ic');}
    `;
    this.renderer.appendChild(document.head, script);
  }

  get showLoadMoreButton() {
    const posts = this.sectionData().posts;
    const total = this.sectionData().total;
    
    // Mostrar botón mientras no hayamos cargado todos los posts
    return posts.length > 0 && posts.length < total;
  }
//SCRIPT VENTANA AL LADO TYPE FORM ACTIVAR EN EL ONINIT CUANDO SE SOLICITE
  loadTypeformScript() {
    const script = document.createElement('script');
    script.src = 'https://embed.typeform.com/next/embed.js';
    script.async = true;
    document.body.appendChild(script);
  }
  
  private checkLocation(): void {
    // Esta función ya no es necesaria, se gestiona desde el servicio
  }

  shouldShowSection(section: any): boolean {
    // Verificamos si la sección tiene una categoría con id 8 (Astrología)
    if (section?.category?.id === 8 || 
        section?.category?.name?.toLowerCase() === 'astrología' ||
        section?.category?.slug?.includes('astrologia')) {
      return this.isVenezuela;
    }
    return true;
  }
}
