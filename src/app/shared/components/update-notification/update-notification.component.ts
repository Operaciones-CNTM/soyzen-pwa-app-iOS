import { Component } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  trigger,
  state,
  style,
  transition,
  animate,
} from "@angular/animations";
import packageJson from "../../../../../package.json";

@Component({
  selector: "app-update-notification",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./update-notification.component.html",
  styleUrls: ["./update-notification.component.scss"],
  animations: [
    trigger("slideIn", [
      state(
        "void",
        style({
          transform: "translateY(16px)",
          opacity: 0,
        })
      ),
      state(
        "*",
        style({
          transform: "translateY(0)",
          opacity: 1,
        })
      ),
      transition("void => *", animate("400ms cubic-bezier(0.4, 0.0, 0.2, 1)")),
      transition("* => void", animate("300ms cubic-bezier(0.4, 0.0, 0.2, 1)")),
    ]),
    trigger("shimmer", [
      state(
        "*",
        style({
          backgroundPosition: "200% center",
        })
      ),
      transition("* => *", animate("1500ms ease-in-out")),
    ]),
  ],
})
export class UpdateNotificationComponent {
  message = `Nueva versión ${packageJson.version} 🌿`;
}
