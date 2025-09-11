export interface CountryOption {
  code: string;
  name: string;
  flag: string;
  prefix: string;
  value: string;
}

export const COUNTRIES: CountryOption[] = [
  {
    code: 'VE',
    name: 'Venezuela',
    flag: '/assets/images/bandera_venezuela.svg',
    prefix: '+58',
    value: 'venezuela'
  },
  {
    code: 'PE',
    name: 'Perú',
    flag: '/assets/images/bandera_peru.svg',
    prefix: '+51',
    value: 'peru'
  }
];

export const COUNTRIES_BY_VALUE = COUNTRIES.reduce((acc, country) => {
  acc[country.value] = country;
  return acc;
}, {} as Record<string, CountryOption>);
