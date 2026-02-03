import { Injectable } from "@angular/core";
import { ConfigGlobalDto } from "@shared/interfaces/config-global.interface";
import {
  LocationData,
  LocationService,
} from "@shared/services/location.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { Observable, switchMap, map } from "rxjs";

export interface InitialData {
  country: LocationData;
  config: ConfigGlobalDto | null;
}

@Injectable({
  providedIn: "root",
})
export class AppConfigService {
  constructor(
    private readonly locationService: LocationService,
    private readonly tryAndBuyService: TryAndBuyService
  ) {}

  loadInitialData(): Observable<InitialData> {
    return this.locationService.checkLocation().pipe(
      switchMap((country: LocationData) =>
        this.tryAndBuyService.getTryAndBuyConfig().pipe(
          map((config: ConfigGlobalDto | null) => {
            return { country, config };
          })
        )
      )
    );
  }
}
