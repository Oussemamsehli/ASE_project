import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'dureeFormat', standalone: true })
export class DureeFormatPipe implements PipeTransform {
  transform(value: string | number | null | undefined): string {
    if (value === null || value === undefined || value === '') return '—';

    let seconds: number;

    if (typeof value === 'number') {
      seconds = Math.floor(value);
    } else if (typeof value === 'string') {
      const str = value.trim();

      // "01h 02m 03s"
      const hms = str.match(/(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?/i);
      if (hms && (hms[1] || hms[2] || hms[3])) {
        const h = parseInt(hms[1] || '0', 10);
        const m = parseInt(hms[2] || '0', 10);
        const s = parseInt(hms[3] || '0', 10);
        seconds = h * 3600 + m * 60 + s;
      }
      // ISO-8601 "PT1H2M3S"
      else if (/^P(T.*)?$/i.test(str)) {
        const m = str.match(/^P(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i);
        const h = parseInt(m?.[1] || '0', 10);
        const mi = parseInt(m?.[2] || '0', 10);
        const se = parseInt(m?.[3] || '0', 10);
        seconds = h * 3600 + mi * 60 + se;
      }
      // nombre sous forme de string
      else if (/^\d+$/.test(str)) {
        seconds = parseInt(str, 10);
      } else {
        // on renvoie tel quel si inconnu
        return str;
      }
    } else {
      return String(value);
    }

    const pad = (n: number) => n.toString().padStart(2, '0');
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  }
}
