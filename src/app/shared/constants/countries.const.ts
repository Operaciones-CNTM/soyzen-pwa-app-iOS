export interface CountryOption {
  code: string;
  name: string;
  flag: string;
  prefix: string;
  prefixNumber: string;
  value: string;
}

export const VENEZUELA: CountryOption = {
  code: "VE",
  name: "Venezuela",
  flag: "/assets/images/bandera_venezuela.svg",
  prefix: "+58",
  prefixNumber: "58",
  value: "venezuela",
};

export const PERU: CountryOption = {
  code: "PE",
  name: "Perú",
  flag: "/assets/images/bandera_peru.svg",
  prefix: "+51",
  prefixNumber: "51",
  value: "peru",
};

export const COUNTRIES: CountryOption[] = [VENEZUELA, PERU];

export const COUNTRIES_BY_VALUE = COUNTRIES.reduce((acc, country) => {
  acc[country.value] = country;
  return acc;
}, {} as Record<string, CountryOption>);
