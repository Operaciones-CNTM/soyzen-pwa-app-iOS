import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, map } from "rxjs";
import { environment } from "../../../environments/environment";

interface DailyMotivation {
  phrase: {
    id: number;
    content: string;
  };
  image?: {
    id: number;
    imageUrl: string;
    description: string | null;
  };
  background?: {
    id: number;
    color: string;
  };
}

@Injectable({
  providedIn: "root",
})
export class DailyMotivationService {
  constructor(private http: HttpClient) {}

  getDailyMotivation(): Observable<DailyMotivation> {
    return this.http
      .get<DailyMotivation>(`${environment.apiUrl}/daily-motivation`)
      .pipe(
        map((response) => {
          if (response.image?.imageUrl) {
            return {
              ...response,
              image: {
                ...response.image,
                imageUrl: `${environment.urlMedia}${response.image.imageUrl}`,
              },
            };
          }

          return response;
        })
      );
  }
}
