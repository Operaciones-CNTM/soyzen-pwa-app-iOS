import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  ViewChild,
  booleanAttribute,
  inject,
  input,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { Router, RouterModule } from "@angular/router";
import { environment } from "../../../../environments/environment";
import { PostMediaType, PostSummary } from "@interfaces/post";
import { AuthService } from "@services/auth.service";
import { SkipAutoTranslateDirective } from "@shared/directives/skip-auto-translate.directive";
import { ModalSubscriptionComponent } from "../modal-subscription/modal-subscription.component";

@Component({
  selector: "app-card",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
    ModalSubscriptionComponent,
    SkipAutoTranslateDirective,
  ],
  templateUrl: "./card.component.html",
  styleUrls: ["./card.component.scss", "./card-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardComponent {
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private authService = inject(AuthService);

  setPost = input<PostSummary | null>(null);
  setPosts = input<PostSummary[]>([]);
  isNew = input(false, { transform: booleanAttribute });
  isList = input(false, { transform: booleanAttribute });
  titleSection = input<string | null | undefined>("");
  textColor = input<string | null | undefined>("");
  index = input(0);

  @ViewChild("modalEvent") modalEvent!: TemplateRef<any>;

  readonly postTypes = PostMediaType;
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
    if (!this.setPost() || !this.isUnLock()) {
      this.dialog.open(this.modalEvent, {
        width: this.isMobile ? "343px" : "505px",
        height: this.isMobile ? "251px" : "320px",
        panelClass: "full-screen-modal",
      });
      return;
    }

    const postTypeName = this.setPost()?.postType?.name;
    const adsUrl = this.setPost()?.postDetail?.adsUrl;

    if (postTypeName === PostMediaType.video || postTypeName === PostMediaType.audio) {
      const slugParts = this.setPost()!.slug.split("/");
      this.router.navigate(["/home", slugParts[0], slugParts[1], slugParts[2]]);
    } else if (postTypeName === PostMediaType.blog) {
      this.router.navigate(["/home/post", this.setPost()!.id]);
    } else if (postTypeName === PostMediaType.ads && adsUrl) {
      window.open(adsUrl, "_blank");
    } else {
      this.router.navigateByUrl("home");
    }
  }

  getImg(url: string): string {
    return `${this.urlMedia}${url}`;
  }

  isUnLock(): boolean {
    return this.authService.isUnLock(this.setPost()!);
  }

  extractAndRoundTime(value: string | undefined | null): string {
    if (!value) return "0 min";
    const match = value.match(/^([\d.]+)([a-zA-Z]+)$/);
    return match ? `${Math.floor(parseFloat(match[1]))} ${match[2]}` : "0 min";
  }

  limitText(text: string, type: string): string {
    const limit = type === "video" ? 48 : type === "audio" ? 35 : 54;
    if (!text) return "";
    return text.length > limit ? text.substring(0, limit - 3) + "..." : text;
  }
}
