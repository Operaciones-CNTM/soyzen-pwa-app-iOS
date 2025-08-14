import { Injectable } from "@angular/core";
import clevertap from "clevertap-web-sdk";
import { environment } from "../../../environments/environment";

@Injectable({
    providedIn: 'root'
  })
  export class ClevertapService {
    public clevertapId = (environment as any).clevertap || '';
    sendEvent(name:string,data:any){
      // const token = localStorage.getItem('token');
      // if(token || name === 'Login'){
      //   setTimeout(() => {
      //     clevertap.event.push(name, data);
      //   }, 2000);
      // }
    }

    sendEventLogin(data:any){
      // (window as any).clevertap.disableDeviceMerge = true;
      //   const login = {
      //     "Site": data
      //   }
      //   clevertap.onUserLogin.push(login);
    }

    detectDevice() {
        const userAgent = navigator.userAgent;
        const isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
        const isTablet = /iPad|Tablet/i.test(userAgent);
        const isDesktop = !isMobile && !isTablet;

        return isDesktop ? 'Web' : 'Móvil';
    }

  }