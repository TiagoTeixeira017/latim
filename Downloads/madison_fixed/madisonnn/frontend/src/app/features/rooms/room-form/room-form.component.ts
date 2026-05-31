import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { MessageModule } from 'primeng/message';
import { Room, CreateRoom, SPECIALTIES, SPECIALTY_LABELS, Specialty } from '../../../core/models/room.model';

@Component({
  selector: 'app-room-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, MultiSelectModule, SelectModule, MessageModule],
  template: `
    <form [formGroup]="form" class="space-y-5">
      <div class="form-field">
        <label class="form-label">Nome da sala <span class="text-danger">*</span></label>
        <input pInputText formControlName="name" class="w-full" placeholder="Ex: OR-1" />
        @if (f['name'].invalid && f['name'].touched) {
          <p-message severity="error" text="Nome obrigatório" styleClass="mt-1" />
        }
      </div>
      <div class="form-field">
        <label class="form-label">Especialidades suportadas <span class="text-danger">*</span></label>
        <p-multiselect formControlName="supportedSpecialties" [options]="specialtyOptions"
          optionLabel="label" optionValue="value" placeholder="Seleccionar especialidades"
          [showClear]="true" class="w-full" />
        @if (f['supportedSpecialties'].invalid && f['supportedSpecialties'].touched) {
          <p-message severity="error" text="Pelo menos uma especialidade obrigatória" styleClass="mt-1" />
        }
      </div>
      <div class="form-field">
        <label class="form-label">Disponibilidade</label>
        <p-select formControlName="available" [options]="availableOptions"
          optionLabel="label" optionValue="value" class="w-full" />
      </div>
    </form>
  `,
})
export class RoomFormComponent implements OnInit {
  @Input() room: Room | null = null;
  private readonly fb = inject(FormBuilder);

  specialtyOptions = SPECIALTIES.map(s => ({ label: SPECIALTY_LABELS[s], value: s as Specialty }));
  availableOptions = [
    { label: 'Disponível',   value: true  },
    { label: 'Indisponível', value: false },
  ];

  form = this.fb.group({
    name:                 ['', [Validators.required, Validators.minLength(1)]],
    supportedSpecialties: [[] as Specialty[], Validators.required],
    available:            [true],
  });

  get f() { return this.form.controls; }
  ngOnInit(): void { if (this.room) this.form.patchValue(this.room); }

  getValue(): CreateRoom | null {
    if (this.form.invalid) { this.form.markAllAsTouched(); return null; }
    const v = this.form.value;
    return { name: v.name as string, supportedSpecialties: v.supportedSpecialties as Specialty[], available: v.available as boolean };
  }
}
