import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { Patient, CreatePatient, Sex } from '../../../core/models/patient.model';

@Component({
  selector: 'app-patient-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, SelectModule, MessageModule],
  template: `
    <form [formGroup]="form" class="space-y-5">
      <div class="form-field">
        <label class="form-label">Nome <span class="text-danger">*</span></label>
        <input pInputText formControlName="name" class="w-full" placeholder="Nome completo" />
        @if (f['name'].invalid && f['name'].touched) {
          <p-message severity="error" text="Nome obrigatório (mín. 2 caracteres)" styleClass="mt-1" />
        }
      </div>
      <div class="form-field">
        <label class="form-label">Idade <span class="text-danger">*</span></label>
        <p-select formControlName="age" [options]="ageOptions" optionLabel="label" optionValue="value"
          placeholder="Seleccionar idade" [filter]="true" [showClear]="true" class="w-full" />
        @if (f['age'].invalid && f['age'].touched) {
          <p-message severity="error" text="Idade inválida" styleClass="mt-1" />
        }
      </div>
      <div class="form-field">
        <label class="form-label">Sexo <span class="text-danger">*</span></label>
        <p-select formControlName="sex" [options]="sexOptions" optionLabel="label" optionValue="value"
          placeholder="Seleccionar" class="w-full" />
        @if (f['sex'].invalid && f['sex'].touched) {
          <p-message severity="error" text="Sexo obrigatório" styleClass="mt-1" />
        }
      </div>
    </form>
  `,
})
export class PatientFormComponent implements OnInit {
  @Input() patient: Patient | null = null;
  private readonly fb = inject(FormBuilder);

  ageOptions = Array.from({ length: 131 }, (_, i) => ({
    label: i === 0 ? '< 1 ano' : `${i} anos`,
    value: i,
  }));

  sexOptions = [
    { label: 'Masculino', value: 'MALE'   as Sex },
    { label: 'Feminino',  value: 'FEMALE' as Sex },
    { label: 'Outro',     value: 'OTHER'  as Sex },
  ];

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    age:  [null as number | null, [Validators.required, Validators.min(0), Validators.max(130)]],
    sex:  [null as Sex | null, Validators.required],
  });

  get f() { return this.form.controls; }
  ngOnInit(): void { if (this.patient) this.form.patchValue(this.patient); }

  getValue(): CreatePatient | null {
    if (this.form.invalid) { this.form.markAllAsTouched(); return null; }
    const v = this.form.value;
    return { name: v.name as string, age: v.age as number, sex: v.sex as Sex };
  }
}
