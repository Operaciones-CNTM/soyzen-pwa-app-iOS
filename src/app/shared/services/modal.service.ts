import { Injectable, inject, TemplateRef } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatBottomSheet, MatBottomSheetRef, MatBottomSheetConfig } from '@angular/material/bottom-sheet';
import { PostMediaType } from '@interfaces/post';
import { ModalSubscriptionComponent } from '@shared/components/modal-subscription/modal-subscription.component';
import VideoplayerComponent from '../../pages/videoplayer/videoplayer.component';
import AudioPlayerComponent from '../../pages/audio-player/audio-player.component';
import { UtilsService } from '@shared/utils/utils.service';
import { ModalSubscribeAlertComponent } from '@shared/components/modal-subscribe-alert/modal-subscribe-alert.component';
import { TermsModalComponent, TermsModalData } from '../components/terms-modal/terms-modal.component';
import { TypeConfigGlobal } from '../interfaces/config-global.interface';

/**
 * Configuración para modales de dialog
 */
export interface ModalConfig {
  width?: string;
  height?: string;
  maxWidth?: string;
  maxHeight?: string;
  panelClass?: string;
  data?: any;
}

/**
 * Configuración para bottom sheets
 */
export interface BottomSheetConfig {
  panelClass?: string | string[];
  hasBackdrop?: boolean;
  disableClose?: boolean;
  data?: any;
}

/**
 * Configuración para modales de términos y condiciones
 */
export interface TermsModalConfig {
  type: TypeConfigGlobal;
  title?: string;
  showCloseButton?: boolean;
  customClass?: string;
  panelClass?: string;
  hasBackdrop?: boolean;
  disableClose?: boolean;
}

/**
 * Información de un elemento multimedia
 */
export interface MediaItem {
  id: string;
  title: string;
  category: string;
  thumbnail: string;
  audioUrl?: string;
  videoUrl?: string;
  posttype: PostMediaType;
}

/**
 * Servicio centralizado para manejo de modales y bottom sheets.
 * 
 * @example
 * ```typescript
 * // Abrir modal personalizado
 * const modalRef = modalService.openCustomModal(MyComponent, { width: '400px' });
 * 
 * // Abrir modal de términos
 * modalService.openTermsAndConditions({ panelClass: 'custom-terms' });
 * ```
 */
@Injectable({
  providedIn: 'root'
})
export class ModalService {
  private readonly dialog = inject(MatDialog);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly utilsService = inject(UtilsService);

  // Referencias a los últimos modales/bottom sheets abiertos
  lastOpenedModal: MatDialogRef<any> | null = null;
  lastOpenedBottomSheet: MatBottomSheetRef<any> | null = null;

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // MÉTODOS GENERALES
  // ═══════════════════════════════════════════════════════════════════════════════════════════

  /**
   * Abre un modal personalizado con configuración específica.
   * 
   * @param component - Componente a mostrar en el modal
   * @param config - Configuración del modal
   * @returns Referencia al modal abierto
   */
  openCustomModal(component: any, config: ModalConfig): MatDialogRef<any> {
    const [isMobile] = this.utilsService.detectDevice();
    
    const defaultConfig: ModalConfig = {
      width: isMobile ? '90vw' : '600px',
      maxWidth: '90vw',
      panelClass: 'custom-modal'
    };

    const modalRef = this.dialog.open(component, { ...defaultConfig, ...config });
    this.lastOpenedModal = modalRef;
    return modalRef;
  }

  /**
   * Abre modal desde template con configuración responsive.
   * 
   * @param template - Template de Angular a mostrar
   * @param config - Configuración opcional del modal
   * @returns Referencia al modal abierto
   */
  openTemplateModal(template: TemplateRef<any>, config: ModalConfig = {}): MatDialogRef<any> {
    const [isMobile] = this.utilsService.detectDevice();
    
    const defaultConfig: ModalConfig = {
      width: isMobile ? '90vw' : '600px',
      maxWidth: '90vw',
      panelClass: 'template-modal'
    };

    return this.dialog.open(template, { ...defaultConfig, ...config });
  }

  /**
   * Abre un bottom sheet con configuración específica.
   * 
   * @param component - Componente a mostrar en el bottom sheet
   * @param config - Configuración opcional del bottom sheet
   * @returns Referencia al bottom sheet abierto
   */
  openBottomSheet(component: any, config: BottomSheetConfig = {}): MatBottomSheetRef<any> {
    const defaultConfig: MatBottomSheetConfig = {
      panelClass: 'custom-bottom-sheet',
      hasBackdrop: true,
      disableClose: false
    };

    this.lastOpenedBottomSheet = this.bottomSheet.open(component, { ...defaultConfig, ...config });
    return this.lastOpenedBottomSheet;
  }

  /**
   * Cierra todos los modales abiertos.
   */
  closeModal(): void {
    this.dialog.closeAll();
  }

  /**
   * Cierra todos los bottom sheets abiertos.
   * 
   * @param result - Resultado opcional a pasar al cerrar el bottom sheet
   */
  closeBottomSheets(result?: any): void {
    this.bottomSheet.dismiss(result);
  }

  /**
   * Cierra el último modal abierto.
   */
  closeLastModal(): void {
    if (this.lastOpenedModal) {
      this.lastOpenedModal.close();
      this.lastOpenedModal = null;
    }
  }

  /**
   * Cierra el último modal abierto con un resultado específico.
   * 
   * @param result - Resultado a pasar al cerrar el modal
   */
  closeLastModalWithResult(result?: any): void {
    if (this.lastOpenedModal) {
      this.lastOpenedModal.close(result);
      this.lastOpenedModal = null;
    }
  }

  /**
   * Cierra el último bottom sheet abierto.
   */
  closeLastBottomSheet(): void {
    if (this.lastOpenedBottomSheet) {
      this.lastOpenedBottomSheet.dismiss();
      this.lastOpenedBottomSheet = null;
    }
  }

  /**
   * Cierra el último bottom sheet abierto con un resultado específico.
   * 
   * @param result - Resultado a pasar al cerrar el bottom sheet
   */
  closeLastBottomSheetWithResult(result?: any): void {
    if (this.lastOpenedBottomSheet) {
      this.lastOpenedBottomSheet.dismiss(result);
      this.lastOpenedBottomSheet = null;
    }
  }

  /**
   * Obtiene la referencia del último modal abierto.
   * 
   * @returns Referencia al último modal abierto o null
   */
  getLastOpenedModal(): MatDialogRef<any> | null {
    return this.lastOpenedModal;
  }

  /**
   * Obtiene la referencia del último bottom sheet abierto.
   * 
   * @returns Referencia al último bottom sheet abierto o null
   */
  getLastOpenedBottomSheet(): MatBottomSheetRef<any> | null {
    return this.lastOpenedBottomSheet;
  }

  /**
   * Cierra todos los modales y bottom sheets abiertos.
   */
  closeAll(): void {
    this.dialog.closeAll();
    this.bottomSheet.dismiss();
    this.lastOpenedModal = null;
    this.lastOpenedBottomSheet = null;
  }

  /**
   * Verifica si hay modales o bottom sheets abiertos.
   * 
   * @returns true si hay algún modal o bottom sheet abierto
   */
  hasOpenModals(): boolean {
    return this.dialog.openDialogs.length > 0 || this.hasOpenBottomSheets();
  }

  /**
   * Verifica si hay bottom sheets abiertos.
   * 
   * @returns true si hay algún bottom sheet abierto
   */
  hasOpenBottomSheets(): boolean {
    return this.bottomSheet._openedBottomSheetRef !== null;
  }

  /**
   * Obtiene referencia al último modal abierto.
   * 
   * @returns Referencia al último modal o null si no hay ninguno
   */
  getLastOpenModal(): MatDialogRef<any> | null {
    const openDialogs = this.dialog.openDialogs;
    return openDialogs.length > 0 ? openDialogs[openDialogs.length - 1] : null;
  }

  /**
   * Obtiene referencia al bottom sheet actualmente abierto.
   * 
   * @returns Referencia al bottom sheet abierto o null si no hay ninguno
   */
  getOpenBottomSheet(): MatBottomSheetRef<any> | null {
    return this.bottomSheet._openedBottomSheetRef;
  }

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // MÉTODOS ESPECÍFICOS
  // ═══════════════════════════════════════════════════════════════════════════════════════════

  /**
   * Abre modal de suscripción con configuración responsive.
   * 
   * @param config - Configuración opcional del modal
   * @returns Referencia al modal de suscripción
   */
  openSubscriptionModal(config: ModalConfig = {}): MatDialogRef<ModalSubscriptionComponent> {
    const [isMobile] = this.utilsService.detectDevice();
    const defaultConfig: ModalConfig = {
      width: isMobile ? '343px' : '505px',
      height: isMobile ? '251px' : '320px',
      panelClass: 'panel-suscription',
    };

    return this.openCustomModal(ModalSubscriptionComponent, { ...defaultConfig, ...config });
  }

  /**
   * Abre modal para manejar la suscripción con configuración responsive.
   * 
   * @param config - Configuración opcional del modal
   * @returns Referencia al modal de gestión de suscripción
   */
  openManageSubscriptionModal(config: ModalConfig = {}): MatDialogRef<ModalSubscribeAlertComponent> {
    const [isMobile] = this.utilsService.detectDevice();
    const defaultConfig: ModalConfig = {
      width: "100%",
      maxWidth: isMobile ? "343px" : "505px",
      panelClass: "panel-suscription",
    };

    return this.openCustomModal(ModalSubscribeAlertComponent, { ...defaultConfig, ...config });
  }

  /**
   * Abre modal de video con configuración fullscreen.
   * 
   * @param item - Información del elemento multimedia de video
   * @param config - Configuración opcional del modal
   * @returns Referencia al modal de video
   */
  openVideoModal(item: MediaItem, config: ModalConfig = {}): MatDialogRef<VideoplayerComponent> {
    const defaultConfig: ModalConfig = {
      width: '100%',
      height: '100%',
      maxWidth: '100%',
      panelClass: 'full-screen-modal-player',
      data: {
        urlPlayer: item.videoUrl,
        setItem: item
      }
    };

    return this.openCustomModal(VideoplayerComponent, { ...defaultConfig, ...config });
  }

  /**
   * Abre modal de audio con configuración fullscreen.
   * 
   * @param item - Información del elemento multimedia de audio
   * @param config - Configuración opcional del modal
   * @returns Referencia al modal de audio
   */
  openAudioModal(item: MediaItem, config: ModalConfig = {}): MatDialogRef<AudioPlayerComponent> {
    const defaultConfig: ModalConfig = {
      width: '100%',
      height: '100%',
      maxWidth: '100%',
      panelClass: 'full-screen-modal-player',
      data: {
        urlPlayer: item.audioUrl,
        setItem: item,
        url_img: item.thumbnail,
        title: item.title,
        category: item.category
      }
    };

    return this.openCustomModal(AudioPlayerComponent, { ...defaultConfig, ...config });
  }

  /**
   * Abre un modal de términos y condiciones.
   * 
   * @param config - Configuración del modal de términos
   * @returns Referencia al bottom sheet de términos
   */
  openTermsModal(config: TermsModalConfig): MatBottomSheetRef<TermsModalComponent> {
    const data: TermsModalData = {
      type: config.type,
      title: config.title || this.utilsService.getDefaultTermsTitle(config.type),
      showCloseButton: config.showCloseButton || false,
      customClass: config.customClass || ''
    };

    const bottomSheetConfig: MatBottomSheetConfig = {
      panelClass: config.panelClass || 'custom-terms-modal',
      hasBackdrop: config.hasBackdrop !== undefined ? config.hasBackdrop : true,
      disableClose: config.disableClose !== undefined ? config.disableClose : false,
      data
    };

    return this.bottomSheet.open(TermsModalComponent, bottomSheetConfig);
  }

  /**
   * Abre el modal de términos y condiciones generales.
   * 
   * @param customConfig - Configuración opcional personalizada
   * @returns Referencia al bottom sheet de términos generales
   */
  openTermsAndConditions(customConfig?: Partial<TermsModalConfig>): MatBottomSheetRef<TermsModalComponent> {
    return this.openTermsModal({
      type: TypeConfigGlobal.TermsAndConditions,
      title: this.utilsService.getDefaultTermsTitle(TypeConfigGlobal.TermsAndConditions),
      ...customConfig
    });
  }

  /**
   * Abre el modal de términos y condiciones del período de prueba.
   * 
   * @param customConfig - Configuración opcional personalizada
   * @returns Referencia al bottom sheet de términos de prueba
   */
  openTermsAndConditionsTryAndBuy(customConfig?: Partial<TermsModalConfig>): MatBottomSheetRef<TermsModalComponent> {
    return this.openTermsModal({
      type: TypeConfigGlobal.TermsAndConditionsTryAndBuy,
      title: this.utilsService.getDefaultTermsTitle(TypeConfigGlobal.TermsAndConditionsTryAndBuy),
      ...customConfig
    });
  }

  /**
   * Abre el modal de política de cookies.
   * 
   * @param customConfig - Configuración opcional personalizada
   * @returns Referencia al bottom sheet de política de cookies
   */
  openCookiePolicy(customConfig?: Partial<TermsModalConfig>): MatBottomSheetRef<TermsModalComponent> {
    return this.openTermsModal({
      type: TypeConfigGlobal.CookiePolicy,
      title: this.utilsService.getDefaultTermsTitle(TypeConfigGlobal.CookiePolicy),
      ...customConfig
    });
  }

  /**
   * Abre el modal de política de privacidad.
   * 
   * @param customConfig - Configuración opcional personalizada
   * @returns Referencia al bottom sheet de política de privacidad
   */
  openPrivacyPolicy(customConfig?: Partial<TermsModalConfig>): MatBottomSheetRef<TermsModalComponent> {
    return this.openTermsModal({
      type: TypeConfigGlobal.PrivacyPolicy,
      title: this.utilsService.getDefaultTermsTitle(TypeConfigGlobal.PrivacyPolicy),
      ...customConfig
    });
  }

}
