import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'urgencyLabel', standalone: true })
export class UrgencyLabelPipe implements PipeTransform {
  transform(level: number): string {
    if (level >= 9) return 'Crítica';
    if (level >= 7) return 'Alta';
    if (level >= 5) return 'Moderada';
    if (level >= 3) return 'Baixa';
    return 'Mínima';
  }
}
