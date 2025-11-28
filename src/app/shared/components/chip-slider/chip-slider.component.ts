import { Component, CUSTOM_ELEMENTS_SCHEMA, input, output, ChangeDetectionStrategy, AfterViewInit, viewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-chip-slider',
  standalone: true,
  imports: [CommonModule, MatChipsModule, MatIconModule],
  templateUrl: './chip-slider.component.html',
  styleUrl: './chip-slider.component.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChipSliderComponent implements AfterViewInit {
  items = input.required<any[]>();
  selectedId = input<number | null>(null);
  idPrefix = input<string>('chip');
  color = input<string | null | undefined>(undefined);
  hideUnselected = input<boolean>(false);
  containerClass = input<string>('');
  
  select = output<number>();
  remove = output<void>();

  swiperRef = viewChild<ElementRef>('swiper');

  ngAfterViewInit(): void {
    const swiperEl = this.swiperRef()?.nativeElement;
    if (swiperEl) {
      Object.assign(swiperEl, {
        injectStyles: [
          `.swiper-wrapper { display: flex; }`
        ],
      });
      swiperEl.initialize();
    }
  }

  onSelect(id: number) {
    this.select.emit(id);
  }

  onRemove(event: Event) {
    event.stopPropagation();
    this.remove.emit();
  }

  getChipStyle(itemId: number) {
    const selected = this.selectedId() === itemId;
    const color = this.color();

    if (!color) return {}; // Use default styles (Home)

    // Section Detail styles
    const borderColor = color;
    const bgColor = selected ? (color ? color : '#9180A0') : 'white';

    return {
      'outline': `1px solid ${borderColor} !important`,
      'background-color': `${bgColor} !important`
    };
  }

  getTextStyle(itemId: number) {
    const selected = this.selectedId() === itemId;
    const color = this.color();

    if (!color) return {}; // Use default styles

    return {
      color: selected ? 'white !important' : (color ? `${color} !important` : '#9180A0')
    };
  }

  getIconStyle(itemId: number) {
    const selected = this.selectedId() === itemId;
    const color = this.color();

    if (!color) return {};

    return {
      color: selected ? 'white !important' : `${color} !important`
    };
  }
}
