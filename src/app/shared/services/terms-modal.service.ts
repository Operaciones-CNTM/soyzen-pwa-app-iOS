import { Injectable, inject } from '@angular/core';
import { MatBottomSheet, MatBottomSheetConfig, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { TermsModalComponent } from '../components/terms-modal/terms-modal.component';
import { TypeConfigGlobal } from '../interfaces/config-global.interface';

export interface TermsModalConfig {
  type: TypeConfigGlobal;
  title?: string;
  showCloseButton?: boolean;
  customClass?: string;
  panelClass?: string;
  hasBackdrop?: boolean;
  disableClose?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TermsModalService {
  private _bottomSheet = inject(MatBottomSheet);

  /**
   * Abre un modal de términos y condiciones
   * @param config Configuración del modal
   */
  openTermsModal(config: TermsModalConfig): MatBottomSheetRef<TermsModalComponent> {
    const bottomSheetConfig: MatBottomSheetConfig = {
      panelClass: config.panelClass || 'custom-terms-modal',
      hasBackdrop: config.hasBackdrop !== undefined ? config.hasBackdrop : true,
      disableClose: config.disableClose !== undefined ? config.disableClose : false,
      data: {
        type: config.type,
        title: config.title || this.getDefaultTitle(config.type),
        showCloseButton: config.showCloseButton || false,
        customClass: config.customClass || ''
      }
    };

    const bottomSheetRef = this._bottomSheet.open(TermsModalComponent, bottomSheetConfig);
    
    // Configurar el componente con los datos
    if (bottomSheetRef.instance) {
      bottomSheetRef.instance.type = config.type;
      bottomSheetRef.instance.title = config.title || this.getDefaultTitle(config.type);
      bottomSheetRef.instance.showCloseButton = config.showCloseButton || false;
      bottomSheetRef.instance.customClass = config.customClass || '';
    }

    return bottomSheetRef;
  }

  /**
   * Abre el modal de términos y condiciones generales
   */
  openTermsAndConditions(customConfig?: Partial<TermsModalConfig>): MatBottomSheetRef<TermsModalComponent> {
    return this.openTermsModal({
      type: TypeConfigGlobal.TermsAndConditions,
      title: 'Términos y Condiciones',
      ...customConfig
    });
  }

  /**
   * Abre el modal de términos y condiciones del período de prueba
   */
  openTermsAndConditionsTryAndBuy(customConfig?: Partial<TermsModalConfig>): MatBottomSheetRef<TermsModalComponent> {
    return this.openTermsModal({
      type: TypeConfigGlobal.TermsAndConditionsTryAndBuy,
      title: 'Términos y Condiciones del Período de Prueba Gratuita',
      ...customConfig
    });
  }

  /**
   * Cierra el modal actual
   */
  closeModal(): void {
    this._bottomSheet.dismiss();
  }

  /**
   * Obtiene el título por defecto según el tipo
   */
  private getDefaultTitle(type: TypeConfigGlobal): string {
    switch (type) {
      case TypeConfigGlobal.TermsAndConditions:
        return 'Términos y Condiciones';
      case TypeConfigGlobal.TermsAndConditionsTryAndBuy:
        return 'Términos y Condiciones del Período de Prueba Gratuita';
      default:
        return 'Términos y Condiciones';
    }
  }
}
