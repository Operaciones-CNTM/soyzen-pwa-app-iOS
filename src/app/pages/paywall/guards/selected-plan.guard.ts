import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { UtilsService } from '@shared/utils/utils.service';

export const selectedPlanGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const utilsService = inject(UtilsService);
  const tryAndBuyService = inject(TryAndBuyService)
  const [isMobile] = utilsService.detectDevice();
  const isActivetryAndBuy = tryAndBuyService.getCurrentState()?.active || localStorage.getItem('tryandbuy') === 'true' || false;
  
  const redireccion = isMobile && isActivetryAndBuy ? '/auth/free-trial' : '/paywall';
  
  // Obtener el plan seleccionado del localStorage
  const planData = localStorage.getItem('selectedPlan');
  
  if (!planData) {
    return router.parseUrl(redireccion);
  }
  
  try {
    const plan = JSON.parse(planData);
    // Validar que el plan tenga un ID válido
    if (!plan || !plan.id) {
      return router.parseUrl(redireccion);
    }

    return true;
  } catch (error) {
    console.error('Error al parsear el plan seleccionado:', error);
    return router.parseUrl(redireccion);
  }
};
