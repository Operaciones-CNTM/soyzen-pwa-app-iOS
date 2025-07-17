import { Injectable, inject } from '@angular/core';
import { MatBottomSheet, MatBottomSheetConfig, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { TermsModalComponent, TermsModalData } from '../components/terms-modal/terms-modal.component';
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
    const data: TermsModalData = {
      type: config.type,
      title: config.title || this.getDefaultTitle(config.type),
      showCloseButton: config.showCloseButton || false,
      customClass: config.customClass || ''
    };

    const bottomSheetConfig: MatBottomSheetConfig = {
      panelClass: config.panelClass || 'custom-terms-modal',
      hasBackdrop: config.hasBackdrop !== undefined ? config.hasBackdrop : true,
      disableClose: config.disableClose !== undefined ? config.disableClose : false,
      data
    };

    const bottomSheetRef = this._bottomSheet.open(TermsModalComponent, bottomSheetConfig);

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
