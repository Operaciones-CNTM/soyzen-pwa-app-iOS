import { Injectable, inject, TemplateRef } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { PostMediaType } from '@interfaces/post';
import { ModalSubscriptionComponent } from '@shared/components/modal-subscription/modal-subscription.component';
import VideoplayerComponent from '../../pages/videoplayer/videoplayer.component';
import AudioPlayerComponent from '../../pages/audio-player/audio-player.component';
import { UtilsService } from '@shared/utils/utils.service';

export interface ModalConfig {
  width?: string;
  height?: string;
  maxWidth?: string;
  maxHeight?: string;
  panelClass?: string;
  data?: any;
}

export interface MediaItem {
  id: string;
  title: string;
  category: string;
  thumbnail: string;
  audioUrl?: string;
  videoUrl?: string;
  posttype: PostMediaType;
}

@Injectable({
  providedIn: 'root'
})
export class ModalService {
  private dialog = inject(MatDialog);
  private utilsService = inject(UtilsService);

  constructor() { }

  /**
   * Abre modal de suscripción con configuración responsive
   */
  openSubscriptionModal(): MatDialogRef<ModalSubscriptionComponent> {
    const [isMobile] = this.utilsService.detectDevice();
    
    return this.dialog.open(ModalSubscriptionComponent, {
      width: isMobile ? '343px' : '505px',
      height: isMobile ? '251px' : '320px',
      panelClass: 'full-screen-modal'
    });
  }

  /**
   * Abre modal de video con configuración fullscreen
   */
  openVideoModal(item: MediaItem): MatDialogRef<VideoplayerComponent> {
    return this.dialog.open(VideoplayerComponent, {
      width: '100%',
      height: '100%',
      maxWidth: '100%',
      panelClass: 'full-screen-modal-player',
      data: {
        urlPlayer: item.videoUrl,
        setItem: item
      }
    });
  }

  /**
   * Abre modal de audio con configuración fullscreen
   */
  openAudioModal(item: MediaItem): MatDialogRef<AudioPlayerComponent> {
    return this.dialog.open(AudioPlayerComponent, {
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
    });
  }

  /**
   * Abre modal personalizado con configuración específica
   */
  openCustomModal(component: any, config: ModalConfig): MatDialogRef<any> {
    const [isMobile] = this.utilsService.detectDevice();
    
    const defaultConfig: ModalConfig = {
      width: isMobile ? '90vw' : '600px',
      maxWidth: '90vw',
      panelClass: 'custom-modal'
    };

    return this.dialog.open(component, {
      ...defaultConfig,
      ...config
    });
  }

  /**
   * Abre modal desde template con configuración responsive
   */
  openTemplateModal(template: TemplateRef<any>, config: ModalConfig = {}): MatDialogRef<any> {
    const [isMobile] = this.utilsService.detectDevice();
    
    const defaultConfig: ModalConfig = {
      width: isMobile ? '90vw' : '600px',
      maxWidth: '90vw',
      panelClass: 'template-modal'
    };

    return this.dialog.open(template, {
      ...defaultConfig,
      ...config
    });
  }

  /**
   * Cierra todos los modales abiertos
   */
  closeAll(): void {
    this.dialog.closeAll();
  }

  /**
   * Verifica si hay modales abiertos
   */
  hasOpenModals(): boolean {
    return this.dialog.openDialogs.length > 0;
  }

  /**
   * Obtiene referencia al último modal abierto
   */
  getLastOpenModal(): MatDialogRef<any> | null {
    const openDialogs = this.dialog.openDialogs;
    return openDialogs.length > 0 ? openDialogs[openDialogs.length - 1] : null;
  }
}
