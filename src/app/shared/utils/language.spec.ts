import { sameBaseLanguage } from './language';

describe('sameBaseLanguage', () => {
  it('identifica la misma base BCP-47 de forma insensible a mayúsculas/minúsculas', () => {
    expect(sameBaseLanguage('es', 'es')).toBeTrue();
    expect(sameBaseLanguage('es', 'es-419')).toBeTrue();
    expect(sameBaseLanguage('es_419', 'es')).toBeTrue();
    expect(sameBaseLanguage('es', 'es_419')).toBeTrue();
    expect(sameBaseLanguage('es-419', 'ES')).toBeTrue();
    expect(sameBaseLanguage('ES', 'es-ES')).toBeTrue();
    expect(sameBaseLanguage('en-US', 'en-GB')).toBeTrue();
    expect(sameBaseLanguage('en', 'en-US')).toBeTrue();
    expect(sameBaseLanguage('  es  ', 'es')).toBeTrue();
    expect(sameBaseLanguage('es', '  es-419  ')).toBeTrue();
  });

  it('retorna false para idiomas con distinta base', () => {
    expect(sameBaseLanguage('es', 'en')).toBeFalse();
    expect(sameBaseLanguage('es-419', 'en-US')).toBeFalse();
    expect(sameBaseLanguage('fr', 'de')).toBeFalse();
  });

  it('retorna false cuando alguno es null, undefined o cadena vacía', () => {
    expect(sameBaseLanguage(null, 'es')).toBeFalse();
    expect(sameBaseLanguage('es', null)).toBeFalse();
    expect(sameBaseLanguage(undefined, 'es')).toBeFalse();
    expect(sameBaseLanguage('es', undefined)).toBeFalse();
    expect(sameBaseLanguage('', '')).toBeFalse();
    expect(sameBaseLanguage('', 'es')).toBeFalse();
    expect(sameBaseLanguage('es', '')).toBeFalse();
    expect(sameBaseLanguage('   ', 'es')).toBeFalse();
    expect(sameBaseLanguage(null, null)).toBeFalse();
    expect(sameBaseLanguage(undefined, undefined)).toBeFalse();
    expect(sameBaseLanguage(null, undefined)).toBeFalse();
  });
});
