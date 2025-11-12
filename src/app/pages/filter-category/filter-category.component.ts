import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { FilterOption } from '@interfaces/filter_option.interface';
import { filter_options_data } from '../home/data/filter_options_data';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { Roles } from '@services/auth.service';
import { CardComponent } from '@shared/components/card/card.component';
import { WelcomeBannerComponent } from '../home/components/welcome-banner/welcome-banner.component';

@Component({
  selector: 'app-filter-category',
  standalone: true,
  imports: [
    CommonModule,
    MatChipsModule,
    MatIconModule,
    CardComponent,
    WelcomeBannerComponent
  ],
  templateUrl: './filter-category.component.html',
  styleUrl: './filter-category.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas:[CUSTOM_ELEMENTS_SCHEMA]

})
export default class FilterCategoryComponent {


  filter_options = signal<FilterOption[]>([]);
  public subscribe = localStorage.getItem('role') == Roles.SUBSCRIBE;

  constructor(){
    this.filter_options.set(filter_options_data);
  }

}
