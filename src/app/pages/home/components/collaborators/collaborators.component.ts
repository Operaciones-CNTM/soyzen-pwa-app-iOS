import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  inject,
  Input,
  OnInit,
  signal,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { RouterModule } from "@angular/router";
import { SectionPost } from "@interfaces/section_post";
import { environment } from "../../../../../environments/environment";
import { BannerComponent } from "../../banner/banner.component";
import { UtilsService } from "@shared/utils/utils.service";

@Component({
  selector: "app-collaborators",
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule, BannerComponent],
  templateUrl: "./collaborators.component.html",
  styleUrls: [
    "./collaborators.component.scss",
    "./collaborators-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CollaboratorsComponent implements OnInit {
  @Input({ required: true }) set setSection(section: SectionPost) {
    this.section.set(section);
  }

  private readonly utilsService = inject(UtilsService);

  public section = signal<SectionPost | null>(null);
  private urlMedia = environment.urlMedia;
  isMobile = signal<boolean>(false);

  ngOnInit() {
    this.onResize();
  }

  @HostListener("window:resize")
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  getImg(url: string) {
    return `${this.urlMedia}${url}`;
  }
}
