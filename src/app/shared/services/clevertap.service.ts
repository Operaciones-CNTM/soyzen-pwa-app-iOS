import { Injectable } from "@angular/core";
import clevertap from "clevertap-web-sdk";

@Injectable({
    providedIn: 'root'
  })
  export class ClevertapService {
    
    sendEvent(name:string,data:any){
        // event with properties
        console.log("Clevertap => ", name, data);
        clevertap.event.push(name, data);
    }

    detectDevice() {
        const userAgent = navigator.userAgent;
        const isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
        const isTablet = /iPad|Tablet/i.test(userAgent);
        const isDesktop = !isMobile && !isTablet;

        return isDesktop ? 'Web' : 'Móvil';
    }

  }