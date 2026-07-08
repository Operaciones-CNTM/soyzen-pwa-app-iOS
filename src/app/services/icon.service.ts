import { Injectable } from "@angular/core";
import { MatIconRegistry } from "@angular/material/icon";
import { DomSanitizer } from "@angular/platform-browser";

/**
 * Define una interfaz para la estructura de nuestros íconos.
 * Esto ayuda a prevenir errores y mejora el autocompletado.
 */
interface CustomIcon {
  name: string;
  path: string;
}

@Injectable({
  providedIn: "root",
})
export class IconService {
  private readonly icons: CustomIcon[] = [
    { name: "my-cancelOriginal", path: "/assets/images/cancel.svg" },
    { name: "my-lock", path: "/assets/images/icons/lock.svg" },
    {
      name: "my-facebook-white",
      path: "/assets/images/icons/facebook_white.svg",
    },
    {
      name: "my-instagram-white",
      path: "/assets/images/icons/instagram_white.svg",
    },
    { name: "my-tiktok-white", path: "/assets/images/icons/tiktok_white.svg" },
    { name: "my-smile-video", path: "/assets/images/icons/smile_video.svg" },
    { name: "my-switch-video", path: "/assets/images/icons/switch_video.svg" },
    {
      name: "my-bell-notification",
      path: "/assets/images/icons/bell_notification.svg",
    },
    { name: "my-bell-empty", path: "/assets/images/icons/bell_empty.svg" },
    { name: "my-settings", path: "/assets/images/icons/settings.svg" },
    { name: "my-email", path: "/assets/images/icons/mail.svg" },
    { name: "my-eye", path: "/assets/images/icons/eye-empty.svg" },
    { name: "my-eyeoff", path: "/assets/images/icons/eye-off.svg" },
    { name: "my-user", path: "/assets/images/icons/user.svg" },
    {
      name: "my-smartphone",
      path: "/assets/images/icons/smartphone-device.svg",
    },
    {
      name: "my-check-circle",
      path: "/assets/images/icons/check-circled-outline.svg",
    },
    {
      name: "my-cancel-circle",
      path: "/assets/images/icons/cancel-circle.svg",
    },
    {
      name: "my-delete-circle",
      path: "/assets/images/icons/delete-circled-outline.svg",
    },
    {
      name: "my-share-android",
      path: "/assets/images/icons/share-android.svg",
    },
    { name: "my-expand", path: "/assets/images/icons/expand.svg" },
    { name: "my-cancel", path: "/assets/images/icons/cancel.svg" },
    { name: "my-cancelClose", path: "/assets/images/icons/cancelClose.svg" },
    { name: "my-link", path: "/assets/images/icons/link.svg" },
    {
      name: "my-cancelClosito",
      path: "/assets/images/icons/cancelClosito.svg",
    },
    { name: "my-icoLinkWhite", path: "/assets/images/icons/icoLinkWhite.svg" },
    {
      name: "my-share-androidBlack",
      path: "/assets/images/icons/share-androidBlack.svg",
    },
    { name: "my-cancelBaja", path: "/assets/images/icons/cancelBaja.svg" },
    { name: "my-check-try", path: "/assets/images/icons/CheckTry.svg" },
    {
      name: "my-cancelOutline",
      path: "/assets/images/icons/cancel-outline.svg",
    },
    {
      name: "my-check-white",
      path: "/assets/images/icons/check-circled-outline-white.svg",
    },
    { name: "my-edit-pencil", path: "/assets/images/icons/edit-pencil.svg" },
    { name: "my-icon-square", path: "/assets/images/icons/view_cozy.svg" },
    { name: "my-icon-list", path: "/assets/images/icons/view_headline.svg" },
    { name: "conectium", path: "/assets/images/icons/conectium.svg" },
    { name: "google-icon", path: "/assets/images/icons/google-icon.svg" },
    { name: "facebook-icon", path: "/assets/images/icons/facebook-icon.svg" },
    { name: "digitel-icon", path: "/assets/images/icons/digitel.svg" },
    { name: "movistar-icon", path: "/assets/images/icons/movistar.svg" },
    {
      name: "digitel-outline-icon",
      path: "/assets/images/icons/digitel-outline.svg",
    },
    {
      name: "movistar-outline-icon",
      path: "/assets/images/icons/movistar-outline.svg",
    },
    { name: "bitel-icon", path: "/assets/images/bitel.svg" },
    { name: "bitel-outline-icon", path: "/assets/images/bitel.svg" },
    { name: "my-coolicon", path: "/assets/images/icons/coolicon.svg" },
    { name: "my-barr", path: "/assets/images/icons/barr.svg" },
    { name: "my-warm", path: "/assets/images/icons/warning.svg" },
    { name: "my-arrow-down", path: "/assets/images/icons/arrow-down.svg" },
    {
      name: "digitel-refresh",
      path: "/assets/images/icons/digitel-refresh.svg",
    },
    {
      name: "digitel-nav-arrow-down",
      path: "/assets/images/icons/digitel-nav-arrow-down.svg",
    },
    {
      name: "digitel-smartphone-device",
      path: "/assets/images/icons/digitel-smartphone-device.svg",
    },
    {
      name: "digitel-close",
      path: "/assets/images/icons/digitel-close.svg",
    },
    {
      name: "digitel-cancel",
      path: "/assets/images/icons/digitel-cancel.svg",
    },
    { name: "my-arrow-right", path: "/assets/images/icons/arrow-right.svg" },
    { name: "my-start", path: "/assets/images/icons/start.svg" },
    { name: "my-check", path: "/assets/images/icons/check.svg" },
    { name: "my-info-outline", path: "/assets/images/icons/info-outline.svg" },
    {
      name: "my-sparkles-outline",
      path: "/assets/images/icons/sparkles-outline.svg",
    },
    {
      name: "my-x-close-modal",
      path: "/assets/images/icons/x-close-modal.svg",
    },
    {
      name: "my-square-arrow-right",
      path: "/assets/images/icons/square-arrow-right.svg",
    },

    {
      name: "my-checknew",
      path: "/assets/images/checknew.svg",
    },
    {
      name: "my-arrow-forward",
      path: "/assets/images/arrow_forward.svg",
    },
    {
      name: "my-close-green",
      path: "/assets/images/closegreen.svg",
    },
    {
      name: "my-barraverde",
      path: "/assets/images/barraverde.svg",
    },
    {
      name: "my-timer",
      path: "/assets/images/timer.svg",
    },
    {
      name: "my-estrella",
      path: "/assets/images/estrella.svg",
    },
    {
      name: "my-nuevacerrar",
      path: "/assets/images/nuevacerrar.svg",
    },
  ];

  constructor(
    private matIconRegistry: MatIconRegistry,
    private sanitizer: DomSanitizer,
  ) {}

  /**
   * Itera sobre la lista de íconos y registra cada uno.
   */
  registerIcons(): void {
    this.icons.forEach((icon) => {
      this.matIconRegistry.addSvgIcon(
        icon.name,
        this.sanitizer.bypassSecurityTrustResourceUrl(icon.path),
      );
    });
  }
}
