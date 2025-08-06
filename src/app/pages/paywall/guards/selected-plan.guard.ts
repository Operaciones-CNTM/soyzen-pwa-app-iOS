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
  console.log('redireccion', isMobile, isActivetryAndBuy)
  
  // Obtener el plan seleccionado del localStorage
  const planData = localStorage.getItem('selectedPlan');
  
  console.log('selectedPlanGuard');
  console.log('planData:', planData);
  
  if (!planData) {
    console.log('No hay plan seleccionado, redirigiendo a:', redireccion);
    return router.parseUrl(redireccion);
  }
  
  try {
    const plan = JSON.parse(planData);
    console.log('plan:', plan);
    
    // Validar que el plan tenga un ID válido
    if (!plan || !plan.id) {
      console.log('Plan inválido, redirigiendo a:', redireccion);
      return router.parseUrl(redireccion);
    }
    
    console.log('Plan válido, permitiendo acceso');
    return true;
  } catch (error) {
    console.error('Error al parsear el plan seleccionado:', error);
    return router.parseUrl(redireccion);
  }
};
