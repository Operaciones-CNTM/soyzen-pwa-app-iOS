import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, BehaviorSubject } from 'rxjs';
import { map, catchError, tap, finalize, shareReplay } from 'rxjs/operators';

// Interface para la respuesta de CountriesNow API
export interface CountriesNowResponse {
  error: boolean;
  msg: string;
  data: CountriesNowCountry[];
}

export interface CountriesNowCountry {
  name: string;
  code: string; // ISO2 code
  dial_code: string;
}

// Interface unificada para uso en la aplicación
export interface Country {
  name: string;        // Nombre en español
  nameEN: string;      // Nombre en inglés
  phoneCode: string;   // Código telefónico con +
  flag: string;        // URL de la bandera
  iso2: string;        // Código ISO2
  iso3?: string;       // Código ISO3
  region?: string;     // Región geográfica
}

// Datos básicos de fallback
interface FallbackCountry {
  nameES: string;
  nameEN: string;
  phoneCode: string;
  iso2: string;
}

const FALLBACK_COUNTRIES: FallbackCountry[] = [
  { nameES: "Venezuela", nameEN: "Venezuela", phoneCode: "+58", iso2: "VE" },
  { nameES: "Perú", nameEN: "Peru", phoneCode: "+51", iso2: "PE" },
  { nameES: "Argentina", nameEN: "Argentina", phoneCode: "+54", iso2: "AR" },
  { nameES: "Brasil", nameEN: "Brazil", phoneCode: "+55", iso2: "BR" },
  { nameES: "Chile", nameEN: "Chile", phoneCode: "+56", iso2: "CL" },
  { nameES: "Colombia", nameEN: "Colombia", phoneCode: "+57", iso2: "CO" },
  { nameES: "Ecuador", nameEN: "Ecuador", phoneCode: "+593", iso2: "EC" },
  { nameES: "Estados Unidos", nameEN: "United States", phoneCode: "+1", iso2: "US" },
  { nameES: "España", nameEN: "Spain", phoneCode: "+34", iso2: "ES" },
  { nameES: "México", nameEN: "Mexico", phoneCode: "+52", iso2: "MX" }
];

@Injectable({
  providedIn: 'root'
})
export class CountriesService {
  private http = inject(HttpClient);
  private readonly COUNTRIES_NOW_API = 'https://countriesnow.space/api/v0.1/countries/codes';
  private countriesCache$ = new BehaviorSubject<Country[] | null>(null);
  private countriesRequest$: Observable<Country[]> | null = null;

  /**
   * Get all available countries from CountriesNow API
   */
  getCountries(): Observable<Country[]> {
    const cachedCountries = this.countriesCache$.value;
    if (cachedCountries) {
      return of(cachedCountries);
    }
    if (this.countriesRequest$) {
      return this.countriesRequest$;
    }

    this.countriesRequest$ = this.http.get<CountriesNowResponse>(this.COUNTRIES_NOW_API).pipe(
      map(response => this.transformCountriesData(response)),
      tap(countries => {
    
        this.countriesCache$.next(countries);
      }),
      catchError(error => {

        return this.getFallbackCountries().pipe(
          tap(countries => {
  
            this.countriesCache$.next(countries);
          })
        );
      }),
      finalize(() => {
        this.countriesRequest$ = null;
      }),
      shareReplay(1)
    );

    return this.countriesRequest$;
  }

  /**
   * Transform CountriesNow API response
   */
  private transformCountriesData(response: CountriesNowResponse): Country[] {
    if (!response || response.error || !response.data || !Array.isArray(response.data)) {

      return [];
    }

    return response.data
      .map(country => {
        try {
          // Validar que tenemos los datos mínimos necesarios
          if (!country.name || !country.code || !country.dial_code) {
            return null;
          }

          // Normalizar nombre de país
          const spanishName = this.getSpanishCountryName(country.name);

          return {
            name: spanishName,
            nameEN: country.name,
            phoneCode: country.dial_code,
            flag: this.getFlagUrl(country.code),
            iso2: country.code,
            iso3: country.code + 'X', // Placeholder para ISO3
            region: this.getRegionByCountry(country.code)
          };
        } catch (error) {

          return null;
        }
      })
      .filter(country => country !== null) // Filtrar países con errores
      .sort((a, b) => a!.name.localeCompare(b!.name, 'es')) as Country[];
  }

  /**
   * Get Spanish country name
   */
  private getSpanishCountryName(englishName: string): string {
    const translations: Record<string, string> = {
      'Afghanistan': 'Afganistán',
      'Albania': 'Albania',
      'Algeria': 'Argelia',
      'Argentina': 'Argentina',
      'Armenia': 'Armenia',
      'Australia': 'Australia',
      'Austria': 'Austria',
      'Azerbaijan': 'Azerbaiyán',
      'Bahrain': 'Bahréin',
      'Bangladesh': 'Bangladesh',
      'Belarus': 'Bielorrusia',
      'Belgium': 'Bélgica',
      'Belize': 'Belice',
      'Benin': 'Benín',
      'Bhutan': 'Bután',
      'Bolivia, Plurinational State of Bolivia': 'Bolivia',
      'Bosnia and Herzegovina': 'Bosnia y Herzegovina',
      'Botswana': 'Botsuana',
      'Brazil': 'Brasil',
      'Brunei': 'Brunei',
      'Bulgaria': 'Bulgaria',
      'Burkina Faso': 'Burkina Faso',
      'Burundi': 'Burundi',
      'Cambodia': 'Camboya',
      'Cameroon': 'Camerún',
      'Canada': 'Canadá',
      'Cape Verde': 'Cabo Verde',
      'Central African Republic': 'República Centroafricana',
      'Chad': 'Chad',
      'Chile': 'Chile',
      'China': 'China',
      'Colombia': 'Colombia',
      'Costa Rica': 'Costa Rica',
      'Croatia': 'Croacia',
      'Cyprus': 'Chipre',
      'Czech Republic': 'República Checa',
      'Democratic Republic of the Congo': 'República Democrática del Congo',
      'Denmark': 'Dinamarca',
      'Dominican Republic': 'República Dominicana',
      'Ecuador': 'Ecuador',
      'Egypt': 'Egipto',
      'El Salvador': 'El Salvador',
      'Estonia': 'Estonia',
      'Ethiopia': 'Etiopía',
      'Finland': 'Finlandia',
      'France': 'Francia',
      'Gabon': 'Gabón',
      'Gambia': 'Gambia',
      'Georgia': 'Georgia',
      'Germany': 'Alemania',
      'Ghana': 'Ghana',
      'Greece': 'Grecia',
      'Guatemala': 'Guatemala',
      'Guinea': 'Guinea',
      'Guyana': 'Guyana',
      'Haiti': 'Haití',
      'Honduras': 'Honduras',
      'Hungary': 'Hungría',
      'Iceland': 'Islandia',
      'India': 'India',
      'Indonesia': 'Indonesia',
      'Iran': 'Irán',
      'Iraq': 'Irak',
      'Ireland': 'Irlanda',
      'Israel': 'Israel',
      'Italy': 'Italia',
      'Jamaica': 'Jamaica',
      'Japan': 'Japón',
      'Jordan': 'Jordania',
      'Kazakhstan': 'Kazajistán',
      'Kenya': 'Kenia',
      'Kuwait': 'Kuwait',
      'Latvia': 'Letonia',
      'Lebanon': 'Líbano',
      'Lithuania': 'Lituania',
      'Luxembourg': 'Luxemburgo',
      'Madagascar': 'Madagascar',
      'Malaysia': 'Malasia',
      'Malta': 'Malta',
      'Mexico': 'México',
      'Morocco': 'Marruecos',
      'Nepal': 'Nepal',
      'Netherlands': 'Países Bajos',
      'New Zealand': 'Nueva Zelanda',
      'Nicaragua': 'Nicaragua',
      'Nigeria': 'Nigeria',
      'Norway': 'Noruega',
      'Pakistan': 'Pakistán',
      'Panama': 'Panamá',
      'Paraguay': 'Paraguay',
      'Peru': 'Perú',
      'Philippines': 'Filipinas',
      'Poland': 'Polonia',
      'Portugal': 'Portugal',
      'Qatar': 'Qatar',
      'Romania': 'Rumania',
      'Russia': 'Rusia',
      'Saudi Arabia': 'Arabia Saudí',
      'Singapore': 'Singapur',
      'Slovakia': 'Eslovaquia',
      'Slovenia': 'Eslovenia',
      'South Africa': 'Sudáfrica',
      'South Korea': 'Corea del Sur',
      'Spain': 'España',
      'Sri Lanka': 'Sri Lanka',
      'Sweden': 'Suecia',
      'Switzerland': 'Suiza',
      'Thailand': 'Tailandia',
      'Tunisia': 'Túnez',
      'Turkey': 'Turquía',
      'Ukraine': 'Ucrania',
      'United Arab Emirates': 'Emiratos Árabes Unidos',
      'United Kingdom': 'Reino Unido',
      'United States': 'Estados Unidos',
      'Uruguay': 'Uruguay',
      'Venezuela': 'Venezuela',
      'Venezuela, Bolivarian Republic of': 'Venezuela',
      'Vietnam': 'Vietnam',
      'Russian Federation': 'Rusia',
      'Korea, Republic of': 'Corea del Sur',
      'Korea, Democratic People\'s Republic of': 'Corea del Norte',
      'Iran, Islamic Republic of': 'Irán',
      'Syrian Arab Republic': 'Siria',
      'Tanzania, United Republic of': 'Tanzania',
      'Congo, Democratic Republic of the': 'República Democrática del Congo',
      'Congo': 'República del Congo',
      'Macedonia, the former Yugoslav Republic of': 'Macedonia del Norte',
      'Moldova, Republic of': 'Moldavia'
    };

    return translations[englishName] || englishName;
  }

  /**
   * Simple fallback using basic country data
   */
  private getFallbackCountries(): Observable<Country[]> {
    return of(FALLBACK_COUNTRIES.map(country => ({
      name: country.nameES,
      nameEN: country.nameEN,
      phoneCode: country.phoneCode,
      flag: this.getFlagUrl(country.iso2),
      iso2: country.iso2,
      region: this.getRegionByCountry(country.iso2)
    })));
  }

  /**
   * Get region by country code
   */
  private getRegionByCountry(iso2: string): string {
    const regions: Record<string, string> = {
      'VE': 'Americas', 'PE': 'Americas', 'AR': 'Americas', 'BR': 'Americas',
      'CL': 'Americas', 'CO': 'Americas', 'EC': 'Americas', 'US': 'Americas',
      'MX': 'Americas', 'ES': 'Europe'
    };
    return regions[iso2] || 'Unknown';
  }

  // Essential utility methods
  getCountryByIso2(iso2: string): Observable<Country | undefined> {
    return this.getCountries().pipe(
      map(countries => countries.find(country => 
        country.iso2.toLowerCase() === iso2.toLowerCase()
      ))
    );
  }

  getCountryByPhoneCode(phoneCode: string): Observable<Country | undefined> {
    const normalizedCode = phoneCode.startsWith('+') ? phoneCode : `+${phoneCode}`;
    return this.getCountries().pipe(
      map(countries => countries.find(country => 
        country.phoneCode === normalizedCode
      ))
    );
  }

  searchCountries(searchTerm: string): Observable<Country[]> {
    if (!searchTerm.trim()) return this.getCountries();
    
    const searchTermLower = searchTerm.toLowerCase().trim();
    return this.getCountries().pipe(
      map(countries => countries.filter(country =>
        country.name.toLowerCase().includes(searchTermLower) ||
        country.nameEN.toLowerCase().includes(searchTermLower)
      ))
    );
  }

  getCountriesSorted(): Observable<Country[]> {
    return this.getCountries();
  }

  private getFlagUrl(iso2: string): string {
    return `https://flagcdn.com/${iso2.toLowerCase()}.svg`;
  }

  getFlagUrlByIso2(iso2: string): string {
    return this.getFlagUrl(iso2);
  }

  clearCache(): void {
    this.countriesCache$.next(null);
    this.countriesRequest$ = null;
  }

  getCountriesCount(): Observable<number> {
    return this.getCountries().pipe(map(countries => countries.length));
  }

  testApiEndpoints(): Observable<string> {
    const endpoints = ['https://countriesnow.space/api/v0.1/countries/codes'];
    return this.http.get(endpoints[0]).pipe(
      map(() => endpoints[0]),
      catchError(() => of('Fallback data'))
    );
  }
}
