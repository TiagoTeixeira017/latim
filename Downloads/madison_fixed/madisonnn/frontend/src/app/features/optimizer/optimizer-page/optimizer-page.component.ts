import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { TabsModule } from 'primeng/tabs';
import { DialogModule } from 'primeng/dialog';
import { CardModule } from 'primeng/card';
import { CheckboxModule } from 'primeng/checkbox';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { OptimizationService, OptimizationLog, OptimizeResult } from '../../../core/services/optimization.service';

@Component({
  selector: 'app-optimizer-page',
  standalone: true,
  imports: [
    CommonModule, DatePipe, DecimalPipe, FormsModule,
    ButtonModule, TableModule, TagModule, TooltipModule,
    TabsModule, DialogModule, CardModule, CheckboxModule,
  ],
  template: `
    <div class="p-6 max-w-6xl">

      <!-- Cabeçalho -->
      <div class="mb-6">
        <div class="flex items-center gap-3 mb-1">
          <div class="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <i class="pi pi-microchip-ai text-white text-sm"></i>
          </div>
          <h1 class="text-xl font-semibold text-text-main">Otimizador MILP</h1>
          <span class="px-2 py-0.5 text-xs font-medium bg-primary-light text-primary rounded-full">v2.0 — PuLP/CBC</span>
        </div>
        <p class="text-sm text-text-muted ml-11">
          Motor de Programação Linear Inteira Mista que otimiza o agendamento de cirurgias
          respeitando todas as restrições operacionais e dando prioridade absoluta a emergências.
        </p>
      </div>

      <!-- Tabs -->
      <p-tabs [value]="activeTab()">
        <p-tablist>
          <p-tab value="executar" (click)="setTab('executar')" styleClass="px-5 py-3 text-sm font-medium">
            <i class="pi pi-play mr-2"></i>Executar
          </p-tab>
          <p-tab value="historico" (click)="setTab('historico')" styleClass="px-5 py-3 text-sm font-medium">
            <i class="pi pi-history mr-2"></i>Histórico
            @if (total() > 0) {
              <span class="ml-1.5 px-1.5 py-0.5 text-xs bg-surface border border-border rounded-full text-text-muted">{{ total() }}</span>
            }
          </p-tab>
          <p-tab value="comparar" (click)="setTab('comparar')" styleClass="px-5 py-3 text-sm font-medium">
            <i class="pi pi-chart-bar mr-2"></i>Comparar
          </p-tab>
        </p-tablist>

        <!-- ═══════════════════════════════════════════════
             TAB 1 — EXECUTAR
             ═══════════════════════════════════════════════ -->
        <p-tabpanel value="executar">
          <div class="pt-5 space-y-5">

            <!-- Card de execução -->
            <div class="bg-surface rounded-lg border border-border p-6">
              <div class="flex items-start justify-between gap-6 flex-wrap">
                <div class="flex-1 min-w-0">
                  <h2 class="text-sm font-semibold text-text-main mb-1">Correr otimizador agora</h2>
                  <p class="text-xs text-text-muted leading-relaxed">
                    O modelo MILP (PuLP/CBC) resolve o problema de agendamento com garantias de otimalidade.
                    Cirurgias marcadas como <strong>fixadas</strong> são tratadas como restrições duras e nunca são alteradas.
                    Emergências têm prioridade absoluta via pesos na função objetivo.
                  </p>
                  <div class="flex flex-wrap gap-4 mt-3 text-xs text-text-muted">
                    <span class="flex items-center gap-1.5"><i class="pi pi-clock text-primary"></i> Janela de 14 dias</span>
                    <span class="flex items-center gap-1.5"><i class="pi pi-bolt text-primary"></i> MILP/CBC ≤ 45 s</span>
                    <span class="flex items-center gap-1.5"><i class="pi pi-sort-amount-down text-primary"></i> Urgentes primeiro</span>
                    <span class="flex items-center gap-1.5"><i class="pi pi-lock text-primary"></i> Fixas respeitadas</span>
                  </div>

                  <div class="flex items-center gap-2 mt-4">
                    <p-checkbox [(ngModel)]="forceRerun" [binary]="true" inputId="forceRerun" />
                    <label for="forceRerun" class="text-xs text-text-muted cursor-pointer">
                      Forçar recalculo completo (ignora estado atual)
                    </label>
                  </div>
                </div>
                <p-button label="Correr Otimizador" icon="pi pi-microchip-ai"
                  [loading]="running()" [disabled]="running()" size="large"
                  (onClick)="runNow()" />
              </div>

              @if (lastResult()) {
                <div class="mt-5 pt-5 border-t border-border">
                  <div class="flex items-center gap-2 mb-3">
                    <p class="text-xs font-medium text-text-muted">Resultado da última execução</p>
                    @if (lastResult()!.method) {
                      <span class="px-1.5 py-0.5 text-xs bg-primary-light text-primary rounded font-medium">
                        {{ lastResult()!.method }}
                      </span>
                    }
                  </div>
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div class="bg-primary-light rounded-md p-3 text-center">
                      <div class="text-2xl font-bold text-primary">{{ lastResult()!.scheduledCount }}</div>
                      <div class="text-xs text-text-muted mt-0.5">Agendadas</div>
                    </div>
                    <div class="bg-red-50 rounded-md p-3 text-center">
                      <div class="text-2xl font-bold text-danger">{{ lastResult()!.failedCount }}</div>
                      <div class="text-xs text-text-muted mt-0.5">Sem slot</div>
                    </div>
                    <div class="bg-yellow-50 rounded-md p-3 text-center">
                      <div class="text-2xl font-bold text-warning">{{ lastResult()!.objectiveValue | number:'1.1-2' }}</div>
                      <div class="text-xs text-text-muted mt-0.5">Valor objectivo</div>
                    </div>
                    <div class="bg-surface rounded-md border border-border p-3 text-center">
                      <div class="text-2xl font-bold text-text-main">{{ lastResult()!.durationMs }} ms</div>
                      <div class="text-xs text-text-muted mt-0.5">Duração</div>
                    </div>
                  </div>
                  @if (lastResult()!.errorMsg) {
                    <div class="mt-3 p-3 bg-red-50 rounded-md border border-red-200 text-xs text-danger">
                      <i class="pi pi-exclamation-triangle mr-1"></i>{{ lastResult()!.errorMsg }}
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Descrição técnica do modelo MILP -->
            <div class="bg-surface rounded-lg border border-border p-6">
              <h2 class="text-sm font-semibold text-text-main mb-4">Formulação MILP</h2>
              <div class="grid sm:grid-cols-3 gap-5 text-xs text-text-muted">
                <div class="flex gap-3">
                  <div class="flex-shrink-0 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold">1</div>
                  <div>
                    <p class="font-medium text-text-main mb-0.5">Hard constraints</p>
                    Cirurgias fixas bloqueiam os slots de médico e sala. Não sobreposição em sala
                    (+ turnaround de 20 min) e médico são restrições duras do modelo.
                  </div>
                </div>
                <div class="flex gap-3">
                  <div class="flex-shrink-0 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold">2</div>
                  <div>
                    <p class="font-medium text-text-main mb-0.5">Função objectivo</p>
                    Minimizar Σᵢ wᵢ × sᵢ onde wᵢ reflete urgência clínica.
                    Urgentes: (urgency+10)×2000. Eletivas: urgency×50.
                    Garantia de prioridade absoluta a emergências.
                  </div>
                </div>
                <div class="flex gap-3">
                  <div class="flex-shrink-0 w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold">3</div>
                  <div>
                    <p class="font-medium text-text-main mb-0.5">Solver CBC (PuLP)</p>
                    Solver de código aberto com limite de 45 s e gap de 2%.
                    Para instâncias grandes (N > 60), usa heurística greedy de fallback
                    com mesmas garantias de prioridade.
                  </div>
                </div>
              </div>
              <div class="mt-4 pt-4 border-t border-border text-xs text-text-muted space-y-1">
                <p><strong class="text-text-main">Função objectivo de avaliação (log):</strong>
                  F = 0,55 × W + 0,28 × I + 0,17 × O</p>
                <p class="text-text-muted/70">W = tempo espera total (min) · I = inatividade salas (min) · O = horas extra médicos (min)</p>
              </div>
            </div>
          </div>
        </p-tabpanel>

        <!-- ═══════════════════════════════════════════════
             TAB 2 — HISTÓRICO
             ═══════════════════════════════════════════════ -->
        <p-tabpanel value="historico">
          <div class="pt-5">
            <div class="bg-surface rounded-lg border border-border overflow-hidden">
              <div class="flex items-center justify-between px-4 py-3 border-b border-border">
                <div>
                  <h2 class="text-sm font-semibold text-text-main">Histórico do Otimizador</h2>
                  <p class="text-xs text-text-muted mt-0.5">Todas as execuções MILP registadas — clique para ver detalhes</p>
                </div>
                <div class="flex gap-2">
                  <p-button icon="pi pi-play" label="Nova execução" severity="primary" size="small"
                    [outlined]="true" (onClick)="setTab('executar')" />
                  <p-button icon="pi pi-refresh" severity="secondary" [outlined]="true"
                    size="small" pTooltip="Atualizar" (onClick)="loadLogs()" />
                </div>
              </div>

              <p-table [value]="logs()" [loading]="logsLoading()" [rows]="pageSize"
                [totalRecords]="total()" [lazy]="true" [paginator]="true"
                [rowsPerPageOptions]="[10,20,50]"
                paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
                currentPageReportTemplate="{first}–{last} de {totalRecords}" [showCurrentPageReport]="true"
                (onLazyLoad)="onLazyLoad($event)" styleClass="p-datatable-sm">
                <ng-template pTemplate="header">
                  <tr>
                    <th class="w-8"></th>
                    <th>Data / Hora</th>
                    <th>Disparado por</th>
                    <th>Status</th>
                    <th class="text-center">Agendadas</th>
                    <th class="text-center">Sem slot</th>
                    <th>Objectivo F</th>
                    <th>Duração</th>
                    <th class="text-center">Acções</th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-log>
                  <tr class="cursor-pointer hover:bg-primary-light/30 transition-colors" (click)="openDetail(log)">
                    <td>
                      @if (isSelected(log.id)) {
                        <i class="pi pi-check-circle text-primary text-sm"></i>
                      } @else {
                        <i class="pi pi-circle text-text-muted/30 text-sm"></i>
                      }
                    </td>
                    <td class="text-xs text-text-muted whitespace-nowrap">{{ log.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}</td>
                    <td class="text-sm">
                      <span class="flex items-center gap-1.5">
                        <i [class]="triggerIcon(log.triggeredBy) + ' text-xs text-text-muted'"></i>
                        {{ log.triggeredBy }}
                      </span>
                    </td>
                    <td><p-tag [value]="statusLabel(log.status)" [severity]="statusSeverity(log.status)" /></td>
                    <td class="text-center font-semibold text-primary">{{ log.scheduledCount ?? '—' }}</td>
                    <td class="text-center font-semibold"
                      [class.text-danger]="log.failedCount && log.failedCount > 0"
                      [class.text-text-muted]="!log.failedCount">
                      {{ log.failedCount ?? '—' }}
                    </td>
                    <td class="text-xs text-text-muted font-mono">
                      {{ log.objectiveValue !== null ? (log.objectiveValue | number:'1.2-2') : '—' }}
                    </td>
                    <td class="text-xs text-text-muted">{{ log.durationMs !== null ? log.durationMs + ' ms' : '—' }}</td>
                    <td class="text-center">
                      <div class="flex items-center justify-center gap-1" (click)="$event.stopPropagation()">
                        <p-button icon="pi pi-eye" severity="secondary" [text]="true" size="small"
                          pTooltip="Ver detalhes" (onClick)="openDetail(log)" />
                        <p-button icon="pi pi-check-square" severity="secondary" [text]="true" size="small"
                          pTooltip="Selecionar para comparar" (onClick)="toggleCompare(log)" />
                      </div>
                    </td>
                  </tr>
                  @if (log.errorMsg) {
                    <tr>
                      <td colspan="9" class="py-1 px-4">
                        <div class="text-xs text-danger bg-red-50 rounded px-2 py-1">
                          <i class="pi pi-exclamation-triangle mr-1"></i>{{ log.errorMsg }}
                        </div>
                      </td>
                    </tr>
                  }
                </ng-template>
                <ng-template pTemplate="emptymessage">
                  <tr><td colspan="9" class="text-center py-12 text-text-muted">
                    <i class="pi pi-history text-3xl block mb-2"></i>
                    Nenhuma execução registada.
                    <button class="text-primary underline ml-1" (click)="setTab('executar')">Correr o otimizador</button>
                    pela primeira vez.
                  </td></tr>
                </ng-template>
              </p-table>
            </div>
          </div>
        </p-tabpanel>

        <!-- ═══════════════════════════════════════════════
             TAB 3 — COMPARAR
             ═══════════════════════════════════════════════ -->
        <p-tabpanel value="comparar">
          <div class="pt-5 space-y-5">
            @if (selectedLogs().length < 2) {
              <div class="bg-surface rounded-lg border border-border p-10 text-center text-text-muted">
                <i class="pi pi-chart-bar text-4xl block mb-3 text-text-muted/30"></i>
                <p class="font-medium mb-1">Selecione 2 execuções para comparar</p>
                <p class="text-xs">No separador <strong>Histórico</strong>, clique no ícone
                  <i class="pi pi-check-square mx-1"></i> em duas linhas para as selecionar.</p>
                <p-button label="Ir para Histórico" icon="pi pi-history" severity="secondary"
                  [outlined]="true" size="small" class="mt-4 inline-block" (onClick)="setTab('historico')" />
              </div>
            } @else {
              <div class="grid sm:grid-cols-2 gap-5">
                @for (log of selectedLogs(); track log.id) {
                  <div class="bg-surface rounded-lg border-2 p-5"
                    [class.border-primary]="$index === 0"
                    [class.border-yellow-400]="$index === 1">
                    <div class="flex items-center justify-between mb-4">
                      <div>
                        <span class="px-2 py-0.5 text-xs font-bold rounded text-white"
                          [class.bg-primary]="$index === 0"
                          [class.bg-yellow-500]="$index === 1">
                          Execução {{ $index + 1 }}
                        </span>
                        <p class="text-xs text-text-muted mt-1">{{ log.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}</p>
                      </div>
                      <p-tag [value]="statusLabel(log.status)" [severity]="statusSeverity(log.status)" />
                    </div>
                    <p class="text-xs text-text-muted mb-3">{{ log.triggeredBy }}</p>
                    <div class="grid grid-cols-2 gap-3">
                      <div class="bg-primary-light/50 rounded p-3 text-center">
                        <div class="text-xl font-bold text-primary">{{ log.scheduledCount ?? '—' }}</div>
                        <div class="text-xs text-text-muted">Agendadas</div>
                      </div>
                      <div class="rounded p-3 text-center"
                        [class.bg-red-50]="log.failedCount && log.failedCount > 0"
                        [class.bg-surface]="!log.failedCount">
                        <div class="text-xl font-bold"
                          [class.text-danger]="log.failedCount && log.failedCount > 0"
                          [class.text-text-muted]="!log.failedCount">
                          {{ log.failedCount ?? '—' }}
                        </div>
                        <div class="text-xs text-text-muted">Sem slot</div>
                      </div>
                      <div class="bg-yellow-50 rounded p-3 text-center">
                        <div class="text-xl font-bold text-warning font-mono">
                          {{ log.objectiveValue !== null ? (log.objectiveValue | number:'1.2-2') : '—' }}
                        </div>
                        <div class="text-xs text-text-muted">Objectivo F</div>
                      </div>
                      <div class="bg-surface border border-border rounded p-3 text-center">
                        <div class="text-xl font-bold text-text-main">{{ log.durationMs ?? '—' }}<span class="text-xs font-normal ml-0.5">ms</span></div>
                        <div class="text-xs text-text-muted">Duração</div>
                      </div>
                    </div>
                  </div>
                }
              </div>

              <!-- Delta entre as duas execuções -->
              @if (selectedLogs().length === 2) {
                <div class="bg-surface rounded-lg border border-border p-5">
                  <h3 class="text-sm font-semibold text-text-main mb-4">
                    <i class="pi pi-arrows-h mr-2 text-primary"></i>Diferenças entre execuções
                  </h3>
                  <div class="grid sm:grid-cols-3 gap-4 text-sm">
                    <div class="p-3 rounded-lg border border-border text-center">
                      <div class="text-xs text-text-muted mb-1">Δ Agendadas</div>
                      <div class="text-2xl font-bold" [class]="deltaClass(delta('scheduledCount'))">
                        {{ deltaStr(delta('scheduledCount')) }}
                      </div>
                    </div>
                    <div class="p-3 rounded-lg border border-border text-center">
                      <div class="text-xs text-text-muted mb-1">Δ Objectivo F</div>
                      <div class="text-2xl font-bold font-mono" [class]="deltaClass(-delta('objectiveValue'))">
                        {{ deltaStr(delta('objectiveValue'), 2) }}
                      </div>
                      <div class="text-xs text-text-muted">(menor = melhor)</div>
                    </div>
                    <div class="p-3 rounded-lg border border-border text-center">
                      <div class="text-xs text-text-muted mb-1">Δ Duração (ms)</div>
                      <div class="text-2xl font-bold text-text-main">
                        {{ deltaStr(delta('durationMs')) }}
                      </div>
                    </div>
                  </div>
                </div>

                <div class="flex justify-end">
                  <p-button label="Limpar seleção" icon="pi pi-times" severity="secondary"
                    [outlined]="true" size="small" (onClick)="clearCompare()" />
                </div>
              }
            }
          </div>
        </p-tabpanel>
      </p-tabs>
    </div>

    <!-- ── Dialog de detalhe de execução ────────────────────────────────── -->
    <p-dialog [(visible)]="detailVisible" [modal]="true" [closable]="true"
      header="Detalhe da Execução" [style]="{ width: '560px' }" [draggable]="false">
      @if (detailLog()) {
        <div class="space-y-4 py-1">
          <div class="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p class="text-xs text-text-muted mb-0.5">Data / Hora</p>
              <p class="font-medium">{{ detailLog()!.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}</p>
            </div>
            <div>
              <p class="text-xs text-text-muted mb-0.5">Disparado por</p>
              <p class="font-medium">{{ detailLog()!.triggeredBy }}</p>
            </div>
            <div>
              <p class="text-xs text-text-muted mb-0.5">Status</p>
              <p-tag [value]="statusLabel(detailLog()!.status)" [severity]="statusSeverity(detailLog()!.status)" />
            </div>
            <div>
              <p class="text-xs text-text-muted mb-0.5">Duração</p>
              <p class="font-medium font-mono">{{ detailLog()!.durationMs }} ms</p>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-3">
            <div class="bg-primary-light rounded-lg p-3 text-center">
              <div class="text-2xl font-bold text-primary">{{ detailLog()!.scheduledCount ?? '—' }}</div>
              <div class="text-xs text-text-muted mt-0.5">Agendadas</div>
            </div>
            <div class="bg-red-50 rounded-lg p-3 text-center">
              <div class="text-2xl font-bold text-danger">{{ detailLog()!.failedCount ?? '—' }}</div>
              <div class="text-xs text-text-muted mt-0.5">Sem slot</div>
            </div>
            <div class="bg-yellow-50 rounded-lg p-3 text-center">
              <div class="text-2xl font-bold text-warning font-mono">
                {{ detailLog()!.objectiveValue !== null ? (detailLog()!.objectiveValue! | number:'1.2-2') : '—' }}
              </div>
              <div class="text-xs text-text-muted mt-0.5">Objectivo F</div>
            </div>
          </div>

          @if (detailLog()!.surgeryId) {
            <div>
              <p class="text-xs text-text-muted mb-0.5">Cirurgia despoletadora</p>
              <p class="text-xs font-mono bg-surface border border-border rounded px-2 py-1">{{ detailLog()!.surgeryId }}</p>
            </div>
          }

          @if (detailLog()!.errorMsg) {
            <div class="bg-red-50 border border-red-200 rounded-lg p-3">
              <p class="text-xs font-medium text-danger mb-1"><i class="pi pi-exclamation-triangle mr-1"></i>Erro</p>
              <p class="text-xs text-danger">{{ detailLog()!.errorMsg }}</p>
            </div>
          }

          <!-- Taxa de sucesso -->
          @if (detailLog()!.scheduledCount !== null && detailLog()!.failedCount !== null) {
            @let total = (detailLog()!.scheduledCount ?? 0) + (detailLog()!.failedCount ?? 0);
            @let pct = total > 0 ? ((detailLog()!.scheduledCount ?? 0) / total * 100) : 0;
            <div>
              <div class="flex justify-between text-xs mb-1">
                <span class="text-text-muted">Taxa de agendamento</span>
                <span class="font-medium text-text-main">{{ pct | number:'1.0-1' }}%</span>
              </div>
              <div class="h-2 bg-border rounded-full overflow-hidden">
                <div class="h-full bg-primary rounded-full transition-all" [style.width.%]="pct"></div>
              </div>
            </div>
          }
        </div>

        <ng-template pTemplate="footer">
          <div class="flex justify-between">
            <p-button label="Comparar" icon="pi pi-chart-bar" severity="secondary" [outlined]="true"
              size="small" (onClick)="addToCompare(detailLog()!); detailVisible = false" />
            <p-button label="Fechar" severity="secondary" size="small" (onClick)="detailVisible = false" />
          </div>
        </ng-template>
      }
    </p-dialog>
  `,
})
export class OptimizerPageComponent {
  private readonly svc = inject(OptimizationService);
  private readonly ms  = inject(MessageService);

  activeTab    = signal<'executar' | 'historico' | 'comparar'>('executar');
  running      = signal(false);
  lastResult   = signal<OptimizeResult | null>(null);
  logs         = signal<OptimizationLog[]>([]);
  total        = signal(0);
  logsLoading  = signal(false);
  page         = signal(1);
  pageSize     = 15;
  forceRerun   = false;

  // Detalhe dialog
  detailVisible = false;
  detailLog     = signal<OptimizationLog | null>(null);

  // Seleção para comparar (máx. 2)
  compareIds  = signal<Set<string>>(new Set());
  selectedLogs = computed(() => {
    const ids = this.compareIds();
    return this.logs().filter(l => ids.has(l.id));
  });

  constructor() { this.loadLogs(); }

  setTab(tab: 'executar' | 'historico' | 'comparar'): void {
    this.activeTab.set(tab);
    if (tab === 'historico' || tab === 'comparar') this.loadLogs();
  }

  runNow(): void {
    this.running.set(true);
    this.svc.runOptimizer('manual', this.forceRerun).subscribe({
      next: result => {
        this.running.set(false);
        this.lastResult.set(result);
        if (result.success) {
          this.ms.add({
            severity: 'success',
            summary: 'Otimização concluída',
            detail: `${result.scheduledCount} cirurgia(s) agendada(s) via ${result.method ?? 'MILP'} em ${result.durationMs} ms`,
            life: 6000,
          });
        } else {
          this.ms.add({ severity: 'error', summary: 'Erro', detail: result.errorMsg ?? 'Falha desconhecida' });
        }
        this.loadLogs();
      },
      error: err => {
        this.running.set(false);
        const msg = err?.error?.detail ?? 'Não foi possível contactar o otimizador. Verifique se o serviço Python está ativo.';
        this.ms.add({ severity: 'error', summary: 'Erro de ligação', detail: msg, life: 8000 });
      },
    });
  }

  loadLogs(): void {
    this.logsLoading.set(true);
    this.svc.getLogs({ page: this.page(), pageSize: this.pageSize }).subscribe({
      next: r => {
        this.logs.set(r.data ?? []);
        this.total.set(r.meta?.total ?? 0);
        this.logsLoading.set(false);
      },
      error: () => this.logsLoading.set(false),
    });
  }

  onLazyLoad(e: { first?: number | null; rows?: number | null }): void {
    const first = e.first ?? 0;
    const rows  = e.rows ?? this.pageSize;
    this.page.set(Math.floor(first / rows) + 1);
    this.loadLogs();
  }

  openDetail(log: OptimizationLog): void {
    this.detailLog.set(log);
    this.detailVisible = true;
  }

  toggleCompare(log: OptimizationLog): void {
    const ids = new Set(this.compareIds());
    if (ids.has(log.id)) {
      ids.delete(log.id);
    } else {
      if (ids.size >= 2) {
        this.ms.add({ severity: 'warn', summary: 'Máximo 2', detail: 'Remove uma execução antes de adicionar outra.' });
        return;
      }
      ids.add(log.id);
      if (ids.size === 2) {
        this.ms.add({ severity: 'info', summary: 'Pronto para comparar', detail: 'Vai para o separador Comparar.' });
      }
    }
    this.compareIds.set(ids);
  }

  addToCompare(log: OptimizationLog): void {
    this.toggleCompare(log);
    if (this.compareIds().size >= 1) this.setTab('comparar');
  }

  clearCompare(): void { this.compareIds.set(new Set()); }

  isSelected(id: string): boolean { return this.compareIds().has(id); }

  delta(field: keyof OptimizationLog): number {
    const [a, b] = this.selectedLogs();
    const va = Number(a?.[field] ?? 0);
    const vb = Number(b?.[field] ?? 0);
    return vb - va;
  }

  deltaStr(d: number, decimals = 0): string {
    const sign = d > 0 ? '+' : '';
    return sign + (decimals > 0 ? d.toFixed(decimals) : Math.round(d).toString());
  }

  deltaClass(d: number): string {
    if (d > 0) return 'text-primary';
    if (d < 0) return 'text-danger';
    return 'text-text-muted';
  }

  statusLabel(s: string): string {
    return s === 'SUCCESS' ? 'Sucesso' : s === 'FAILED' ? 'Falhou' : 'A correr';
  }

  statusSeverity(s: string): 'success' | 'danger' | 'info' {
    return s === 'SUCCESS' ? 'success' : s === 'FAILED' ? 'danger' : 'info';
  }

  triggerIcon(by: string): string {
    if (by === 'manual') return 'pi pi-user';
    if (by.startsWith('POST')) return 'pi pi-plus';
    if (by.startsWith('PUT')) return 'pi pi-pencil';
    if (by.startsWith('DELETE')) return 'pi pi-trash';
    return 'pi pi-bolt';
  }
}
