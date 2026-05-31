import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SurgeryStatus } from '../../../core/models/surgery.model';

const CONFIG: Record<SurgeryStatus, { label: string; cls: string }> = {
  SCHEDULED: { label: 'Agendado',  cls: 'bg-green-50 text-success border border-green-200' },
  PENDING:   { label: 'Pendente',  cls: 'bg-yellow-50 text-warning border border-yellow-200' },
  CANCELLED: { label: 'Cancelado', cls: 'bg-red-50 text-danger border border-red-200' },
};

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium {{ cfg.cls }}">
      {{ cfg.label }}
    </span>
  `,
})
export class StatusBadgeComponent {
  @Input({ required: true }) set status(v: SurgeryStatus) { this.cfg = CONFIG[v] ?? CONFIG.PENDING; }
  cfg = CONFIG.PENDING;
}
