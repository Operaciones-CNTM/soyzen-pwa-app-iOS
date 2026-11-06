import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  ViewChild,
  booleanAttribute,
  inject,
  input,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Router, RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { PostSummary } from '@interfaces/post';
import { SkipAutoTranslateDirective } from '@shared/directives/skip-auto-translate.directive';
import { ModalSubscriptionComponent } from '../modal-subscription/modal-subscription.component';

@Component({
  selector: 'app-card-article',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
    ModalSubscriptionComponent,
    SkipAutoTranslateDirective,
  ],
  templateUrl: './card_article.component.html',
  styleUrls: ['./card_article.component.scss', './card_article-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardArticleComponent {
  private dialog = inject(MatDialog);
  private router = inject(Router);

  setPost = input<PostSummary | null>(null);
  resolvedLanguage = input<string | null | undefined>(undefined);
  isNew = input(false, { transform: booleanAttribute });
  isLock = input(false, { transform: booleanAttribute });
  isList = input(false, { transform: booleanAttribute });
  title = input.required<string>();
  time = input<string | null>(null);
  category = input<string | null>(null);
  url_img = input.required<string>();
  user = input<any>(null);
  idSection = input<any>(null);
  idPost = input<any>(null);
  slug = input<any>(null);
  type = input<string>('blog');
  textColor = input<any>('');

  @ViewChild('modalEvent') modalEvent!: TemplateRef<any>;

  readonly urlMedia = environment.urlMedia;
  readonly isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

  isNew2(createdAt: any): boolean {
    const createdDate = new Date(createdAt);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    createdDate.setHours(0, 0, 0, 0);
    return Math.floor((today.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)) <= 2;
  }

  openDialog(): void {
    if (!this.isLock()) {
      this.router.navigateByUrl('home/' + this.slug());
    } else {
      this.dialog.open(this.modalEvent, {
        width: this.isMobile ? '343px' : '505px',
        height: this.isMobile ? '251px' : '320px',
        panelClass: 'full-screen-modal',
      });
    }
  }

  getImg(url: string): string {
    return `${this.urlMedia}${url}`;
  }

  limitText(text: string, type: string): string {
    const limit = type === 'video' ? 48 : type === 'audio' ? 35 : 54;
    if (!text) return '';
    return text.length > limit ? text.substring(0, limit - 3) + '...' : text;
  }
}
