import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { MessageModule } from 'primeng/message';
import { Doctor, CreateDoctor, ExperienceLevel } from '../../../core/models/doctor.model';
import { SPECIALTIES, SPECIALTY_LABELS, Specialty } from '../../../core/models/room.model';

@Component({
  selector: 'app-doctor-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, SelectModule, DatePickerModule, MessageModule],
  template: `
    <form [formGroup]="form" class="space-y-5">
      <div class="form-field">
        <label class="form-label">Nome <span class="text-danger">*</span></label>
        <input pInputText formControlName="name" class="w-full" placeholder="Nome completo" />
        @if (f['name'].invalid && f['name'].touched) {
          <p-message severity="error" text="Nome obrigatório" styleClass="mt-1" />
        }
      </div>
      <div class="form-field">
        <label class="form-label">Data de nascimento <span class="text-danger">*</span></label>
        <p-datepicker formControlName="birthDate" dateFormat="dd/mm/yy" [showIcon]="true"
          [maxDate]="maxDate" placeholder="DD/MM/AAAA" class="w-full" />
        @if (f['birthDate'].invalid && f['birthDate'].touched) {
          <p-message severity="error" text="Data de nascimento obrigatória" styleClass="mt-1" />
        }
      </div>
      <div class="form-field">
        <label class="form-label">Especialidade <span class="text-danger">*</span></label>
        <p-select formControlName="specialty" [options]="specialtyOptions"
          optionLabel="label" optionValue="value" placeholder="Seleccionar" class="w-full" />
        @if (f['specialty'].invalid && f['specialty'].touched) {
          <p-message severity="error" text="Especialidade obrigatória" styleClass="mt-1" />
        }
      </div>
      <div class="form-field">
        <label class="form-label">Nível de experiência <span class="text-danger">*</span></label>
        <p-select formControlName="experienceLevel" [options]="expOptions"
          optionLabel="label" optionValue="value" placeholder="Seleccionar" class="w-full" />
        @if (f['experienceLevel'].invalid && f['experienceLevel'].touched) {
          <p-message severity="error" text="Nível de experiência obrigatório" styleClass="mt-1" />
        }
      </div>
    </form>
  `,
})
export class DoctorFormComponent implements OnInit {
  @Input() doctor: Doctor | null = null;
  private readonly fb = inject(FormBuilder);

  maxDate = new Date();
  specialtyOptions = SPECIALTIES.map(s => ({ label: SPECIALTY_LABELS[s], value: s as Specialty }));
  expOptions = [
    { label: 'Alto',  value: 'HIGH'   as ExperienceLevel },
    { label: 'Médio', value: 'MEDIUM' as ExperienceLevel },
    { label: 'Baixo', value: 'LOW'    as ExperienceLevel },
  ];

  form = this.fb.group({
    name:            ['', [Validators.required, Validators.minLength(2)]],
    birthDate:       [null as Date | null, Validators.required],
    specialty:       [null as string | null, Validators.required],
    experienceLevel: ['MEDIUM' as ExperienceLevel, Validators.required],
  });

  get f() { return this.form.controls; }

  ngOnInit(): void {
    if (this.doctor) {
      this.form.patchValue({
        name: this.doctor.name,
        birthDate: new Date(this.doctor.birthDate),
        specialty: this.doctor.specialty,
        experienceLevel: this.doctor.experienceLevel,
      });
    }
  }

  getValue(): CreateDoctor | null {
    if (this.form.invalid) { this.form.markAllAsTouched(); return null; }
    const v = this.form.value;
    return {
      name: v.name as string,
      birthDate: (v.birthDate as Date).toISOString().split('T')[0],
      specialty: v.specialty as string,
      experienceLevel: v.experienceLevel as ExperienceLevel,
    };
  }
}
