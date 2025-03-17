import { NativeDateAdapter } from "@angular/material/core";
import dayjs from "dayjs";
export const MY_DATE_FORMATS = {
  parse: {
    dateInput: 'DD/MM/YYYY',
  },
  display: {
    dateInput: 'DD/MM/YYYY',
    monthYearLabel: 'MMM YYYY',
    dateA11yLabel: 'LL',
    monthYearA11yLabel: 'MMMM YYYY',
  },
};
export class CustomDateAdapter extends NativeDateAdapter {
    override parse(value: any): Date | null {
      if ((typeof value === 'string') && value.length > 0) {
        const date = dayjs(value, 'DD/MM/YYYY');
        return date.isValid() ? date.toDate() : null;
      }
      return value ? new Date(value) : null;
    }
  
    override format(date: Date, displayFormat: Object): string {
      return dayjs(date).format('DD/MM/YYYY');
    }
  }