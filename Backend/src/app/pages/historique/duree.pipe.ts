import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'dureeFormat',
  standalone: true
})
export class DureeFormatPipe implements PipeTransform {
  transform(value: string): string {
    if (!value) return '-';

    const regex = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/;
    const match = value.match(regex);

    if (!match) return value;

    const [, hours, minutes, seconds] = match;

    const result = [
      hours ? `${hours}h` : '',
      minutes ? `${minutes}m` : '',
      seconds ? `${seconds}s` : ''
    ]
    .filter(Boolean)
    .join(' ');

    return result || '-';
  }
}
