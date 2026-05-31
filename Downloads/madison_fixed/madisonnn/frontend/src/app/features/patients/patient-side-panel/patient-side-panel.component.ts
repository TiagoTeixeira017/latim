import { Component, Input, Output, EventEmitter, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { SidePanelComponent } from '../../../shared/components/side-panel/side-panel.component';
import { PatientFormComponent } from '../patient-form/patient-form.component';
import { PatientService } from '../../../core/services/patient.service';
import { Patient } from '../../../core/models/patient.model';

@Component({
  selector: 'app-patient-side-panel',
  standalone: true,
  imports: [CommonModule, SidePanelComponent, PatientFormComponent],
  template: `
    <app-side-panel
      [title]="patient ? 'Editar Paciente' : 'Novo Paciente'"
      [(visible)]="visible"
      [saving]="saving"
      (visibleChange)="visibleChange.emit($event)"
      (saved)="save()"
      (closed)="closed.emit()"
    >
      @if (visible) {
        <app-patient-form #formRef [patient]="patient" />
      }
    </app-side-panel>
  `,
})
export class PatientSidePanelComponent {
  @Input() patient: Patient | null = null;
  @Input()  visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() saved  = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  @ViewChild('formRef') formRef!: PatientFormComponent;
  saving = false;
  private readonly svc = inject(PatientService);
  private readonly ms  = inject(MessageService);

  save(): void {
    const value = this.formRef?.getValue();
    if (!value) return;
    this.saving = true;
    const req = this.patient ? this.svc.update(this.patient.id, value) : this.svc.create(value);
    req.subscribe({
      next: () => {
        this.saving = false; this.visible = false;
        this.visibleChange.emit(false);
        this.ms.add({ severity: 'success', summary: 'Sucesso', detail: 'Paciente guardado com sucesso' });
        this.saved.emit();
      },
      error: () => { this.saving = false; },
    });
  }
}
