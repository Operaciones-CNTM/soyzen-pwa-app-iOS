import { Injectable } from "@angular/core";
import { MatSnackBar } from "@angular/material/snack-bar";
import { SLOGAN } from "@shared/constants/general.const";
import { DEFAULT_BACKGROUND } from "../pages/home/banner/banner.component";
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
// Interfaz para los datos de la imagen
export interface ImageData {
  quote: string;
  backgroundImage?: string;
  background?: string;
  author?: string;
}

const WIDTH = 1080;
const HEIGHT = 1920;

@Injectable({
  providedIn: "root",
})
export class ImageGeneratorService {
  // Estilos para las fuentes locales
  private readonly fontStyles = `
    @font-face {
      font-family: 'Helvetica Neue';
      src: url('/assets/font/helvetica/Helvetica.woff') format('woff');
      font-weight: normal;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'Helvetica Neue';
      src: url('/assets/font/helvetica/Helvetica.woff') format('woff');
      font-weight: bold;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'Helvetica Neue';
      src: url('/assets/font/helvetica/Helvetica.woff') format('woff');
      font-weight: normal;
      font-style: italic;
      font-display: swap;
    }
    @font-face {
      font-family: "Noto Sans";
      src: url("/assets/font/NotoSans-Thin.ttf") format("truetype");
      font-weight: 100;
    }

    @font-face {
      font-family: "Noto Sans";
      src: url("/assets/font/NotoSans-Light.ttf") format("truetype");
      font-weight: 300;
    }

    @font-face {
      font-family: "Noto Sans";
      src: url("/assets/font/NotoSans-Regular.ttf") format("truetype");
      font-weight: 400;
    }

    @font-face {
      font-family: "Noto Sans";
      src: url("/assets/font/NotoSans-Medium.ttf") format("truetype");
      font-weight: 500;
    }

    @font-face {
      font-family: "Noto Sans";
      src: url("/assets/font/NotoSans-Bold.ttf") format("truetype");
      font-weight: 700;
    }
  `;

  constructor(private snackBar: MatSnackBar) {}

  /**
   * Crea y comparte una imagen para Instagram
   */
  async createAndDownload(imageData: ImageData) {
    try {
      this.snackBar.open("Preparando imagen", "", {
        duration: 2000,
        verticalPosition: "bottom",
        horizontalPosition: "center",
        panelClass: ["mobile-snackbar", "bottom-snackbar"],
      });

      let dataUrl = "";

      if (imageData.background) {
        dataUrl = await this.generateImageWithBackground(imageData);
      } /*else if (imageData.backgroundImage) {
        dataUrl = await this.generateImage(imageData);
      }*/ else {
        imageData.background = DEFAULT_BACKGROUND;
        dataUrl = await this.generateImageWithBackground(imageData);
      }

      await this.shareImage(
        dataUrl,
        `soyzen-${Date.now()}.png`,
        "¡He creado esta imagen inspiradora con SoyZen!"
      );
    } catch (error) {
      console.error("Error al crear o compartir imagen:", error);

      // Mostrar mensaje de error específico según el tipo de error
      let errorMessage = "No se pudo crear la imagen para compartir";

      if (error instanceof Error) {
        if (
          error.message.includes("no soporta") ||
          error.message.includes("no permite")
        ) {
          errorMessage = error.message;
        } else if (error.name === "NotAllowedError") {
          errorMessage =
            "Para compartir, debes hacer clic directamente en el botón de compartir";
        }
      }

      this.snackBar.open(errorMessage, "OK", {
        duration: 3000,
        verticalPosition: "bottom",
        horizontalPosition: "center",
        panelClass: ["mobile-snackbar", "bottom-snackbar"],
        viewContainerRef: undefined, // Forzar que se muestre en el contenedor raíz
      });
    }
  }

  /**
   * Genera una imagen a partir de los datos proporcionados
   */
  async generateImage(data: ImageData): Promise<string> {
    // Determinar si necesitamos usar el método de respaldo (Canvas)
    const shouldUseFallback = this.shouldUseFallbackMethod(
      data.backgroundImage ?? ""
    );

    if (shouldUseFallback) {
      return this.generateFallbackImage(data);
    }

    try {
      return await this.generateWithHtmlToImage(data);
    } catch (error) {
      console.error("Error al generar con html-to-image:", error);
      return this.generateFallbackImage(data);
    }
  }

  /**
   * Genera una imagen con un fondo de color sólido (más rápido y simple)
   * @param data Datos para generar la imagen
   * @returns Promise con la URL de datos de la imagen generada
   */
  async generateImageWithBackground(data: ImageData): Promise<string> {
    // Crear y añadir contenedor al DOM
    const container = this.createImageContainerWithSolidBackground(
      data,
      WIDTH,
      HEIGHT
    );
    document.body.appendChild(container);

    try {
      // Esperar a que se carguen las fuentes
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Generar imagen
      const htmlToImage = await import("html-to-image");
      const targetElement = container.querySelector(
        ".soyzen-image-container"
      ) as HTMLElement;

      if (!targetElement) {
        throw new Error("No se encontró el elemento contenedor");
      }

      const imageUrl = await htmlToImage.toPng(targetElement, {
        width: WIDTH,
        height: HEIGHT,
        cacheBust: true,
        pixelRatio: 1,
        quality: 1.0,
        skipFonts: false,
        fontEmbedCSS: this.fontStyles,
      });

      return imageUrl;
    } finally {
      // Limpiar el DOM siempre
      document.body.removeChild(container);
    }
  }

  /**
   * Determina si se debe usar el método de respaldo
   */
  private shouldUseFallbackMethod(backgroundImage: string): boolean {
    if (!backgroundImage || !backgroundImage.startsWith("http")) {
      return false;
    }

    const isLocalhost = backgroundImage.includes(window.location.hostname);
    const isSoyzenDomain =
      backgroundImage.includes("soyzen.com") ||
      backgroundImage.includes("dev-media.soyzen.com");

    // Solo usar fallback para imágenes externas que NO sean de soyzen
    return !isLocalhost && !isSoyzenDomain;
  }

  /**
   * Genera la imagen usando html-to-image
   */
  private async generateWithHtmlToImage(data: ImageData): Promise<string> {
    // Crear y añadir contenedor al DOM
    const container = this.createImageContainerHD(data, WIDTH, HEIGHT);
    document.body.appendChild(container);

    try {
      // Precargar imágenes
      await this.preloadImages(data.backgroundImage);

      // Esperar a que se carguen las fuentes
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Generar imagen
      const htmlToImage = await import("html-to-image");
      const targetElement = container.querySelector(
        ".soyzen-image-container"
      ) as HTMLElement;

      if (!targetElement) {
        throw new Error("No se encontró el elemento contenedor");
      }

      const imageUrl = await htmlToImage.toPng(targetElement, {
        width: WIDTH,
        height: HEIGHT,
        cacheBust: true,
        pixelRatio: 1,
        quality: 1.0,
        skipFonts: false,
        fontEmbedCSS: this.fontStyles, // Usar solo las fuentes locales definidas
        fetchRequestInit: {
          mode: "cors",
          cache: "no-cache",
          credentials: "same-origin",
        },
      });

      return imageUrl;
    } finally {
      // Limpiar el DOM siempre
      document.body.removeChild(container);
    }
  }

  /**
   * Precarga las imágenes necesarias
   */
  private async preloadImages(backgroundImage?: string): Promise<void> {
    const promises: Promise<boolean>[] = [
      this.preloadImage("assets/images/logoSZ-positivoZeni.png"),
    ];

    if (backgroundImage) {
      promises.push(this.preloadImage(backgroundImage));
    }

    await Promise.all(promises);
  }

  /**
   * Aplica un filtro de nitidez mejorado al contexto del canvas
   * @param ctx Contexto del canvas
   * @param width Ancho
   * @param height Alto
   */
  private applyEnhancedSharpening(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ): void {
    // Obtener los datos de la imagen
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    // Crear una copia de los datos para no afectar la manipulación
    const dataCopy = new Uint8ClampedArray(data);

    // Aplicar un kernel de nitidez avanzado
    // Esto mejora significativamente la nitidez de texto y bordes
    const amount = 0.8; // Factor de nitidez aumentado (0-1)
    const threshold = 10; // Umbral para aplicar nitidez solo a bordes significativos

    // Aplicar solo a píxeles con diferencias significativas (bordes)
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;

        // Para cada canal RGB
        for (let c = 0; c < 3; c++) {
          const current = dataCopy[idx + c];

          // Calcular el valor medio de los píxeles vecinos (kernel 3x3)
          const neighbors = [
            dataCopy[((y - 1) * width + (x - 1)) * 4 + c], // arriba-izquierda
            dataCopy[((y - 1) * width + x) * 4 + c], // arriba
            dataCopy[((y - 1) * width + (x + 1)) * 4 + c], // arriba-derecha
            dataCopy[(y * width + (x - 1)) * 4 + c], // izquierda
            dataCopy[(y * width + (x + 1)) * 4 + c], // derecha
            dataCopy[((y + 1) * width + (x - 1)) * 4 + c], // abajo-izquierda
            dataCopy[((y + 1) * width + x) * 4 + c], // abajo
            dataCopy[((y + 1) * width + (x + 1)) * 4 + c], // abajo-derecha
          ];

          const avg =
            neighbors.reduce((sum, val) => sum + val, 0) / neighbors.length;

          // Calcular la diferencia y aumentar el contraste en los bordes
          const diff = current - avg;

          // Aplicar el efecto de nitidez solo si la diferencia supera el umbral
          if (Math.abs(diff) > threshold) {
            data[idx + c] = Math.min(255, Math.max(0, current + diff * amount));
          }
        }
      }
    }

    // Colocar los datos procesados de vuelta en el canvas
    ctx.putImageData(imageData, 0, 0);
  }

  /**
   * Crea un contenedor HTML con fondo de color sólido
   * @param data Datos para generar la imagen
   * @param width Ancho del contenedor
   * @param height Alto del contenedor
   * @returns Elemento HTML con la imagen
   */
  private createImageContainerWithSolidBackground(
    data: ImageData,
    width: number,
    height: number
  ): HTMLElement {
    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.top = "-9999px";
    container.style.left = "-9999px";
    container.style.width = `${width}px`;
    container.style.height = `${height}px`;

    // Usar el color de fondo proporcionado o uno por defecto
    const backgroundColor = data.background || DEFAULT_BACKGROUND;

    const scale = width / 360;
    const logoWidth = 146 * scale;
    const logoHeight = 32 * scale;
    const quoteFontSize = 30 * scale;
    const sloganFontSize = 18 * scale;
    const authorFontSize = Math.round(quoteFontSize * 0.7);
    const paddingTop = 40 * scale;
    const paddingRight = 29 * scale;
    const paddingBottom = 32 * scale;
    const paddingLeft = 29 * scale;
    const gap = 48 * scale;
    const logoPngPath = "assets/images/logoSZ-positivoZeni.png";

    container.innerHTML = `
      <style>
        ${this.fontStyles}
        
        .soyzen-image-container {
          width: ${width}px;
          height: ${height}px;
          position: relative;
          font-family: 'Helvetica Neue', Arial, sans-serif;
          background: ${backgroundColor};
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          text-rendering: optimizeLegibility;
          overflow: hidden;
        
          .background-container {
            width: 100%;
            height: 100%;
            position: relative;
          }
          .content {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            padding: ${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px;
            gap: ${gap}px;
            box-sizing: border-box;
            z-index: 2;
          }
          .logo-container {
            width: ${logoWidth}px;
            height: ${logoHeight}px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .logo-img {
            width: 100%;
            height: auto;
            object-fit: contain;
            image-rendering: -webkit-optimize-contrast;
            image-rendering: crisp-edges;
          }
          .quote {
            color: white;
            font-size: ${quoteFontSize}px;
            font-style: italic;
            font-weight: 400;
            line-height: 1.4;
            text-align: center;
            max-width: 90%;
            letter-spacing: 0.02em;
          }
          .slogan {
            color: white;
            font-size: ${sloganFontSize}px;
            font-family: "Noto Sans", sans-serif;
            font-style: italic;
            font-weight: 700;
            text-align: center;
            max-width: 90%;
            letter-spacing: 0.02em;
          }
          .author {
            color: white;
            font-size: ${authorFontSize}px;
            font-weight: normal;
            text-align: center;
            letter-spacing: 0.01em;
          }
        }
      </style>
      <div class="soyzen-image-container">
        <div class="background-container">
          <div class="content">
            <div class="logo-container">
              <img src="${logoPngPath}" alt="Soy Zen" class="logo-img" crossorigin="anonymous">
            </div>
            <div class="quote">"${data.quote}"</div>
            <div class="slogan">${SLOGAN}</div>
            ${data.author ? `<div class="author">${data.author}</div>` : ""}
          </div>
        </div>
      </div>
    `;

    return container;
  }

  /**
   * Crea el contenedor HTML para la imagen en alta definición
   * @param data Datos para generar la imagen
   * @param width Ancho del contenedor
   * @param height Alto del contenedor
   * @returns Elemento HTML con la imagen
   */
  private createImageContainerHD(
    data: ImageData,
    width: number,
    height: number
  ): HTMLElement {
    // Crear el contenedor
    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.top = "-9999px";
    container.style.left = "-9999px";
    container.style.width = `${width}px`;
    container.style.height = `${height}px`;

    // Verificar la URL de la imagen de fondo
    const backgroundUrl =
      data.backgroundImage || "assets/images/backgrounds/default-bg.jpg";

    // Determinar si la imagen es externa (de otro dominio)
    const isExternalImage =
      backgroundUrl.startsWith("http") &&
      !backgroundUrl.includes(window.location.hostname);

    // Ruta al logo PNG de alta resolución
    const logoPngPath = "assets/images/logoSZ-positivoZeni.png";

    // Dimensiones según Figma (360x480) escaladas a 1080x1920
    // Factor de escala: 3x (1080/360)
    const scale = width / 360;

    // Logo según Figma: 146x32
    const logoWidth = 146 * scale;
    const logoHeight = 32 * scale;

    // Tamaños según Figma escalados
    const quoteFontSize = 28 * scale; // 28px * 3 = 84px
    const authorFontSize = Math.round(quoteFontSize * 0.7); // ~60px

    // Padding según Figma: 40px 29px 32px 29px (top right bottom left)
    const paddingTop = 40 * scale;
    const paddingRight = 29 * scale;
    const paddingBottom = 32 * scale;
    const paddingLeft = 29 * scale;

    // Gap entre logo y texto según Figma: 48px
    const gap = 48 * scale;

    // Crear el HTML directamente
    container.innerHTML = `
      <style>
        ${this.fontStyles}
        
        .soyzen-image-container {
          width: ${width}px;
          height: ${height}px;
          position: relative;
          font-family: 'Helvetica Neue', Arial, sans-serif;
          background-color: #1a2a5a; /* Color de respaldo */
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          text-rendering: optimizeLegibility;
          overflow: hidden; /* Evitar que la imagen se salga del contenedor */
        }
        .background-container {
          width: 100%;
          height: 100%;
          ${
            isExternalImage
              ? "" /* No usar background-image para imágenes externas, usaremos un img en su lugar */
              : `background: linear-gradient(180deg, rgba(0, 0, 0, 0.00) 0%, rgba(0, 0, 0, 0.45) 70%), url('${backgroundUrl}') lightgray 50% / cover no-repeat;`
          }
          position: relative;
        }
        .background-img {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
        }
        .background-overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: linear-gradient(180deg, rgba(0, 0, 0, 0.00) 0%, rgba(0, 0, 0, 0.45) 70%);
          z-index: 1;
        }
        .overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: linear-gradient(180deg, rgba(0, 0, 0, 0.00) 0%, rgba(0, 0, 0, 0.45) 70%);
          z-index: 1;
        }
        .content {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: ${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px;
          gap: ${gap}px;
          box-sizing: border-box;
          z-index: 2;
        }
        .logo-container {
          width: ${logoWidth}px;
          height: ${logoHeight}px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .logo-img {
          width: 100%;
          height: auto;
          object-fit: contain;
          image-rendering: -webkit-optimize-contrast; /* Para Chrome */
          image-rendering: crisp-edges; /* CSS estándar */
          filter: drop-shadow(0px 0px 10px rgba(0, 0, 0, 0.7));
        }
        .quote {
          color: white;
          font-size: ${quoteFontSize}px;
          font-style: italic;
          font-weight: normal;
          line-height: 1.4;
          text-align: center;
          max-width: 90%;
          text-shadow: 2px 2px 8px rgba(0, 0, 0, 0.9), 0 0 30px rgba(0, 0, 0, 0.7);
          letter-spacing: 0.02em;
        }
        .author {
          color: white;
          font-size: ${authorFontSize}px;
          font-weight: normal;
          text-align: center;
          text-shadow: 2px 2px 8px rgba(0, 0, 0, 0.9), 0 0 30px rgba(0, 0, 0, 0.7);
          letter-spacing: 0.01em;
        }
      </style>
      <div class="soyzen-image-container">
        <div class="background-container">
          ${
            isExternalImage
              ? `<img src="${backgroundUrl}" alt="Background" class="background-img" crossorigin="anonymous" />
               <div class="background-overlay"></div>`
              : ""
          }
          <div class="overlay"></div>
          <div class="content">
            <div class="logo-container">
              <img src="${logoPngPath}" alt="Soy Zen" class="logo-img" crossorigin="anonymous">
            </div>
            <div class="quote">"${data.quote}"</div>
            ${data.author ? `<div class="author">${data.author}</div>` : ""}
          </div>
        </div>
      </div>
    `;

    return container;
  }

  /**
   * Descarga una imagen generada
   * @param dataUrl URL de datos de la imagen
   * @param fileName Nombre del archivo
   */
  downloadImage(dataUrl: string, fileName: string = "soyzen-image.png"): void {
    try {
      // Crear un enlace de descarga
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = fileName;
      link.style.display = "none";

      // Añadir al DOM, hacer clic y eliminar
      document.body.appendChild(link);
      link.click();

      // Limpiar después de la descarga
      setTimeout(() => {
        document.body.removeChild(link);
      }, 100);
    } catch (error) {
      console.error("Error al descargar la imagen:", error);
      this.snackBar.open("No se pudo descargar la imagen", "OK", {
        duration: 3000,
      });
    }
  }

  /**
   * Precarga una imagen para asegurar que se cargue correctamente
   * @param url URL de la imagen
   * @returns Promise que se resuelve cuando la imagen se ha cargado
   */
  private preloadImage(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      // Si la URL está vacía o es inválida, resolver inmediatamente
      if (!url || url === "undefined" || url === "null") {
        console.warn("URL de imagen inválida:", url);
        resolve(false);
        return;
      }

      const img = new Image();

      /*img.onload = () => {
        console.info('Imagen cargada exitosamente:', url);
        resolve(true);
      };*/

      img.onerror = (error) => {
        console.error("Error al cargar la imagen:", url, error);
        resolve(false);
      };

      // Añadir un parámetro de tiempo para evitar caché
      const cacheBuster = `?t=${new Date().getTime()}`;
      img.src = url.includes("?") ? url : url + cacheBuster;

      // Establecer un tiempo máximo de espera
      setTimeout(() => {
        console.warn("Tiempo de espera agotado al cargar la imagen:", url);
        resolve(false);
      }, 3000);
    });
  }

  /**
   * Genera una imagen de respaldo usando Canvas API
   */
  private async generateFallbackImage(data: ImageData): Promise<string> {
    try {
      const canvas = this.createCanvas(WIDTH, HEIGHT);
      const ctx = canvas.getContext("2d", {
        alpha: false,
        willReadFrequently: true,
      })!;

      // Configurar calidad
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Dibujar fondo
      const backgroundLoaded = await this.drawBackground(
        ctx,
        data.backgroundImage,
        WIDTH,
        HEIGHT
      );

      if (!backgroundLoaded) {
        this.drawGradientBackground(ctx, WIDTH, HEIGHT);
      }

      // Dibujar contenido
      await this.drawLogo(ctx, WIDTH, HEIGHT);
      this.drawQuote(ctx, data.quote, WIDTH, HEIGHT);

      if (data.author) {
        this.drawAuthor(ctx, data.author, WIDTH, HEIGHT);
      }

      // Aplicar mejoras
      this.applyEnhancedSharpening(ctx, WIDTH, HEIGHT);

      return canvas.toDataURL("image/png", 1.0);
    } catch (error) {
      console.error("Error en fallback:", error);
      return this.createEmergencyImage(data);
    }
  }

  /**
   * Crea un canvas con las dimensiones especificadas
   */
  private createCanvas(width: number, height: number): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  /**
   * Dibuja el fondo en el canvas
   */
  private async drawBackground(
    ctx: CanvasRenderingContext2D,
    backgroundImage: string | undefined,
    width: number,
    height: number
  ): Promise<boolean> {
    if (!backgroundImage) {
      return false;
    }

    try {
      const img = await this.loadImageWithCORS(backgroundImage);

      // Calcular dimensiones manteniendo proporción
      const { drawWidth, drawHeight, offsetX, offsetY } =
        this.calculateImageDimensions(img.width, img.height, width, height);

      // Dibujar fondo de color
      ctx.fillStyle = "#1a2a5a";
      ctx.fillRect(0, 0, width, height);

      // Dibujar imagen
      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

      return true;
    } catch (error) {
      console.error("Error al cargar fondo:", error);
      return false;
    }
  }

  /**
   * Calcula las dimensiones para dibujar una imagen usando lógica de cover
   * La imagen rellena todo el canvas, cortando los bordes si es necesario
   */
  private calculateImageDimensions(
    imgWidth: number,
    imgHeight: number,
    canvasWidth: number,
    canvasHeight: number
  ) {
    const imgRatio = imgWidth / imgHeight;
    const canvasRatio = canvasWidth / canvasHeight;

    let drawWidth: number,
      drawHeight: number,
      offsetX = 0,
      offsetY = 0;

    // Lógica de cover: la imagen cubre completamente el canvas
    if (imgRatio > canvasRatio) {
      // La imagen es más ancha: ajustar por altura y centrar horizontalmente
      drawHeight = canvasHeight;
      drawWidth = canvasHeight * imgRatio;
      offsetX = (canvasWidth - drawWidth) / 2;
    } else {
      // La imagen es más alta: ajustar por anchura y centrar verticalmente
      drawWidth = canvasWidth;
      drawHeight = canvasWidth / imgRatio;
      offsetY = (canvasHeight - drawHeight) / 2;
    }

    return { drawWidth, drawHeight, offsetX, offsetY };
  }

  /**
   * Dibuja un fondo degradado
   */
  private drawGradientBackground(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ): void {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#1a2a5a");
    gradient.addColorStop(1, "#0a1a3a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  /**
   * Dibuja el logo en el canvas
   */
  private async drawLogo(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ): Promise<void> {
    try {
      const logo = await this.loadLogoImage();
      const scale = width / 360;
      const logoWidth = 146 * scale;
      const logoHeight = 32 * scale;
      const logoX = (width - logoWidth) / 2;
      const logoY = height * 0.25 - logoHeight / 2;

      ctx.drawImage(logo, logoX, logoY, logoWidth, logoHeight);
    } catch (error) {
      // Fallback: texto
      const scale = width / 360;
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `bold ${28 * scale}px 'Helvetica Neue', Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SOY ZEN", width / 2, height * 0.25);
    }
  }

  /**
   * Dibuja la cita en el canvas
   */
  private drawQuote(
    ctx: CanvasRenderingContext2D,
    quote: string,
    width: number,
    height: number
  ): void {
    const scale = width / 360;
    const fontSize = 28 * scale;
    const lineHeight = Math.round(fontSize * 1.3);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `italic ${fontSize}px 'Helvetica Neue', Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const lines = this.getLines(ctx, `"${quote}"`, width * 0.85);
    const totalHeight = lines.length * lineHeight;
    let y = height * 0.55 - totalHeight / 2 + lineHeight / 2;

    lines.forEach((line) => {
      ctx.fillText(line, width / 2, y);
      y += lineHeight;
    });
  }

  /**
   * Dibuja el autor en el canvas
   */
  private drawAuthor(
    ctx: CanvasRenderingContext2D,
    author: string,
    width: number,
    height: number
  ): void {
    const scale = width / 360;
    const fontSize = Math.round(28 * scale * 0.7);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `normal ${fontSize}px 'Helvetica Neue', Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(author, width / 2, height * 0.68);
  }

  /**
   * Crea una imagen de emergencia con fondo degradado
   */
  private createEmergencyImage(data: ImageData): string {
    const canvas = this.createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d", { alpha: false })!;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Fondo degradado
    this.drawGradientBackground(ctx, WIDTH, HEIGHT);

    // Logo como texto
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `bold ${Math.round(
      WIDTH * 0.08
    )}px 'Helvetica Neue', Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillText("SOY ZEN", WIDTH / 2, HEIGHT * 0.3);

    // Cita
    const fontSize = 28;
    const lineHeight = Math.round(fontSize * 1.2);
    ctx.font = `italic ${fontSize}px 'Helvetica Neue', Arial, sans-serif`;
    ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
    ctx.shadowBlur = 15;

    const lines = this.getLines(ctx, `"${data.quote}"`, WIDTH * 0.8);
    const totalHeight = lines.length * lineHeight;
    let y = HEIGHT * 0.6 - totalHeight / 2 + lineHeight / 2;

    lines.forEach((line) => {
      ctx.fillText(line, WIDTH / 2, y);
      y += lineHeight;
    });

    // Autor
    if (data.author) {
      const authorFontSize = Math.round(fontSize * 0.6);
      ctx.font = `normal ${authorFontSize}px 'Helvetica Neue', Arial, sans-serif`;
      ctx.fillText(data.author, WIDTH / 2, y + Math.round(lineHeight * 0.8));
    }

    return canvas.toDataURL("image/png", 1.0);
  }

  /**
   * Carga una imagen con soporte para CORS
   * @param url URL de la imagen
   * @returns Promise con la imagen cargada
   */
  private loadImageWithCORS(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous"; // Importante para CORS

      // Agregar timeouts y reintentos para mejorar la carga en producción
      let attempts = 0;
      const maxAttempts = 3;

      const loadImage = () => {
        attempts++;
        img.onload = () => {
          resolve(img);
        };

        img.onerror = (error) => {
          console.error(
            `Error en intento ${attempts} al cargar la imagen:`,
            error
          );

          if (attempts < maxAttempts) {
            setTimeout(loadImage, 500); // Esperar 500ms entre intentos
          } else {
            console.error("Alcanzado número máximo de intentos de carga");
            reject(error);
          }
        };

        // Añadir un parámetro de tiempo para evitar caché
        const cacheBuster = `?t=${new Date().getTime()}&attempt=${attempts}`;
        img.src = url.includes("?")
          ? `${url}&attempt=${attempts}`
          : url + cacheBuster;
      };

      // Iniciar proceso de carga
      loadImage();

      // Establecer un tiempo máximo de espera
      setTimeout(
        () => reject(new Error("Tiempo de espera agotado al cargar la imagen")),
        8000
      ); // Aumentado a 8 segundos
    });
  }

  /**
   * Carga la imagen del logo
   * @returns Promise con la imagen del logo
   */
  private loadLogoImage(): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();

      // Configurar propiedades para mejorar la calidad de renderizado
      img.style.imageRendering = "-webkit-optimize-contrast";
      img.style.imageRendering = "crisp-edges";

      img.onload = () => {
        resolve(img);
      };

      img.onerror = (error) => {
        console.error("Error al cargar el logo:", error);
        reject(error);
      };

      // Usar el logo PNG directamente
      img.src = "assets/images/logoSZ-positivoZeni.png";

      // Establecer un tiempo máximo de espera
      setTimeout(
        () => reject(new Error("Tiempo de espera agotado al cargar el logo")),
        3000
      );
    });
  }

  /**
   * Divide un texto en líneas para que quepa en un ancho máximo
   * @param ctx Contexto del canvas
   * @param text Texto a dividir
   * @param maxWidth Ancho máximo
   * @returns Array de líneas
   */
  private getLines(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number
  ): string[] {
    const words = text.split(" ");
    const lines = [];
    let currentLine = words[0];

    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      const width = ctx.measureText(currentLine + " " + word).width;

      if (width < maxWidth) {
        currentLine += " " + word;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }

    lines.push(currentLine);
    return lines;
  }

async shareImage(dataUrl: string, fileName: string = "soyzen-image.png", shareText: string = "Imagen inspiradora"): Promise<void> {
  
  // 1. CHEQUEO NATIVO (CAPACITOR) - PRIORIDAD PARA EL APK
  if (Capacitor.isNativePlatform()) {
    try {
      const base64Data = dataUrl.split(',')[1];
      
      // Guardamos en el Directorio de Cache (temporal)
      const savedFile = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Cache
      });

      // Compartimos usando la URI nativa del archivo guardado
      await Share.share({
        title: 'SoyZen',
        text: shareText,
        url: savedFile.uri, // Esta es la clave para Android
        dialogTitle: 'Compartir imagen con SoyZen',
      });
      return;
    } catch (error) {
      console.error('Error en Share Nativo:', error);
      // Si falla lo nativo, intentamos descargar como último recurso
       this.snackBar.open("Descargando imagen...", "", {
        duration: 2000,
      });
      this.downloadImage(dataUrl, fileName);
      return;
    }
  }

  // 2. LÓGICA PARA WEB (Navegador móvil)
  if (navigator.share) {
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], fileName, { type: blob.type });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'SoyZen',
          text: shareText,
        });
      } else {
        throw new Error("No se pueden compartir archivos en este navegador");
      }
    } catch (err) {
      console.error('Error en compartir imagen Navigator:', err);
      if (err instanceof Error && err.name !== 'AbortError') {
        this.downloadImage(dataUrl, fileName);
      }
    }
  } else {
     this.snackBar.open("Descargando imagen...", "", {
        duration: 2000,
      });
    this.downloadImage(dataUrl, fileName);
  }
}
 /**
   * Comparte una imagen usando la Web Share API
   * @param dataUrl URL de datos de la imagen
   * @param fileName Nombre del archivo
   * @param shareText Texto opcional para compartir junto con la imagen
   */
  
  async shareImage2(
    dataUrl: string,
    fileName: string = "soyzen-image.jpg",
    shareText: string = "Imagen creada con SoyZen"
  ): Promise<void> {
    try {
      // Verificar si la Web Share API está disponible
      if (typeof navigator.share === "function") {
        try {
          // Convertir dataURL a Blob
          const blob = await this.dataURLtoBlob(dataUrl);

          // Determinar el tipo MIME correcto basado en el dataUrl
          const mimeType = dataUrl.startsWith("data:image/png")
            ? "image/png"
            : "image/jpeg";

          // Crear un objeto File a partir del Blob
          const file = new File([blob], fileName, { type: mimeType });

          // Crear objeto para compartir
          const shareData: any = {
            title: "SoyZen",
            text: shareText,
          };

          // Verificar si podemos compartir archivos
          if (typeof (navigator as any).canShare === "function") {
            const shareDataWithFile = { ...shareData, files: [file] };
            if ((navigator as any).canShare(shareDataWithFile)) {
              await navigator.share(shareDataWithFile);
              return;
            }
          }

          // Si no se pueden compartir archivos, intentar solo con texto y URL
          shareData.url = window.location.href;
          await navigator.share(shareData);

          // Mostrar mensaje al usuario para que descargue la imagen manualmente
          this.snackBar.open(
            "Descarga la imagen manualmente para compartirla",
            "OK",
            {
              duration: 5000,
            }
          );

          // Descargar la imagen automáticamente
          this.downloadImage(dataUrl, fileName);
          return;
        } catch (webShareError: any) {
          console.error("Error al compartir:", webShareError);

          // Si el usuario canceló, no hacer nada
          if (webShareError.name === "AbortError") {
            return;
          }

          // Para otros errores, ofrecer descarga como alternativa
          throw webShareError;
        }
      } else {
        throw new Error("Web Share API no está disponible");
      }
    } catch (error) {
      console.error("Error al compartir la imagen2:", error);

      // Fallback: descargar la imagen
      this.snackBar.open("Descargando imagen...", "", {
        duration: 2000,
      });


      this.downloadImage(dataUrl, fileName);
    }
  }

  /**
   * Comparte un objeto File (centraliza la conversión y fallback)
   */
  async shareFile(file: File, shareText: string = 'Imagen creada con SoyZen', fileName?: string): Promise<void> {
    try {
      // Convertir File a dataURL
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
      });

      await this.shareImage(dataUrl, fileName || file.name, shareText);
    } catch (err) {
      console.error('Error al convertir File para compartir:', err);
      // Como último recurso, ofrecer descarga directa
      try {
        this.downloadImage(await this.fileToDataUrl(file), fileName || file.name);
      } catch (e) {
        console.error('No se pudo descargar el archivo como último recurso:', e);
      }
      throw err;
    }
  }

  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  }

  /**
   * Convierte una URL de datos a un objeto Blob
   * @param dataUrl URL de datos
   * @returns Objeto Blob
   */
  private dataURLtoBlob(dataUrl: string): Promise<Blob> {
    return new Promise((resolve, reject) => {
      try {
        // Separar el tipo MIME y los datos
        const arr = dataUrl.split(",");
        const mime = arr[0].match(/:(.*?);/)?.[1] || "image/jpeg";
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);

        // Convertir a array binario
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }

        // Crear y devolver el Blob
        resolve(new Blob([u8arr], { type: mime }));
      } catch (error) {
        reject(error);
      }
    });
  }
}
