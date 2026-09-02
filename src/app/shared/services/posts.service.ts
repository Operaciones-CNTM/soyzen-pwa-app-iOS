import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Post } from '@interfaces/post';

@Injectable({
  providedIn: 'root'
})
export class PostService {
  
  // Signals para almacenar datos
  public categories = signal<any[]>([]);
  public posts = signal<any>({ data: [], meta: {} });

  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  /**
   * Carga posts por tipo (Resource, etc.)
   */
  loadPostsByType(type: string, limit: number = 10, order: string = 'asc', callback?: () => void): void {
    // Agregar page=1 para consistencia con loadPostsByCategories
    this.http.get(`${this.apiUrl}/posts/resources/all?filter.postType.name=$eq:Resource&limit=${limit}&order=${order}&page=1`)
      .subscribe({
        next: (response: any) => {
          this.posts.set(response);
          if (callback) callback();
        },
        error: (error) => {
          console.error('Error loading posts by type:', error);
          if (callback) callback();
        }
      });
  }

  /**
   * Últimos recursos (Resource) sin mutar el signal compartido de /recursos.
   * Default sort API: id DESC → más recientes primero.
   */
  getRecentResources(limit: number = 3): Observable<Post[]> {
    const url =
      `${this.apiUrl}/posts/resources/all` +
      `?filter.postType.name=$eq:Resource&limit=${limit}&page=1`;
    return this.http.get<{ data?: Post[] }>(url).pipe(
      map((response) => (response?.data ?? []).slice(0, limit)),
      catchError((error) => {
        console.error('Error loading recent resources:', error);
        return of([]);
      }),
    );
  }

  /**
   * Carga posts por categorías y subcategorías
   */
  loadPostsByCategories(
    type: string, 
    categories: string[] | null, 
    subcategories: string[] | null, 
    limit: number = 10, 
    order: string = 'asc',
    page: number = 1,
    callback?: () => void
  ): void {
    let url = `${this.apiUrl}/posts/resources/all?filter.postType.name=$eq:Resource&limit=${limit}&order=${order}&page=${page}`;
    
    // Formato para categorías: filter.category.slug.name=$in:categoria1,categoria2
    if (categories && categories.length > 0) {
      url += `&filter.category.slug=$in:${categories.join(',')}`;
    }
    
    // Formato para subcategorías: filter.subcategory.slug.name=$in:subcategoria1,subcategoria2
    if (subcategories && subcategories.length > 0) {
      url += `&filter.subcategory.slug=$in:${subcategories.join(',')}`;
    }

    this.http.get(url).subscribe({
      next: (response: any) => {
        this.posts.set(response);
        if (callback) callback();
      },
      error: (error) => {
        console.error('❌ Error loading posts by categories:', error);
        if (callback) callback();
      }
    });
  }

  /**
   * Carga categorías de posts
   */
  loadCategoryPost(callback?: () => void, device?: string): void {
    this.http.get(`${this.apiUrl}/posts/resource/categories`).subscribe({
      next: (response: any) => {
        this.categories.set(response);
        if (callback) callback();
      },
      error: (error) => {
        console.error('Error loading categories:', error);
        if (callback) callback();
      }
    });
  }

  /**
   * Obtiene un post por slug
   */
  getPostBySlug(slug: string): Observable<any> {
    // return this.http.get(`${this.apiUrl}/posts/slug/${slug}`);

    const encodedId = encodeURIComponent(slug);
    const response = this.http.get<any>(`${this.apiUrl}/posts/slug/${encodedId}`).pipe(
    );

    return response;
  }
} 