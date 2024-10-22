import { Injectable } from "@angular/core";
import clevertap from "clevertap-web-sdk";

@Injectable({
    providedIn: 'root'
  })
  export class ClevertapService {
    public clevertapId = '6K9-ZZK-8R7Z';
    sendEvent(name:string,data:any){
      clevertap.event.push(name, data);
    }

    sendEventLogin(data:any){
      clevertap.onUserLogin.push({
        "Site": data
      });
    }

    detectDevice() {
        const userAgent = navigator.userAgent;
        const isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
        const isTablet = /iPad|Tablet/i.test(userAgent);
        const isDesktop = !isMobile && !isTablet;

        return isDesktop ? 'Web' : 'Móvil';
    }

  }