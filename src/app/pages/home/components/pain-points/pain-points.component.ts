import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { RoleService } from '../../../../services/role.service';
import { Roles } from '@shared/services/auth.service';
import { PainPoint } from './pain-point.model';
import { PainPointsService } from './pain-points.service';

const MIN_HOME_CARDS = 2;

@Component({
  selector: 'app-pain-points',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './pain-points.component.html',
  styleUrls: ['./pain-points.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PainPointsComponent implements OnInit {
  private readonly painPointsService = inject(PainPointsService);
  private readonly roleService = inject(RoleService);
  private readonly router = inject(Router);

  readonly items = signal<PainPoint[]>([]);
  readonly isMobile = signal(false);
  readonly loading = signal(true);

  /** Sección visible solo para no suscritos y con mínimo 2 tarjetas. */
  readonly shouldShow = computed(() => {
    const role = this.roleService.roleSignal();
    return role !== Roles.SUBSCRIBE && this.items().length >= MIN_HOME_CARDS;
  });

  readonly hasCards = computed(() => this.items().length > 0);

  ngOnInit(): void {
    this.updateViewport();
    if (this.roleService.roleSignal() === Roles.SUBSCRIBE) {
      this.loading.set(false);
      return;
    }
    this.painPointsService.getForHome().subscribe({
      next: (data) => {
        this.items.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('[pain-points] home fetch failed', err);
        this.items.set([]);
        this.loading.set(false);
      },
    });
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateViewport();
  }

  resolveIcon(icon: string | null): string | null {
    return this.painPointsService.resolveIconUrl(icon);
  }

  isDarkCard(color: string): boolean {
    const hex = (color || '#f5efe4').replace('#', '');
    if (hex.length !== 6) {
      return false;
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance < 0.45;
  }

  openPainPoint(item: PainPoint): void {
    void this.router.navigate(['/home/pain-point', item.slug], {
      state: { painPointName: item.name },
    });
  }

  private updateViewport(): void {
    this.isMobile.set(window.innerWidth < 768);
  }
}
