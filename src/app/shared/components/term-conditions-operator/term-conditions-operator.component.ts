import { CommonModule } from "@angular/common";
import { Component, inject, input } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { RouterModule } from "@angular/router";
import { NO_ERRORS_SCHEMA } from "@angular/core";

enum Operators {
  DIGITEL = 'digitel',
  MOVISTAR = 'movistar'
}

interface OperatorData {
  precio?: string | number;
  total_precio?: string | number;
  fechamarcaje?: string | Date;
  descripcion?: string;
}

@Component({
  selector: "app-term-conditions-operator",
  standalone: true,
  imports: [CommonModule, MatIconModule, MatDialogModule, RouterModule],
  templateUrl: "./term-conditions-operator.component.html",
  styleUrl: "./term-conditions-operator.component.scss",
  schemas: [NO_ERRORS_SCHEMA],
})
export class TermConditionsOperatorComponent {
  operador = input<string>('')
  operadorData = input<OperatorData>();

  private dialog = inject(MatDialog);

  readonly Operators = Operators;

  close() {
    this.dialog.closeAll();
  }
}
