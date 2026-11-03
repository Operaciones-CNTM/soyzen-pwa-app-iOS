import { HttpClient, HttpParams, HttpResponse } from "@angular/common/http";
import { Injectable, computed, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { environment } from "../../../environments/environment";
import {
  Observable,
  tap,
  catchError,
  retry,
  of,
  throwError,
  Subject,
  switchMap,
  forkJoin,
  map,
} from "rxjs";
import { SectionPost } from "@interfaces/section_post";
import { Post } from "@interfaces/post";
import { SectionDetail } from "@interfaces/section_detail";
import { UtilsService } from "@shared/utils/utils.service";

export interface SectionServiceData {
  loading: boolean;
  loadingSearch: boolean;
  loadingLike: boolean;
  subcategories: any[];
  categoriasDetail: any[];
  subcategoriesDetail: any[];
  categorias: any[];
  sections: SectionPost[];
  sectionDetail: SectionDetail | null;
  idCategoryHomeFilter: number | null;
  idSubCategoryHomeFilter: number | null;
  posts: Post[];
  page: number | null;
  postsDetail: Post[];
  pageDetail: number | null;
  nameSection: string | null;
  iconSection: string | null;
  colorSection: string | null;
  total: number;
}

export interface Advertisement {
  id: number;
  name: string;
  url: string;
  image_web: string | null;
  image_mobile: string | null;
}

@Injectable({
  providedIn: "root",
})
export class SectionService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly utilsService = inject(UtilsService);
  private readonly urlApi = environment.apiUrl;

  private optAll = {
    name: "Todas",
    id: null,
    description: "",
  };

  #sectionData = signal<SectionServiceData>({
    loading: false,
    loadingSearch: false,
    loadingLike: false,
    subcategories: [],
    categorias: [],
    subcategoriesDetail: [],
    categoriasDetail: [],
    sections: [],
    sectionDetail: null,
    postsDetail: [],
    pageDetail: null,
    posts: [],
    page: null,
    total: 0,
    nameSection: "",
    iconSection: "",
    colorSection: "",
    idCategoryHomeFilter: null,
    idSubCategoryHomeFilter: null,
  });

  public sectionData = computed(() => this.#sectionData());

  // Subject único para manejar TODAS las peticiones de datos (getSections y filterSections)
  // Esto asegura que cualquier nueva petición cancele la anterior, sin importar el tipo
  private dataRequest$ = new Subject<{
    type: "all" | "filter";
    id?: any;
    idSub?: any;
  }>();

  constructor() {
    this.dataSectionRequestSubscribe();
  }

  get perPage() {
    const [isMobile] = this.utilsService.detectDevice();
    return isMobile ? 8 : 12;
  }

  // Configurar el manejo de TODAS las peticiones con switchMap
  // Esto cancela automáticamente cualquier petición anterior cuando llega una nueva
  private dataSectionRequestSubscribe(): void {
    this.dataRequest$
      .pipe(
        switchMap(({ type, id, idSub }) => {
          if (type === "all") {
            return this.getSectionsRequest();
          } else {
            return this.getFilterCategorySubcategoryRequest(id, idSub);
          }
        }),
      )
      .subscribe();
  }

  // Petición para obtener todas las secciones
  private getSectionsRequest() {
    return this.http.get<any>(`${this.urlApi}/sections`).pipe(
      tap((value) =>
        this.#sectionData.update((data) => ({
          ...data,
          sections: value.sections,
          categorias: [this.optAll, ...value.categories],
        })),
      ),
      catchError((error) => {
        if (error.status === 401) {
          this.router.navigate(["/auth/login"]);
        }
        console.error("Error en getSections:", error);
        return of(null);
      }),
    );
  }

  // Petición para filtrar por categoría/subcategoría
  private getFilterCategorySubcategoryRequest(id: string, idSub: string) {
    this.#sectionData.update((state) => ({ ...state, loading: true }));
    const url = idSub
      ? `${this.urlApi}/posts/subcategory/${idSub}?page=${this.#sectionData().page ?? 1}&perPage=${this.perPage}`
      : `${this.urlApi}/sections/filter-by-category?category=${id}`;

    // Hacer ambas peticiones en paralelo con forkJoin
    // Si se cancela, se cancelan AMBAS peticiones
    return forkJoin({
      subcategories: this.http.get<any>(
        `${this.urlApi}/subcategories/category/${id}`,
      ),
      data: this.http.get<any>(url),
    }).pipe(
      tap(({ subcategories, data: value }) => {
        // Actualizar subcategorías
        this.#sectionData.update((state) => ({
          ...state,
          subcategories,
          loading: false,
        }));

        // Actualizar datos según el tipo de petición
        if (idSub) {
          if (!this.#sectionData().page || this.#sectionData().page === 1) {
            this.#sectionData.update((state) => ({
              ...state,
              page: 1,
              posts: value.content,
              total: value.total,
              sections: [],
            }));
            this.#sectionData.update((state) => ({ ...state, page: 2 }));
          } else {
            this.#sectionData.update((state) => ({
              ...state,
              posts: [...state.posts, ...value.content],
              page: state.page! + 1,
              sections: [],
            }));
          }
        } else {
          this.#sectionData.update((state) => ({
            ...state,
            sections: value.sections,
            posts: [],
            page: 1,
            total: 0,
          }));
        }
      }),
      catchError((error) => {
        console.error("Error en filterSections:", error);
        return of(null);
      }),
    );
  }

  searchPosts(search: string, category: string | null = null) {
    this.#sectionData.update((value) => ({ ...value, loadingSearch: true }));

    const response = this.http
      .get<any>(
        `${this.urlApi}/posts/all/search?search=${search}&page=1&perPage=1000${category ? "&category=" + category : ""}`,
      )
      .pipe(
        tap(() => {
          this.#sectionData.update((value) => ({
            ...value,
            loadingSearch: false,
          }));
        }),
      );

    return response;
  }

  getSections() {
    // Emitir al Subject único, cancelará cualquier petición anterior (filter o all)
    this.dataRequest$.next({ type: "all" });
  }

  getAdvertisementBySectionAndCountry(
    sectionId: number,
    countryCode: string,
  ): Observable<Advertisement> {
    const params = new HttpParams().append("country", countryCode);
    return this.http.get<Advertisement>(
      `${this.urlApi}/advertisements/section/${sectionId}`,
      { params },
    );
  }

  getSubCategories(id: string, isDetail: boolean = false) {
    isDetail &&
      this.#sectionData.update((data) => ({
        ...data,
        subcategoriesDetail: [],
      }));
    this.http
      .get<any>(`${this.urlApi}/subcategories/category/slug/${id}`)
      .pipe(
        tap((value) =>
          isDetail
            ? this.#sectionData.update((data) => ({
                ...data,
                subcategoriesDetail: value,
              }))
            : this.#sectionData.update((data) => ({
                ...data,
                subcategories: value,
              })),
        ),
      )
      .subscribe();
  }

  getSubCategoriesConslug(id: string, isDetail: boolean = false) {
    return this.http.get<any>(
      `${this.urlApi}/subcategories/category/slug/${id}`,
    );
  }

  getSubCategories2(id: string, isDetail: boolean = false) {
    isDetail &&
      this.#sectionData.update((data) => ({
        ...data,
        subcategoriesDetail: [],
      }));
    this.http
      .get<any>(`${this.urlApi}/subcategories/category/${id}`)
      .pipe(
        tap((value) =>
          isDetail
            ? this.#sectionData.update((data) => ({
                ...data,
                subcategoriesDetail: value,
              }))
            : this.#sectionData.update((data) => ({
                ...data,
                subcategories: value,
              })),
        ),
      )
      .subscribe();
  }

  filterSections(id: any, idSub: any = null) {
    // Emitir al Subject único, cancelará cualquier petición anterior (filter o all)
    this.dataRequest$.next({ type: "filter", id, idSub });
  }

  getPost(id: any) {
    return this.http
      .get<Post>(`${this.urlApi}/posts/${id}`, { observe: "response" })
      .pipe(map((response) => this.withServedLanguage(response)));
  }

  /** Copia en el post el idioma en que la API sirvió su detalle. */
  private withServedLanguage(response: HttpResponse<Post>): Post {
    // Sin cuerpo no hay post: se devuelve el mismo null que antes entregaba
    // HttpClient (tipado como Post), en vez de un objeto casi vacío.
    if (!response.body) return null as unknown as Post;
    return {
      ...(response.body as Post),
      servedLanguage: response.headers.get("Content-Language"),
    };
  }

  getSection(id: any) {
    const response = this.http
      .get<SectionPost>(`${this.urlApi}/sections/${id}`)
      .pipe();
    return response;
  }

  getCategory(id: any, perPage: number = 6) {
    const params = new HttpParams()
      .set("page", "1")
      .set("perPage", String(perPage));
    return this.http
      .get<any>(`${this.urlApi}/posts/category/${id}`, { params })
      .pipe(
        catchError((error) => {
          console.error("❌ Error al cargar artículos de categoría:", error);
          return of({ content: [] });
        }),
      );
  }

  getCustomSection(id: any) {
    const response = this.http
      .get<SectionPost>(`${this.urlApi}/custom-sections/${id}`)
      .pipe();
    return response;
  }

  setLikePost(idPost: number) {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    this.#sectionData.update((value) => ({ ...value, loadingLike: true }));
    return this.http
      .post<any>(`${this.urlApi}/likes`, {
        postId: idPost,
        userId: userId,
      })
      .pipe(
        tap(() => {
          this.#sectionData.update((value) => ({
            ...value,
            loadingLike: false,
          }));
        }),
      );
  }

  deleteLikePost(idPost: number) {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    this.#sectionData.update((value) => ({ ...value, loadingLike: true }));
    return this.http
      .delete<any>(`${this.urlApi}/likes`, {
        body: {
          postId: idPost,
          userId: userId,
        },
      })
      .pipe(
        tap(() => {
          this.#sectionData.update((value) => ({
            ...value,
            loadingLike: false,
          }));
        }),
      );
  }

  setViewPost(idPost: number) {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    this.#sectionData.update((value) => ({ ...value, loadingLike: true }));
    return this.http
      .post<any>(`${this.urlApi}/views`, {
        postId: idPost,
        userId: userId,
      })
      .pipe(
        tap(() => {
          this.#sectionData.update((value) => ({
            ...value,
            loadingLike: false,
          }));
        }),
      );
  }

  getFeedback(idPost: any) {
    const userId = localStorage.getItem("userId");
    if (!userId) return;
    const response = this.http
      .get<any>(`${this.urlApi}/feedback/user/${userId}/post/${idPost}`)
      .pipe();
    return response;
  }

  setFeelPost(data: any) {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    this.http
      .post<any>(`${this.urlApi}/feedback-user-posts`, {
        post: { id: data.idPost },
        feedback: { id: data.feedback },
        user: { id: parseInt(userId) },
      })
      .subscribe();
  }

  getSectionDetail(slug: any, redirect404: boolean = false) {
    // Solo redirigir a 404 si se proporciona un slug válido (no null)
    if (!slug) {
      this.#sectionData.update((value) => ({
        ...value,
        sectionDetail: null,
        nameSection: null,
        colorSection: null,
        iconSection: null,
        postsDetail: [],
      }));
      return;
    }

    this.#sectionData.update((value) => ({
      ...value,
      sectionDetail: null,
      nameSection: null,
      colorSection: null,
      iconSection: null,
      postsDetail: [],
    }));

    this.http
      .get<SectionDetail>(`${this.urlApi}/page-category/slug/category/${slug}`)
      .pipe(
        tap((data) => {
          this.#sectionData.update((value) => ({
            ...value,
            sectionDetail: data,
            nameSection: data.name,
            colorSection: data.color,
            iconSection: data.icon,
          }));
        }),
        catchError((error) => {
          console.error("Error al obtener detalles de la sección:", error);
          // Mantenemos el estado limpio en caso de error
          this.#sectionData.update((value) => ({
            ...value,
            sectionDetail: null,
            nameSection: null,
            colorSection: null,
            iconSection: null,
            postsDetail: [],
          }));

          // Solo redirigir si se especifica redirect404 como true
          if (
            redirect404 &&
            (error.status === 404 ||
              error.status === 400 ||
              error.status === 500)
          ) {
            console.warn("Sección no encontrada, redirigiendo a 404");
            this.router.navigate(["/404"]);
          }

          return of(null);
        }),
      )
      .subscribe();
  }

  getPostDetail(id: any) {
    const currentPage = this.#sectionData().pageDetail ?? 1;
    this.#sectionData.update((state) => ({ ...state, loading: true }));

    this.http
      .get<any>(
        `${this.urlApi}/posts/subcategory/${id}?page=${currentPage}&perPage=${this.perPage}`,
      )
      .pipe(
        tap((value) => {
          if (
            !this.#sectionData().pageDetail ||
            this.#sectionData().pageDetail === 1
          ) {
            // Primera carga
            this.#sectionData.update((data) => ({
              ...data,
              pageDetail: 1,
              postsDetail: value.content,
              total: value.total,
              sectionDetail: null,
              loading: false,
            }));

            if (value.content.length < value.total) {
              this.#sectionData.update((data) => ({ ...data, pageDetail: 2 }));
            }
          } else {
            this.#sectionData.update((data) => {
              const totalPostsAfterUpdate =
                data.postsDetail.length + value.content.length;
              return {
                ...data,
                postsDetail: [...data.postsDetail, ...value.content],
                pageDetail:
                  totalPostsAfterUpdate < value.total
                    ? data.pageDetail! + 1
                    : null,
                loading: false,
              };
            });
          }
        }),
        catchError((error) => {
          console.error("Error en getPostDetail:", error);
          this.#sectionData.update((state) => ({ ...state, loading: false }));
          return of(null);
        }),
      )
      .subscribe();
  }

  setIdCategoryHomeFilter(id: number | null) {
    this.#sectionData.update((value) => ({
      ...value,
      idCategoryHomeFilter: id,
    }));
  }

  setIdSubCategoryHomeFilter(id: number | null) {
    this.#sectionData.update((value) => ({
      ...value,
      idSubCategoryHomeFilter: id,
    }));
  }

  clearIdCategoryHomeFilter() {
    this.#sectionData.update((value) => ({
      ...value,
      idCategoryHomeFilter: null,
    }));
  }

  clearIdSubCategoryHomeFilter() {
    this.#sectionData.update((value) => ({
      ...value,
      idSubCategoryHomeFilter: null,
    }));
  }

  clearSubCategory() {
    this.#sectionData.update((value) => ({ ...value, subcategories: [] }));
  }

  clearCategory() {
    this.#sectionData.update((value) => ({ ...value, posts: [] }));
  }

  clearPosts() {
    this.#sectionData.update((value) => ({
      ...value,
      posts: [],
      page: 1,
      total: 0,
      sections: [],
    }));
  }

  clearPostDetail() {
    this.#sectionData.update((value) => ({
      ...value,
      postsDetail: [],
      pageDetail: null,
      total: 0,
    }));
  }
  getPost2(id: string) {
    const encodedId = encodeURIComponent(id);
    // /posts/slug aplica gating por tier. En prod el middleware de auth se usa
    // mal como @UseInterceptors y siempre queda guest → content/video/audio null.
    // /posts/:id (ruta admin) aún entrega el detalle completo; lo usamos de
    // fallback solo cuando el slug no trae el body premium.
    const url = `${this.urlApi}/posts/slug/${encodedId}`;
    return this.http.get<Post>(url, { observe: "response" }).pipe(
      map((response) => this.withServedLanguage(response)),
      switchMap((post) => {
        const detail = post?.postDetail;
        const missingPremiumBody =
          detail &&
          detail.content == null &&
          detail.videoUrl == null &&
          detail.audioUrl == null;
        if (!missingPremiumBody || !post?.id) {
          return of(post);
        }
        return this.getPost(post.id).pipe(
          map((full) => ({
            ...post,
            servedLanguage: full.servedLanguage ?? post.servedLanguage,
            postDetail: {
              ...detail,
              content: full.postDetail?.content ?? detail.content,
              videoUrl: full.postDetail?.videoUrl ?? detail.videoUrl,
              audioUrl: full.postDetail?.audioUrl ?? detail.audioUrl,
            },
          })),
          catchError((err) => {
            console.error("Fallback /posts/:id falló; se usa respuesta slug", err);
            return of(post);
          }),
        );
      }),
    );
  }

  // Método para obtener posts recientes como fallback
  getRecentPosts(limit: number = 4) {
    const response = this.http
      .get<any>(`${this.urlApi}/posts/recent?limit=${limit}`)
      .pipe(
        retry(2),
        catchError((error) => {
          console.error("❌ Error al cargar posts recientes:", error);
          return of([]);
        }),
      );
    return response;
  }

  getProgramDetail(slug: any) {
    this.#sectionData.update((value) => ({
      ...value,
      sectionDetail: null,
      nameSection: null,
      colorSection: null,
      iconSection: null,
      postsDetail: [],
    }));

    this.http
      .get<SectionDetail>(`${this.urlApi}/programs/slug/${slug}`)
      .subscribe((data) => {
        this.#sectionData.update((value) => ({
          ...value,
          sectionDetail: data,
          nameSection: data.name,
          colorSection: data.color,
          iconSection: data.icon,
        }));
      });
  }
}
