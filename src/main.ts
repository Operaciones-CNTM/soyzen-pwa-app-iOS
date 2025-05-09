import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import {
  register as registerSwiperElements,
} from 'swiper/element/bundle';
import clevertap from 'clevertap-web-sdk';
import { environment } from './environments/environment';

  clevertap.privacy.push({optOut: false}); // Set the flag to true, if the user of the device opts out of sharing their data
  clevertap.privacy.push({useIP: false});  // Set the flag to true, if the user agrees to share their IP data
  clevertap.init(environment.clevertap); // Replace with values applicable to you. Refer below
  // clevertap.notifications.push({
  //   titleText: "¿Deseas recibir notificaciones de Soy Zen?",// personalizar mensaje
  //   bodyText: "Activa las notificaciones y no te pierdas nada.",// personalizar mensaje
  //   okButtonText: "Si", // personalizar mensaje
  //   rejectButtonText: "No",// personalizar mensaje
  //   okButtonColor: "#2A5449", // Color del botón aceptar (verde en este caso)
  // });
  clevertap.notifications.push({
    titleText: " ",
    bodyText: " ",
    okButtonText: "OK",
    rejectButtonText: "Cancel",
    serviceWorkerPath: "/clevertap_sw.js"
  });

registerSwiperElements();
bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
