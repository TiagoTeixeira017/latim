import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { SliderModule } from 'primeng/slider';
import { MessageModule } from 'primeng/message';
import { DatePickerModule } from 'primeng/datepicker';
import { PatientService } from '../../../core/services/patient.service';
import { Patient } from '../../../core/models/patient.model';
import { Surgery, SurgeryType, CreateSurgery } from '../../../core/models/surgery.model';
import { SPECIALTIES, SPECIALTY_LABELS, Specialty } from '../../../core/models/room.model';

/** Cross-field validator: if isFixed=true, scheduledStart is required */
function fixedRequiresTime(ctrl: AbstractControl): ValidationErrors | null {
  const isFixed = ctrl.get('isFixed')?.value;
  const start   = ctrl.get('scheduledStart')?.value;
  if (isFixed && !start) {
    ctrl.get('scheduledStart')?.setErrors({ required: true });
    return { fixedRequiresTime: true };
  }
  if (!isFixed) {
    const current = ctrl.get('scheduledStart')?.errors;
    if (current?.['required']) {
      ctrl.get('scheduledStart')?.setErrors(null);
    }
  }
  return null;
}

@Component({
  selector: 'app-surgery-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    InputTextModule, InputNumberModule, SelectModule, SliderModule,
    MessageModule, DatePickerModule,
  ],
  template: `
    <form [formGroup]="form" class="space-y-5">

      <div class="form-field">
        <label class="form-label">Tipo de cirurgia <span class="text-danger">*</span></label>
        <p-select formControlName="type" [options]="typeOptions"
          optionLabel="label" optionValue="value" class="w-full" />
      </div>

      <div class="form-field">
        <label class="form-label">Paciente <span class="text-danger">*</span></label>
        <p-select formControlName="patientId" [options]="patients"
          optionLabel="name" optionValue="id"
          placeholder="Seleccionar paciente" [filter]="true" filterBy="name"
          [showClear]="true" class="w-full" />
        @if (f['patientId'].invalid && f['patientId'].touched) {
          <p-message severity="error" text="Paciente obrigatório" styleClass="mt-1" />
        }
      </div>

      <div class="form-field">
        <label class="form-label">Especialidade <span class="text-danger">*</span></label>
        <p-select formControlName="specialty" [options]="specialtyOptions"
          optionLabel="label" optionValue="value"
          placeholder="Seleccionar especialidade" class="w-full" />
        @if (f['specialty'].invalid && f['specialty'].touched) {
          <p-message severity="error" text="Especialidade obrigatória" styleClass="mt-1" />
        }
      </div>

      <div class="form-field">
        <label class="form-label">Duração (minutos) <span class="text-danger">*</span></label>
        <p-inputnumber formControlName="duration" [min]="1" [max]="600"
          [showButtons]="true" buttonLayout="horizontal"
          decrementButtonIcon="pi pi-minus" incrementButtonIcon="pi pi-plus"
          class="w-full" />
      </div>

      <div class="form-field">
        <label class="form-label">
          Nível de urgência
          <span class="text-text-muted font-normal">({{ f['urgencyLevel'].value ?? 1 }}/10)</span>
        </label>
        <p-inputnumber formControlName="urgencyLevel" [min]="1" [max]="10"
          [showButtons]="true" buttonLayout="horizontal"
          decrementButtonIcon="pi pi-minus" incrementButtonIcon="pi pi-plus"
          class="w-full" />
      </div>

      <div class="form-field">
        <label class="form-label">
          Risco de adiamento
          <span class="text-text-muted font-normal">({{ (f['delayRisk'].value ?? 0) | number:'1.2-2' }})</span>
        </label>
        <p-slider formControlName="delayRisk" [min]="0" [max]="1" [step]="0.05" class="w-full mt-2" />
      </div>

      <!-- Agendamento fixo -->
      <div class="rounded-xl border p-4 space-y-4 transition-colors"
           [class.border-amber-400]="f['isFixed'].value"
           [class.bg-amber-50]="f['isFixed'].value"
           [class.border-border]="!f['isFixed'].value"
           [class.bg-surface-50]="!f['isFixed'].value">

        <div class="flex items-center gap-2 mb-1">
          <i class="pi pi-lock text-sm" [class.text-amber-600]="f['isFixed'].value" [class.text-text-muted]="!f['isFixed'].value"></i>
          <p class="text-xs font-semibold uppercase tracking-wide"
             [class.text-amber-700]="f['isFixed'].value"
             [class.text-text-muted]="!f['isFixed'].value">
            Agendamento fixo
          </p>
        </div>

        <div class="form-field !mb-0">
          <label class="form-label">
            Data e hora de início
            @if (f['isFixed'].value) { <span class="text-danger">*</span> }
          </label>
          <p-datepicker formControlName="scheduledStart"
            [showTime]="true" [hourFormat]="'24'"
            placeholder="Seleccionar data e hora…"
            dateFormat="dd/mm/yy"
            [showClear]="true"
            class="w-full" />
          @if (f['isFixed'].value && f['scheduledStart'].invalid && f['scheduledStart'].touched) {
            <p-message severity="error"
              text="Uma hora é obrigatória quando a cirurgia está fixada" styleClass="mt-1" />
          }
          @if (!f['isFixed'].value) {
            <p class="text-xs text-text-muted mt-1">
              Opcional — deixe em branco para o optimizador decidir.
            </p>
          }
        </div>

        <div class="form-field !mb-0">
          <label class="form-label">Fixar cirurgia</label>
          <p-select formControlName="isFixed" [options]="fixedOptions"
            optionLabel="label" optionValue="value" class="w-full" />
          <p class="text-xs mt-1"
             [class.text-amber-700]="f['isFixed'].value"
             [class.text-text-muted]="!f['isFixed'].value">
            @if (f['isFixed'].value) {
              Esta cirurgia não será movida pelo optimizador.
            } @else {
              O optimizador pode mover esta cirurgia.
            }
          </p>
        </div>
      </div>

    </form>
  `,
})
export class SurgeryFormComponent implements OnInit {
  @Input() surgery: Surgery | null = null;

  private readonly fb             = inject(FormBuilder);
  private readonly patientService = inject(PatientService);

  patients: Patient[] = [];

  typeOptions = [
    { label: 'Electiva', value: 'ELECTIVE' as SurgeryType },
    { label: 'Urgente',  value: 'URGENT'   as SurgeryType },
  ];

  specialtyOptions = SPECIALTIES.map(s => ({ label: SPECIALTY_LABELS[s], value: s as Specialty }));

  fixedOptions = [
    { label: 'Não fixada (o optimizador pode mover)', value: false },
    { label: 'Fixada (hora imutável)',                 value: true  },
  ];

  form = this.fb.group(
    {
      type:           ['ELECTIVE' as SurgeryType, Validators.required],
      patientId:      [null as string | null, Validators.required],
      specialty:      [null as string | null, Validators.required],
      duration:       [60,  [Validators.required, Validators.min(1)]],
      urgencyLevel:   [5,   [Validators.required, Validators.min(1), Validators.max(10)]],
      delayRisk:      [0.3, [Validators.required, Validators.min(0), Validators.max(1)]],
      isFixed:        [false],
      scheduledStart: [null as Date | null],
    },
    { validators: fixedRequiresTime },
  );

  get f() { return this.form.controls; }

  ngOnInit(): void {
    this.patientService.getAllUnpaged().subscribe(r => { this.patients = r.data; });
    if (this.surgery) {
      this.form.patchValue({
        type:           this.surgery.type,
        patientId:      this.surgery.patientId,
        specialty:      this.surgery.specialty,
        duration:       this.surgery.duration,
        urgencyLevel:   this.surgery.urgencyLevel,
        delayRisk:      this.surgery.delayRisk,
        isFixed:        this.surgery.isFixed,
        scheduledStart: this.surgery.scheduledStart ? new Date(this.surgery.scheduledStart) : null,
      });
    }
  }

  getValue(): CreateSurgery | null {
    this.form.markAllAsTouched();
    this.form.updateValueAndValidity();
    if (this.form.invalid) return null;

    const v = this.form.value;
    const scheduledStart = v.scheduledStart
      ? (v.scheduledStart as Date).toISOString()
      : null;

    return {
      type:           v.type as SurgeryType,
      patientId:      v.patientId as string,
      specialty:      v.specialty as string,
      duration:       v.duration as number,
      urgencyLevel:   v.urgencyLevel as number,
      delayRisk:      v.delayRisk as number,
      isFixed:        v.isFixed as boolean,
      scheduledStart,
    };
  }
}
