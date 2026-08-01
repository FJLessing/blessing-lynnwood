import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'lastWordFancy',
})
export class LastWordFancyPipe implements PipeTransform {
  transform(value: string): string {
    return (
      value.split(' ').slice(0, -1).join(' ') +
      ' <span class="font-secondary">' +
      value.split(' ').slice(-1) +
      '</span>'
    );
  }
}
