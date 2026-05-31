import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DrawerModule } from 'primeng/drawer';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-side-panel',
  standalone: true,
  imports: [CommonModule, DrawerModule, ButtonModule],
  template: `
    <p-drawer
      [visible]="internalVisible"
      [header]="title"
      position="right"
      [style]="{ width: width }"
      [closeOnEscape]="!saving"
      (onHide)="onHide()"
    >
      <ng-content></ng-content>
      <ng-template pTemplate="footer">
        <div class="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <p-button label="Cancelar" severity="secondary" [outlined]="true"
            [disabled]="saving" (onClick)="cancel()" />
          <p-button label="Guardar" icon="pi pi-check"
            [loading]="saving" (onClick)="onSaveClick()" />
        </div>
      </ng-template>
    </p-drawer>
  `,
})
export class SidePanelComponent implements OnChanges {
  @Input({ required: true }) title = '';
  @Input() width = '480px';
  @Input() saving = false;
  @Input()  visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() saved  = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  internalVisible = false;
  private _pendingClose = false;

  ngOnChanges(): void {
    this.internalVisible = this.visible;
    if (!this.saving && this._pendingClose) {
      this._pendingClose = false;
      this._doClose();
    }
  }

  onSaveClick(): void { this.saved.emit(); }
  cancel(): void { this._doClose(); }
  onHide(): void {
    if (this.saving) { this.internalVisible = true; return; }
    this._doClose();
  }
  private _doClose(): void {
    this.internalVisible = false;
    this.visible = false;
    this.visibleChange.emit(false);
    this.closed.emit();
  }
}
