import { Component, Input, Output, EventEmitter, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { SidePanelComponent } from '../../../shared/components/side-panel/side-panel.component';
import { SurgeryFormComponent } from '../surgery-form/surgery-form.component';
import { SurgeryService } from '../../../core/services/surgery.service';
import { Surgery } from '../../../core/models/surgery.model';

@Component({
  selector: 'app-surgery-side-panel',
  standalone: true,
  imports: [CommonModule, SidePanelComponent, SurgeryFormComponent],
  template: `
    <app-side-panel
      [title]="surgery ? 'Editar Cirurgia' : 'Nova Cirurgia'"
      [(visible)]="visible"
      [saving]="saving"
      (visibleChange)="visibleChange.emit($event)"
      (saved)="save()"
      (closed)="closed.emit()"
    >
      @if (visible) {
        <app-surgery-form #formRef [surgery]="surgery" />
      }
    </app-side-panel>
  `,
})
export class SurgerySidePanelComponent {
  @Input() surgery: Surgery | null = null;
  @Input()  visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() saved  = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  @ViewChild('formRef') formRef!: SurgeryFormComponent;

  saving = false;
  private readonly surgeryService  = inject(SurgeryService);
  private readonly messageService  = inject(MessageService);

  save(): void {
    const value = this.formRef?.getValue();
    if (!value) return;

    this.saving = true;
    const req = this.surgery
      ? this.surgeryService.update(this.surgery.id, value)
      : this.surgeryService.create(value);

    req.subscribe({
      next: () => {
        this.saving = false;
        this.visible = false;
        this.visibleChange.emit(false);
        this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Cirurgia guardada com sucesso' });
        this.saved.emit();
      },
      error: () => { this.saving = false; },
    });
  }
}
