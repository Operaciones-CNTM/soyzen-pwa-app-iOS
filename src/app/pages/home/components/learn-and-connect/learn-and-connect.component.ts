import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { LearnConnectCategory } from './learn-connect-category.model';
import { LearnAndConnectService } from './learn-and-connect.service';

@Component({
  selector: 'app-learn-and-connect',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './learn-and-connect.component.html',
  styleUrls: ['./learn-and-connect.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearnAndConnectComponent implements OnInit {
  private readonly learnAndConnectService = inject(LearnAndConnectService);
  private readonly router = inject(Router);

  readonly items = signal<LearnConnectCategory[]>([]);
  readonly loading = signal(true);

  readonly shouldShow = computed(
    () => !this.loading() && this.items().length > 0,
  );

  ngOnInit(): void {
    this.learnAndConnectService.getForHome().subscribe({
      next: (data) => {
        this.items.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('[learn-and-connect] home fetch failed', err);
        this.items.set([]);
        this.loading.set(false);
      },
    });
  }

  openCategory(item: LearnConnectCategory): void {
    if (!item?.slug) {
      return;
    }
    void this.router.navigate(['/home/section', item.slug], {
      state: { categoryName: item.name },
    });
  }
}
