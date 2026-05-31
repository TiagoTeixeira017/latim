import { Component, Input, Output, EventEmitter, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { SidePanelComponent } from '../../../shared/components/side-panel/side-panel.component';
import { DoctorFormComponent } from '../doctor-form/doctor-form.component';
import { DoctorService } from '../../../core/services/doctor.service';
import { Doctor } from '../../../core/models/doctor.model';

@Component({
  selector: 'app-doctor-side-panel',
  standalone: true,
  imports: [CommonModule, SidePanelComponent, DoctorFormComponent],
  template: `
    <app-side-panel [title]="doctor ? 'Editar Médico' : 'Novo Médico'"
      [(visible)]="visible" [saving]="saving"
      (visibleChange)="visibleChange.emit($event)" (saved)="save()" (closed)="closed.emit()">
      @if (visible) { <app-doctor-form #formRef [doctor]="doctor" /> }
    </app-side-panel>
  `,
})
export class DoctorSidePanelComponent {
  @Input() doctor: Doctor | null = null;
  @Input()  visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() saved  = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  @ViewChild('formRef') formRef!: DoctorFormComponent;

  saving = false;
  private readonly svc = inject(DoctorService);
  private readonly ms  = inject(MessageService);

  save(): void {
    const value = this.formRef?.getValue(); if (!value) return;
    this.saving = true;
    const req = this.doctor ? this.svc.update(this.doctor.id, value) : this.svc.create(value);
    req.subscribe({
      next: () => {
        this.saving = false; this.visible = false; this.visibleChange.emit(false);
        this.ms.add({ severity: 'success', summary: 'Sucesso', detail: 'Médico guardado com sucesso' });
        this.saved.emit();
      },
      error: () => { this.saving = false; },
    });
  }
}
