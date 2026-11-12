import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { PostMediaType } from '@interfaces/post';
import { SkipAutoTranslateDirective } from '@shared/directives/skip-auto-translate.directive';
import { Roles } from '@shared/services/auth.service';
import { ExplorarPostItem, ExplorarService } from '../../services/explorar.service';

const TITLE_MAX_LENGTH = 35;

@Component({
  selector: 'app-explorar-card',
  standalone: true,
  imports: [CommonModule, SkipAutoTranslateDirective],
  templateUrl: './explorar-card.component.html',
  styleUrl: './explorar-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExplorarCardComponent {
  private readonly explorarService = inject(ExplorarService);

  readonly post = input.required<ExplorarPostItem>();
  readonly layout = input<'grid' | 'list'>('grid');
  readonly open = output<ExplorarPostItem>();

  readonly displayTitle = computed(() => this.truncateTitle(this.post().title));
  readonly imageUrl = computed(() =>
    this.explorarService.getMediaUrl(this.post().thumbnail),
  );
  readonly isLocked = computed(() => !this.isUnlocked(this.post()));
  readonly hasDuration = computed(() => this.hasValidDuration(this.post().duration));
  readonly durationLabel = computed(() => this.formatDuration(this.post().duration));
  readonly typeLabel = computed(() => this.formatType(this.post().postType));
  readonly isPlayable = computed(() => {
    const type = String(this.post().postType).toLowerCase();
    return type === PostMediaType.video || type === PostMediaType.audio;
  });

  onOpen(): void {
    this.open.emit(this.post());
  }

  private truncateTitle(title: string): string {
    if (!title) {
      return '';
    }
    if (title.length <= TITLE_MAX_LENGTH) {
      return title;
    }
    return `${title.substring(0, TITLE_MAX_LENGTH - 3)}...`;
  }

  private isUnlocked(item: ExplorarPostItem): boolean {
    const rol = localStorage.getItem('role');
    const tier = item.tier;
    return (
      tier === Roles.GUEST ||
      (tier === Roles.REGISTER && rol !== Roles.GUEST) ||
      (tier === Roles.SUBSCRIBE && rol === Roles.SUBSCRIBE)
    );
  }

  private hasValidDuration(duration: string | null | undefined): boolean {
    if (!duration) {
      return false;
    }
    const normalized = duration.trim().toLowerCase();
    return (
      normalized !== '' &&
      normalized !== '0' &&
      normalized !== '0min' &&
      normalized !== '0 min' &&
      normalized !== '0sec' &&
      normalized !== '0 sec'
    );
  }

  private formatDuration(duration: string | null | undefined): string {
    if (!duration) {
      return '';
    }
    const match = duration.match(/^([\d.]+)\s*([a-zA-Z]+)$/);
    if (!match) {
      return duration;
    }
    const value = Math.floor(parseFloat(match[1]));
    const unit = match[2].toLowerCase().startsWith('sec')
      ? 'sec'
      : match[2].toLowerCase().startsWith('h')
        ? 'h'
        : 'min';
    return `${value} ${unit}`;
  }

  private formatType(type: string | PostMediaType): string {
    const normalized = String(type || '').toLowerCase();
    if (normalized === PostMediaType.video) {
      return 'Video';
    }
    if (normalized === PostMediaType.audio) {
      return 'Audio';
    }
    if (normalized === PostMediaType.blog) {
      return 'Blog';
    }
    if (normalized === 'resource' || normalized === 'guia' || normalized === 'guía') {
      return 'Guía';
    }
    return normalized
      ? normalized.charAt(0).toUpperCase() + normalized.slice(1)
      : 'Blog';
  }
}
