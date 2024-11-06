import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, NO_ERRORS_SCHEMA, inject } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, NavigationEnd, Router, RouterModule } from '@angular/router';
import VideoplayerComponent from '../videoplayer/videoplayer.component';
import AudioPlayerComponent from '../audio-player/audio-player.component';
import { SectionService } from '@services/section.service';
import { Post } from '@interfaces/post';
import { AuthService } from '@services/auth.service';
import PostComponent from '../post/post.component';
import HeaderComponent from '../home/header/header.component';
import { FooterComponent } from '@shared/components/layout/footer/footer.component';
@Component({
  selector: 'app-player',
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
    FooterComponent
  ],
  schemas: [NO_ERRORS_SCHEMA],
  templateUrl: './player.component.html',
  styleUrl: './player.component.scss'
})
export class PlayerComponent {
  private sectionService = inject(SectionService);
  private authservice = inject(AuthService);
  isVideo: boolean = false;
  isAudio: boolean = false;
  slug: string = '';
  urlPlayer:string=''
  urlImg:string=''
  setItem:any
  slugcomplete:any
  type:any
  category:any
  next:any
  prev:any
  private router= inject(Router)
  deviceInfo:any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  constructor(private route: ActivatedRoute,private cdr: ChangeDetectorRef) {}

  ngOnInit() {
   
    this.route.params.subscribe(params => {
      this.detectDevice()
      //console.log('holaaaaaaaa entramos')
      this.slug = params['slug'];  // Aquí capturamos el slug de la URL
      const category=params['category']
      const subCategory=params['subCategory']
      const slug=params['slug']
  
      this.slugcomplete=category+'/'+subCategory+'/'+slug
      this.dataInitial()
      this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          // this.previousUrl = this.currentUrl;
          // this.currentUrl = event.url;
          //console.log('historia',event.urlAfterRedirects)
        }
      });
    });
    // this.route.queryParams.subscribe(params => {
    //   const type = params['type'];
    //   //console.log('test',type)
    //   if (type === 'video') {
    //     this.isVideo = true;
    //   } else if (type === 'audio') {
    //     this.isAudio = true;
    //   }
    // });

  
  }
  detectDevice() {
    const userAgent = navigator.userAgent;

    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }
  onChanges(){
    this.detectDevice()
    //console.log('cambio general')
  }
  ngAfterViewInit(): void {
    // this.route.params.subscribe(params => {
    //   this.slug = params['slug'];  
    //   const category=params['category']
    //   const subCategory=params['subCategory']
    //   const slug=params['slug']
  
    //   this.slugcomplete=category+'/'+subCategory+'/'+slug
    // });
   
  }
  dataInitial(){
    this.sectionService.getPost2(this.slugcomplete).subscribe((response: Post) => {
      this.type=response.postType.name

      this.urlImg= this.isMobile ? response.postDetail.coverMobile :response.postDetail.coverWeb
      this.category=response.category.name
      
      this.urlPlayer = response.postDetail.videoUrl ? response.postDetail.videoUrl : response.postDetail.audioUrl;
      this.setItem=response
      this.next=response.nextSlug
      this.prev=response.prevSlug
      this.cdr.detectChanges()
    });
  }
  isUnLock(item:any){

    return this.authservice.isUnLock(item);
  }
}
