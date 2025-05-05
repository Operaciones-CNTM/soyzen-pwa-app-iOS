import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, Input, SimpleChanges, TemplateRef, ViewChild, booleanAttribute, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import { Router, RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';
import VideoplayerComponent from '../../../pages/videoplayer/videoplayer.component';
import AudioPlayerComponent from '../../../pages/audio-player/audio-player.component';
import { Post } from '@interfaces/post';
import { ModalSubscriptionComponent } from '../modal-subscription/modal-subscription.component';


@Component({
  selector: 'app-card-article',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
    VideoplayerComponent,
    AudioPlayerComponent,
    ModalSubscriptionComponent
  ],
  templateUrl: './card_article.component.html',
  styleUrls: ['./card_article.component.scss','./card_article-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardArticleComponent {

  private dialog = inject(MatDialog);
  private router = inject(Router);
  public isMobile: boolean = false;

  @Input({transform: booleanAttribute}) isNew:boolean = false;
  @Input({transform: booleanAttribute}) isLock:boolean = false;
  @Input({transform: booleanAttribute}) isList:boolean = false;
  @Input({required: true}) title!:string;
  @Input() time!:string | null;
  @Input() category!:string | null;
  @Input({required: true}) url_img!:string;
  @Input() user:any = null;
  @Input() idSection:any = null;
  @Input() idPost:any = null;
  @Input() slug:any = null;
  @Input() type:string = 'blog';
  @Input() textColor:any = '';
  @Input() set setPost(post:Post){
    this.post.set(post);
  };
  @Input() set setPosts(posts:Post[]){
    this.posts.set(posts);
  };
  @ViewChild('modalEvent') modalEvent!: TemplateRef<any>;
  public urlMedia = environment.urlMedia;
  public post = signal<null | Post>(null);
  public posts = signal<null | Post[]>(null);
  constructor(){
    this.detectDevice();
  }
  ngOnChanges(changes: SimpleChanges): void {
    // console.log('changes',changes)
    if(changes['isLock'] && this.post()?.id == 220){
      console.log('isLock',changes['isLock'].currentValue)
    }
  }
  isNew2(createdAt: any): boolean {
    const createdDate = new Date(createdAt);
    
    // Obtenemos solo la parte de la fecha (sin horas)
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Establece la hora a 00:00 para hoy
    createdDate.setHours(0, 0, 0, 0); // Establece la hora a 00:00 para la fecha de creación
  
    const diffInDays = Math.floor((today.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
    
    // //console.log('Diferencia de días:', diffInDays, 'Fecha de creación:', createdDate, 'Es nuevo (<= 2 días):', diffInDays <= 2);
  
    return diffInDays <= 2;
  }

  openDialog(): void {

    if(!this.isLock){

        this.router.navigateByUrl('home/'+this.slug);

    }else{
      this.dialog.open(this.modalEvent, {
        width: this.isMobile ? '343px' : '505px',
        height: this.isMobile ? '251px' : '320px',
        panelClass: 'full-screen-modal'
      });
    }
  }

  getImg(url:string){
    return `${this.urlMedia}${url}`;
  }
  close(){
    this.dialog.closeAll()
  }

  limitText(text: string, type: string): string {
    let limit: number;
  
    if (type === 'video') {
      limit = 48;
    } else if (type === 'audio') {
      limit = 35;
    }else{
      limit = 54;
    }
  
    if (!text) {
      return '';
    }
  
    // Asegurarnos de que el texto truncado (con '...') tiene exactamente `limit` caracteres
    if (text.length > limit) {
      const adjustedLimit = limit - 3; // Reservamos espacio para los '...'
      return text.substring(0, adjustedLimit) + '...';
    }
  
    return text;
  }
  
  detectDevice() {
    const userAgent = navigator.userAgent;

    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);

  }
  
 }
