import { DefaultUrlSerializer, UrlTree } from '@angular/router';

/**
 * S3/CloudFront redirige deep links a trailing slash (301 → .../).
 * Ese segmento vacío hace fallar rutas como
 * `home/:category/:subCategory/:slug` y caen al wildcard → /404.
 */
export class TrailingSlashUrlSerializer extends DefaultUrlSerializer {
  override parse(url: string): UrlTree {
    return super.parse(this.stripTrailingSlash(url));
  }

  override serialize(tree: UrlTree): string {
    return this.stripTrailingSlash(super.serialize(tree));
  }

  private stripTrailingSlash(url: string): string {
    if (!url || url === '/') {
      return url;
    }

    const hashIndex = url.indexOf('#');
    const hash = hashIndex >= 0 ? url.slice(hashIndex) : '';
    const withoutHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url;

    const queryIndex = withoutHash.indexOf('?');
    const query = queryIndex >= 0 ? withoutHash.slice(queryIndex) : '';
    const pathname = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;

    const cleanPath =
      pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

    return `${cleanPath}${query}${hash}`;
  }
}
