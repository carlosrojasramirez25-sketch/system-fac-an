import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { TipoDocumentoApi, type TipoDocumento } from '../../core/catalogos/tipo-documento.api';
import { ProductoApi, type Producto } from '../../core/productos/producto.api';
import { CategoriaApi, type Categoria } from '../../core/categorias/categoria.api';
import { ClienteApi, type Cliente } from '../../core/clientes/cliente.api';
import { VentaApi, type AvailableAdvance } from '../../core/ventas/venta.api';
import { environment } from '../../../environments/environment';

interface Product { id: string; name: string; price: number; category: string; categoryId: string | null; imageUrl: string | null; }
interface CartItem { product: Product; qty: number; price: number; }

@Component({
  selector: 'app-punto-venta-page',
  imports: [FormsModule, DecimalPipe],
  template: `
    <div class="grid gap-3 xl:h-[calc(100dvh-2.5rem)] xl:grid-cols-[minmax(0,1fr)_auto] xl:grid-rows-[auto_minmax(0,1fr)] xl:overflow-hidden">
      <section class="flex flex-col gap-3 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-sm xl:col-start-1 xl:row-start-1" (contextmenu)="openPosFieldsMenu($event)">
        <div class="grid gap-3 pt-1 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_170px_150px_auto]">
          <div class="sm:col-span-2 xl:col-span-1">
            <div class="relative">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">{{ isRucDoc() ? 'RUC (11 dígitos)' : 'DNI (8 dígitos)' }}</span>
              <input [ngModel]="docInput()" (ngModelChange)="onDocNumberChange($event)" (focus)="docFocused.set(true)" (blur)="hideDocOptions()" (keydown)="onDocKeydown($event)" [attr.placeholder]="isRucDoc() ? 'Ingresar RUC (11 dígitos)...' : 'Ingresar DNI (8 dígitos)...'" autocomplete="off" inputmode="numeric" [attr.maxlength]="docMaxLen()"
                class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
              @if (docFocused() && docMatches().length > 0) {
                <div class="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_10px_30px_-10px_rgba(15,23,42,0.25)]">
                  @for (c of docMatches(); track c.doc; let i = $index) {
                    <button type="button" (mousedown)="selectClient(c)" (mouseenter)="docActiveIndex.set(i)" class="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-blue-50/70" [class.bg-blue-50]="docActiveIndex() === i">
                      <span class="font-medium text-slate-900">{{ c.doc }}</span>
                      <span class="truncate text-xs text-slate-500">{{ c.name }}</span>
                    </button>
                  }
                </div>
              }
            </div>
            @if (docNumber() && !docValid()) {
              <span class="mt-1.5 block px-1 text-[11px] text-amber-600">Debe tener {{ docMaxLen() }} dígitos.</span>
            }
          </div>
          @if (showDocType()) {
            <label class="relative block self-end">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Comprobante</span>
              <select [ngModel]="docType()" (ngModelChange)="docType.set($event); onDocTypeChange()" class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                @for (td of docTypes(); track td.codigo) {
                  <option [value]="td.codigo">{{ td.descripcion }}</option>
                }
              </select>
            </label>
          }
          @if (showSeries()) {
            <div class="relative self-end">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500">Serie</span>
              <div class="flex h-11 w-full items-center rounded-xl border border-slate-200/80 bg-slate-50/50 px-3.5 text-sm font-semibold tracking-wide text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">{{ series() }}</div>
            </div>
          }
        </div>

        <div class="flex flex-wrap items-center gap-x-4 gap-y-4 rounded-xl border border-slate-100 bg-white px-3 pb-3 pt-4">
          @if (showPaymentType()) {
            <div class="inline-flex h-11 items-center self-end rounded-xl border border-slate-200/80 bg-slate-50/60 p-1 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <button type="button" (click)="paymentType.set('contado')" class="inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold transition" [class.bg-blue-600]="paymentType() === 'contado'" [class.text-white]="paymentType() === 'contado'" [class.shadow-sm]="paymentType() === 'contado'" [class.text-slate-600]="paymentType() !== 'contado'" [class.hover:text-slate-900]="paymentType() !== 'contado'">Contado</button>
              <button type="button" (click)="paymentType.set('credito')" class="inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold transition" [class.bg-blue-600]="paymentType() === 'credito'" [class.text-white]="paymentType() === 'credito'" [class.shadow-sm]="paymentType() === 'credito'" [class.text-slate-600]="paymentType() !== 'credito'" [class.hover:text-slate-900]="paymentType() !== 'credito'">Cr?dito</button>
            </div>
          }
          @if (showIssueDate()) {
            <label class="relative">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Fecha de emisi?n</span>
              <input type="date" [ngModel]="issueDate()" (ngModelChange)="issueDate.set($event)"
                class="peer h-11 min-w-[170px] rounded-xl border border-slate-200/80 bg-white px-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>
          }

          @if (showDiscount()) {
            <label class="relative">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Descuento</span>
              <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">S/</span>
              <input #discInput type="text" inputmode="decimal" [value]="discount() ? formatMoneyStr(discount()) : ''" (blur)="setDiscount($any($event.target).value); discInput.value = discount() ? formatMoneyStr(discount()) : ''" placeholder="0.00"
                class="peer h-11 w-[140px] rounded-xl border border-slate-200/80 bg-white pl-9 pr-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>
          }
          @if (showRegisterClient()) {
            <button type="button" class="inline-flex h-11 items-center justify-center gap-2 self-end whitespace-nowrap sm:ml-auto rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(5,150,105,.85)] transition hover:bg-emerald-700">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21C7.043 21 4.862 20.355 3 19.234Z"/></svg>
              Registrar cliente
            </button>
          }
        </div>
      </section>

        <section class="rounded-2xl border border-blue-100/80 bg-blue-50/40 p-3 shadow-sm sm:p-4 xl:col-start-1 xl:row-start-2 xl:min-h-0 xl:overflow-y-auto">
          <div class="flex flex-col gap-3 pt-1 sm:flex-row sm:items-end">
            <label class="relative flex-1">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Buscar producto</span>
              <svg class="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
              <input [ngModel]="query()" (ngModelChange)="query.set($event)" type="text" placeholder="Nombre o c?digo..."
                class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white pl-10 pr-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>
            <label class="relative sm:w-[240px]">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Categor?a</span>
              <select [ngModel]="category()" (ngModelChange)="category.set($event)" class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="Todos">Todas las categor?as</option>
                @for (c of categories(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
              </select>
            </label>
            <button type="button" class="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,.8)] transition hover:bg-blue-700">
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
              Crear producto
            </button>
          </div>

          <div class="mt-3 grid gap-2.5 [grid-template-columns:repeat(auto-fill,minmax(180px,1fr))]">
            @for (p of filtered(); track p.id) {
              <button type="button" (click)="add(p)" class="group flex cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
                <div class="flex items-start justify-between gap-2">
                  <div class="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-xs font-bold text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-700">
                    @if (p.imageUrl) { <img [src]="p.imageUrl" [alt]="p.name" class="h-full w-full object-cover" /> }
                    @else { {{ p.name.slice(0,2).toUpperCase() }} }
                  </div>
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">{{ p.category || 'Sin categor?a' }}</span>
                </div>
                <p class="m-0 mt-3 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-slate-900">{{ p.name }}</p>
                <div class="mt-3 flex items-center justify-between">
                  <span class="text-[15px] font-extrabold text-slate-900">S/ {{ p.price | number:'1.2-2' }}</span>
                  <span class="grid h-7 w-7 place-items-center rounded-md bg-blue-600 text-white shadow-sm transition group-hover:bg-blue-700">
                    <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
                  </span>
                </div>
              </button>
            } @empty {
              <div class="col-span-full rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center text-sm text-slate-500">
                {{ loadingProducts() ? 'Cargando productos...' : 'No se encontraron productos.' }}
              </div>
            }
          </div>
        </section>

        <aside class="relative flex w-full flex-col rounded-2xl border border-slate-200/70 bg-white shadow-sm xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:h-full xl:min-h-0 xl:overflow-hidden xl:w-[var(--ticket-w)]" [style.--ticket-w.px]="ticketWidth()">
          <div class="absolute inset-y-0 left-0 z-10 hidden w-2 cursor-col-resize xl:block" (mousedown)="startTicketResize($event)" title="Arrastra para cambiar ancho">
            <div class="absolute inset-y-6 left-0 w-px bg-slate-200/80"></div>
          </div>
          <div class="border-b border-slate-100 px-4 py-3">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="m-0 text-[15px] font-bold text-slate-900">Venta actual</h2>
                <p class="m-0 mt-0.5 text-xs text-slate-500">{{ count() }} artículo(s)</p>
              </div>
              @if (cart().length) {
                <button type="button" (click)="clear()" class="mr-14 text-xs font-semibold text-red-500 hover:text-red-600">Vaciar</button>
              }
            </div>
          </div>

          <div class="overflow-auto px-4 py-3 xl:min-h-0 xl:flex-1 [scrollbar-gutter:stable]">
            @if (!cart().length) {
              <div class="flex h-full min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-5 text-center">
                <div class="grid h-12 w-12 place-items-center rounded-xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"/></svg>
                </div>
                <p class="m-0 mt-3 text-sm font-semibold text-slate-700">Carrito vacío</p>
                <p class="m-0 mt-1 text-xs text-slate-500">Selecciona productos para iniciar una venta.</p>
              </div>
            } @else {
              <div class="w-max min-w-full space-y-2.5 pr-1">
                @for (item of cart(); track item.product.id) {
                  <div class="w-full rounded-2xl border border-sky-100 bg-sky-50/70 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-sky-200 hover:bg-sky-50">
                    <div class="flex items-start justify-between gap-2">
                      <p class="m-0 min-w-[180px] max-w-[260px] pr-2 text-[13px] font-semibold leading-5 text-slate-800">{{ item.product.name }}</p>
                        <button type="button" (click)="remove(item.product.id)" class="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-500" aria-label="Quitar">
                          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>
                        </button>
                      </div>
                      <div class="mt-2 pb-0.5">
                        <div class="flex items-end gap-3 pt-1.5 pr-1">
                          <label class="relative block w-[118px] shrink-0">
                            <span class="pointer-events-none absolute left-2.5 top-0 z-[1] -translate-y-1/2 bg-white px-1 text-[10px] font-semibold uppercase tracking-[0.06em] leading-none text-slate-500">Precio</span>
                            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">S/</span>
                            <input #priceInput type="text" inputmode="decimal" [value]="formatMoneyStr(item.price)" (blur)="setPrice(item.product.id, $any($event.target).value); priceInput.value = formatMoneyStr(item.price)"
                              class="h-9 w-full rounded-xl border border-slate-200/80 bg-white pl-8 pr-2.5 text-[13px] font-medium text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
                          </label>
                          <div class="relative shrink-0">
                            <span class="pointer-events-none absolute left-1/2 top-0 z-[1] -translate-x-1/2 -translate-y-1/2 bg-white px-1 text-[10px] font-semibold uppercase tracking-[0.06em] leading-none text-slate-500">Cant.</span>
                            <div class="inline-flex h-9 items-center rounded-xl border border-slate-200/80 bg-white p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                              <button type="button" (click)="dec(item.product.id)" class="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" aria-label="Disminuir">
                                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" d="M5 12h14"/></svg>
                              </button>
                              <span class="min-w-7 px-1 text-center text-[13px] font-semibold text-slate-800">{{ item.qty }}</span>
                              <button type="button" (click)="inc(item.product.id)" class="grid h-8 w-8 place-items-center rounded-lg text-blue-600 transition hover:bg-blue-50 hover:text-blue-700" aria-label="Aumentar">
                                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" d="M12 5v14m7-7H5"/></svg>
                              </button>
                            </div>
                          </div>
                          <div class="shrink-0 pb-0.5 pl-1 text-right">
                            <p class="m-0 text-[10px] font-medium uppercase tracking-[0.04em] text-slate-400">Importe</p>
                            <p class="m-0 mt-0.5 whitespace-nowrap text-sm font-bold text-slate-900">S/ {{ item.price * item.qty | number:'1.2-2' }}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                }
              </div>
            }
          </div>

          @if (isFactura() && (advances().length || advancesLoading())) {
            <div class="border-t border-slate-100 px-4 py-3">
              <div class="mb-2 flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-[0.06em] text-slate-500">Anticipos disponibles</span>
                @if (advancesLoading()) { <span class="text-[11px] text-slate-400">Cargando...</span> }
                @else if (advanceSelections().length) { <button type="button" (click)="clearAdvances()" class="text-[11px] font-semibold text-red-500 hover:text-red-600">Quitar todos</button> }
              </div>
              @if (advances().length) {
                <div class="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                  @for (adv of advances(); track adv.id) {
                    <div class="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1.5">
                      <input type="checkbox" [checked]="isAdvanceSelected(adv)" (change)="toggleAdvance(adv, $any($event.target).checked)" class="h-4 w-4 accent-blue-600" />
                      <div class="min-w-0 flex-1">
                        <p class="m-0 text-[12px] font-semibold text-slate-800">{{ adv.numero }}</p>
                        <p class="m-0 text-[10px] text-slate-500">Disp. S/ {{ toNum(adv.disponible) | number:'1.2-2' }}</p>
                      </div>
                      <input type="number" min="0" step="0.01" [ngModel]="selectedAdvanceAmount(adv)" (ngModelChange)="setAdvanceAmount(adv, $event)" [disabled]="!isAdvanceSelected(adv)" class="h-8 w-20 rounded border border-slate-200 bg-white px-2 text-right text-[12px] font-semibold text-slate-800 outline-none focus:border-blue-400 disabled:opacity-50" />
                    </div>
                  }
                </div>
              }
            </div>
          }
          <div class="border-t border-slate-100 px-4 py-3">
            <div class="space-y-1.5 text-sm">
              <div class="flex justify-between text-slate-500"><span>Subtotal</span><span>S/ {{ subtotal() | number:'1.2-2' }}</span></div>
              <div class="flex justify-between font-medium text-red-600"><span>Descuento</span><span>- S/ {{ discountAmount() | number:'1.2-2' }}</span></div>
              <div class="flex justify-between text-slate-500"><span>IGV (18%)</span><span>S/ {{ igv() | number:'1.2-2' }}</span></div>
              @if (advanceApplied() > 0) {
                <div class="flex justify-between font-medium text-emerald-700"><span>Anticipos</span><span>- S/ {{ advanceApplied() | number:'1.2-2' }}</span></div>
              }
              <div class="mt-1 flex items-center justify-between border-t border-slate-200 pt-3"><span class="text-base font-bold text-slate-800">Total</span><span class="text-2xl font-extrabold tracking-[-0.02em] text-slate-900">S/ {{ total() | number:'1.2-2' }}</span></div>
              @if (advanceApplied() > 0) {
                <div class="flex justify-between text-[13px] font-bold text-emerald-700"><span>Saldo a pagar</span><span>S/ {{ amountDue() | number:'1.2-2' }}</span></div>
              }
            </div>
            @if (saleError()) { <p class="m-0 mt-2 rounded bg-red-50 px-3 py-2 text-[12px] text-red-700">{{ saleError() }}</p> }
            @if (saleSuccess()) { <p class="m-0 mt-2 rounded bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{{ saleSuccess() }}</p> }
            <button type="button" (click)="cobrar()" [disabled]="savingSale() || !cart().length || !docValid()" class="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,.8)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
              {{ savingSale() ? 'Guardando venta...' : 'Cobrar venta' }}
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"/></svg>
            </button>
          </div>
        </aside>
    @if (posFieldsMenu(); as menu) {
      <div class="fixed inset-0 z-40" (click)="closePosFieldsMenu()" (contextmenu)="$event.preventDefault(); closePosFieldsMenu()"></div>
      <div class="fixed z-50 min-w-[220px] rounded-md border border-slate-300 bg-white py-1 shadow-xl" [style.left.px]="menu.x" [style.top.px]="menu.y" (click)="$event.stopPropagation()">
        <div class="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">Mostrar campos</div>
        <button type="button" (click)="togglePosField('showDocType')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Comprobante</span><span class="text-xs text-emerald-600">{{ showDocType() ? '?' : '' }}</span></button>
        <button type="button" (click)="togglePosField('showSeries')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Serie</span><span class="text-xs text-emerald-600">{{ showSeries() ? '?' : '' }}</span></button>
        <button type="button" (click)="togglePosField('showPaymentType')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Contado / Cr?dito</span><span class="text-xs text-emerald-600">{{ showPaymentType() ? '?' : '' }}</span></button>
        <button type="button" (click)="togglePosField('showIssueDate')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Fecha de emisi?n</span><span class="text-xs text-emerald-600">{{ showIssueDate() ? '?' : '' }}</span></button>
        <button type="button" (click)="togglePosField('showDiscount')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Descuento</span><span class="text-xs text-emerald-600">{{ showDiscount() ? '?' : '' }}</span></button>
        <button type="button" (click)="togglePosField('showRegisterClient')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Registrar cliente</span><span class="text-xs text-emerald-600">{{ showRegisterClient() ? '?' : '' }}</span></button>
      </div>
    }
    </div>
  `,
})
export class PuntoVentaPage {
  private readonly tipoDocumentoApi = inject(TipoDocumentoApi);
  private readonly productoApi = inject(ProductoApi);
  private readonly categoriaApi = inject(CategoriaApi);
  private readonly clienteApi = inject(ClienteApi);
  private readonly ventaApi = inject(VentaApi);

  readonly query = signal('');
  readonly category = signal('Todos');
  readonly cart = signal<CartItem[]>([]);
  readonly products = signal<Product[]>([]);
  readonly categories = signal<Categoria[]>([]);
  readonly loadingProducts = signal(false);
  private readonly ticketWidthStorageKey = 'pos.ticketWidth';
  readonly ticketWidth = signal(this.readTicketWidth());
  private resizingTicket = false;
  private resizeStartX = 0;
  private resizeStartWidth = 420;
  readonly docTypes = signal<TipoDocumento[]>([
    { codigo: '03', descripcion: 'BOLETA', sigla: 'B', codigo_sunat: '03', activo: true },
    { codigo: '01', descripcion: 'FACTURA', sigla: 'F', codigo_sunat: '01', activo: true },
  ]);
  readonly docType = signal('03');
  readonly docNumber = signal('');
  readonly customerName = signal('');
  readonly docInput = signal('');
  readonly docActiveIndex = signal(-1);
  readonly paymentType = signal<'contado' | 'credito'>('contado');
  readonly selectedDocType = computed(() => this.docTypes().find((t) => t.codigo === this.docType()) ?? null);
  private readonly norm = (v: string | null | undefined) => (v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  readonly docKind = computed<'FACTURA' | 'BOLETA' | 'NOTA_VENTA' | 'PROFORMA' | 'OTRO'>(() => {
    const sel = this.selectedDocType();
    const text = this.norm(`${sel?.codigo ?? ''} ${sel?.codigo_sunat ?? ''} ${sel?.sigla ?? ''} ${sel?.descripcion ?? ''} ${this.docType()}`);
    const sigla = this.norm(sel?.sigla);
    if (text.includes('NOTA') && text.includes('VENTA')) return 'NOTA_VENTA';
    if (text.includes('PROFORMA') || sigla === 'PF') return 'PROFORMA';
    if (text.includes('01') || text.includes('FACTURA') || sigla === 'F') return 'FACTURA';
    if (text.includes('03') || text.includes('BOLETA') || sigla === 'B') return 'BOLETA';
    return 'OTRO';
  });
  readonly isRucDoc = computed(() => {
    const k = this.docKind();
    return k === 'FACTURA' || k === 'NOTA_VENTA' || k === 'PROFORMA';
  });
  readonly isFactura = computed(() => this.docKind() === 'FACTURA');
  readonly isSunatDoc = computed(() => this.docKind() === 'FACTURA' || this.docKind() === 'BOLETA');
  readonly docMaxLen = computed(() => (this.isRucDoc() ? 11 : 8));
  readonly docValid = computed(() => this.docNumber().length === this.docMaxLen());
  readonly series = signal('');
  readonly seriesList = signal<any[]>([]);
  readonly issueDate = signal((() => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  })());
  readonly docFocused = signal(false);
  readonly showDocType = signal(true);
  readonly showSeries = signal(true);
  readonly showPaymentType = signal(true);
  readonly showIssueDate = signal(true);
  readonly showDiscount = signal(true);
  readonly showRegisterClient = signal(true);
  readonly posFieldsMenu = signal<{ x: number; y: number } | null>(null);
  readonly clients = signal<{ id: string; doc: string; name: string; type: 'boleta' | 'factura' }[]>([]);
  readonly selectedClientId = signal<string | null>(null);
  readonly savingSale = signal(false);
  readonly saleError = signal('');
  readonly saleSuccess = signal('');
  readonly advances = signal<AvailableAdvance[]>([]);
  readonly advanceSelections = signal<{ id: string; monto: number }[]>([]);
  readonly advancesLoading = signal(false);
  private advancesDoc = '';
  readonly docMatches = computed(() => {
    const raw = this.docInput().trim().toLowerCase();
    const q = raw.replace(/\D/g, '');
    const type = this.isRucDoc() ? 'factura' : 'boleta';
    if (!raw) return [];
    return this.clients().filter((c) => {
      if (c.type !== type) return false;
      const docMatch = q ? c.doc.startsWith(q) : false;
      const nameMatch = c.name.toLowerCase().includes(raw) || (!!q && c.doc.includes(q));
      return docMatch || nameMatch;
    }).slice(0, 8);
  });

  constructor() {
    this.tipoDocumentoApi.list().subscribe({
      next: (rows) => {
        const active = rows.filter((r) => r.activo);
        const norm = (v: string | null | undefined) => (v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
        const keep = (r: TipoDocumento) => {
          const code = (r.codigo ?? '').trim();
          const sunat = (r.codigo_sunat ?? '').trim();
          const name = norm(r.descripcion);
          const sigla = norm(r.sigla);
          if (code === '01' || code === '03' || sunat === '01' || sunat === '03') return true;
          if (name.includes('NOTA') && name.includes('VENTA')) return true;
          if (name.includes('PROFORMA')) return true;
          if (sigla === 'NV' || sigla === 'PF') return true;
          return false;
        };
        const rank = (r: TipoDocumento) => {
          const code = (r.codigo ?? '').trim();
          const sunat = (r.codigo_sunat ?? '').trim();
          const name = norm(r.descripcion);
          if (code === '03' || sunat === '03' || name.includes('BOLETA')) return 0;
          if (code === '01' || sunat === '01' || name.includes('FACTURA')) return 1;
          if (name.includes('NOTA') && name.includes('VENTA')) return 2;
          if (name.includes('PROFORMA')) return 3;
          return 9;
        };
        const filtered = active
          .filter(keep)
          .filter((r, i, arr) => arr.findIndex((x) => (x.codigo || '') === (r.codigo || '')) === i)
          .sort((a, b) => rank(a) - rank(b) || (a.descripcion || '').localeCompare(b.descripcion || ''));
        const list = filtered;
        if (list.length) {
          this.docTypes.set(list);
          if (!list.some((r) => r.codigo === this.docType())) this.docType.set(list[0].codigo);
        }
        this.loadSeries();
      },
    });
    this.categoriaApi.list().subscribe({ next: (rows) => this.categories.set(rows.filter((c) => c.activo)) });
    this.loadProducts();
    this.loadClients();
  }

  private defaultSeries(): string {
    switch (this.docKind()) {
      case 'FACTURA': return 'F001';
      case 'BOLETA': return 'B001';
      case 'NOTA_VENTA': return 'NV01';
      case 'PROFORMA': return 'PF01';
      default: return '001';
    }
  }

  loadSeries(): void {
    if (!this.isSunatDoc()) {
      this.seriesList.set([]);
      this.series.set(this.defaultSeries());
      return;
    }
    const tipo = this.docType();
    this.ventaApi.getSeries(tipo).subscribe({
      next: (rows) => {
        this.seriesList.set(rows ?? []);
        this.series.set(rows?.[0]?.serie ?? this.defaultSeries());
      },
      error: () => { this.seriesList.set([]); this.series.set(this.defaultSeries()); },
    });
  }

  loadClients(): void {
    this.clienteApi.list().subscribe({
      next: (rows) => this.clients.set((rows ?? []).filter((c) => c.activo).map((c) => this.toPosClient(c))),
      error: () => this.clients.set([]),
    });
  }

  private toPosClient(c: Cliente): { id: string; doc: string; name: string; type: 'boleta' | 'factura' } {
    const isRuc = c.tipo_doc_codigo === '6' || c.nro_doc?.length === 11;
    return { id: String(c.id), doc: c.nro_doc ?? '', name: c.razon_social ?? c.nombre_comercial ?? '', type: isRuc ? 'factura' : 'boleta' };
  }

  loadProducts(): void {
    this.loadingProducts.set(true);
    this.productoApi.list({ page: 1, limit: 100, activo: true }).subscribe({
      next: (res) => {
        this.products.set(res.data.map((p) => ({
          id: String(p.id),
          name: p.descripcion,
          price: Number(p.precio_venta ?? 0),
          category: p.categoria?.nombre ?? '',
          categoryId: p.categoria?.id ? String(p.categoria.id) : (p.categoria_id ? String(p.categoria_id) : null),
          imageUrl: this.imgUrl(p.imagen_url),
        })));
        this.loadingProducts.set(false);
      },
      error: () => { this.products.set([]); this.loadingProducts.set(false); },
    });
  }

  imgUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    const base = environment.apiUrl.replace(/\/api\/?$/, '');
    return base + url;
  }

  startTicketResize(event: MouseEvent): void {
    event.preventDefault();
    this.resizingTicket = true;
    this.resizeStartX = event.clientX;
    this.resizeStartWidth = this.ticketWidth();
    const onMove = (e: MouseEvent) => {
      if (!this.resizingTicket) return;
      const next = this.resizeStartWidth + (this.resizeStartX - e.clientX);
      const width = Math.min(760, Math.max(280, next));
      this.ticketWidth.set(width);
      localStorage.setItem(this.ticketWidthStorageKey, String(width));
    };
    const onUp = () => {
      this.resizingTicket = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  private readTicketWidth(): number {
    if (typeof localStorage === 'undefined') return 420;
    const raw = Number(localStorage.getItem(this.ticketWidthStorageKey));
    if (!Number.isFinite(raw) || raw <= 0) return 420;
    return Math.min(760, Math.max(280, raw));
  }

  openPosFieldsMenu(event: MouseEvent): void {
    event.preventDefault();
    const menuW = 230;
    const menuH = 280;
    const x = Math.min(event.clientX, window.innerWidth - menuW - 8);
    const y = Math.min(event.clientY, window.innerHeight - menuH - 8);
    this.posFieldsMenu.set({ x, y });
  }
  closePosFieldsMenu(): void { this.posFieldsMenu.set(null); }
  togglePosField(key: 'showDocType' | 'showSeries' | 'showPaymentType' | 'showIssueDate' | 'showDiscount' | 'showRegisterClient'): void {
    this[key].update((v) => !v);
  }

  @HostListener('document:click')
  onDocumentClick(): void { this.closePosFieldsMenu(); }
  @HostListener('window:scroll')
  onWindowScroll(): void { this.closePosFieldsMenu(); }
  @HostListener('window:resize')
  onWindowResize(): void { this.closePosFieldsMenu(); }
  @HostListener('document:keydown.escape')
  onEscape(): void { this.closePosFieldsMenu(); }

  onDocTypeChange(): void {
    this.docNumber.set('');
    this.customerName.set('');
    this.docInput.set('');
    this.selectedClientId.set(null);
    this.clearAdvanceState();
    this.loadSeries();
  }

  onDocNumberChange(value: string): void {
    const digits = value.replace(/\D/g, '');
    const max = this.isRucDoc() ? 11 : 8;
    const next = digits.slice(0, max);
    this.docInput.set(next);
    this.docActiveIndex.set(0);
    this.docNumber.set(next);
    const type = this.isRucDoc() ? 'factura' : 'boleta';
    const exact = this.clients().find((c) => c.type === type && c.doc === next);
    this.customerName.set(exact ? exact.name : '');
    this.selectedClientId.set(exact ? exact.id : null);
    if (next.length === max) this.loadAdvances();
    else this.clearAdvanceState();
  }

  onDocKeydown(event: KeyboardEvent): void {
    const options = this.docMatches();
    if (!options.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.docFocused.set(true);
      this.docActiveIndex.update((i) => (i + 1) % options.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.docFocused.set(true);
      this.docActiveIndex.update((i) => (i <= 0 ? options.length - 1 : i - 1));
      return;
    }
    if (event.key === 'Enter') {
      const idx = this.docActiveIndex();
      if (idx >= 0 && idx < options.length) {
        event.preventDefault();
        this.selectClient(options[idx]);
      }
      return;
    }
    if (event.key === 'Escape') {
      this.docFocused.set(false);
      this.docActiveIndex.set(-1);
    }
  }

  selectClient(c: { id: string; doc: string; name: string }): void {
    this.docNumber.set(c.doc);
    this.customerName.set(c.name);
    this.docInput.set(`${c.doc} - ${c.name}`);
    this.selectedClientId.set(c.id);
    this.docFocused.set(false);
    this.docActiveIndex.set(-1);
    this.loadAdvances();
  }

  hideDocOptions(): void {
    setTimeout(() => this.docFocused.set(false), 120);
  }

  readonly filtered = computed(() => {
    const q = this.query().toLowerCase().trim();
    const c = this.category();
    return this.products().filter((p) => (c === 'Todos' || p.categoryId === c) && (!q || p.name.toLowerCase().includes(q)));
  });
  readonly subtotal = computed(() => this.cart().reduce((s, i) => s + i.price * i.qty, 0));
  readonly discount = signal(0);
  readonly discountAmount = computed(() => Math.min(this.subtotal(), Math.max(0, Number(this.discount()) || 0)));
  readonly total = computed(() => +Math.max(0, this.subtotal() - this.discountAmount()).toFixed(2));
  readonly taxable = computed(() => +(this.total() / 1.18).toFixed(2));
  readonly igv = computed(() => +(this.total() - this.taxable()).toFixed(2));
  readonly advanceApplied = computed(() => +Math.min(this.total(), this.advanceSelections().reduce((s, a) => s + (Number(a.monto) || 0), 0)).toFixed(2));
  readonly amountDue = computed(() => +Math.max(0, this.total() - this.advanceApplied()).toFixed(2));
  readonly count = computed(() => this.cart().reduce((s, i) => s + i.qty, 0));

  add(product: Product): void {
    const items = this.cart();
    const found = items.find((i) => i.product.id === product.id);
    this.cart.set(found ? items.map((i) => i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i) : [...items, { product, qty: 1, price: product.price }]);
  }

  cobrar(): void {
    this.saleError.set(''); this.saleSuccess.set('');
    if (!this.cart().length) { this.saleError.set('Agrega al menos un producto.'); return; }
    if (!this.docValid()) { this.saleError.set(`Ingresa un ${this.isRucDoc() ? 'RUC' : 'DNI'} válido.`); return; }
    const type = this.isRucDoc() ? 'factura' : 'boleta';
    const doc = this.docNumber();
    const clientId = this.selectedClientId() ?? this.clients().find((c) => c.type === type && c.doc === doc)?.id ?? null;
    if (!clientId) { this.saleError.set('Selecciona un cliente registrado (usa el buscador del documento).'); return; }
    let remainingAdvance = this.total();
    const anticipos = this.advanceSelections()
      .filter((a) => Number(a.monto) > 0)
      .map((a) => {
        const monto = +Math.max(0, Math.min(Number(a.monto) || 0, remainingAdvance)).toFixed(2);
        remainingAdvance = +(remainingAdvance - monto).toFixed(2);
        return { anticipo_venta_id: Number(a.id), monto };
      })
      .filter((a) => a.monto > 0);
    const anticipoTotal = anticipos.reduce((s, a) => s + a.monto, 0);
    if (anticipoTotal > this.total() + 0.02) {
      this.saleError.set('Los anticipos superan el total de la venta.');
      return;
    }
    if (this.paymentType() === 'credito' && this.amountDue() <= 0.02) {
      this.saleError.set('Si los anticipos cubren el total, selecciona pago al contado.');
      return;
    }

    const detalles = this.cart().map((i) => {
      const precio = +(Number(i.price) || 0).toFixed(6);
      const cantidad = +(Number(i.qty) || 0);
      return {
        producto_id: Number(i.product.id),
        descripcion: i.product.name,
        unidad_codigo: 'NIU',
        cantidad,
        valor_unitario: +(precio / 1.18).toFixed(6),
        precio_unitario: precio,
        afectacion_igv: 'GRAVADO',
      };
    });

    const payload: any = {
      cliente_id: Number(clientId),
      tipo_documento_codigo: this.docType(),
      serie: this.series(),
      fecha_emision: new Date(this.issueDate() + 'T00:00:00').toISOString(),
      moneda: 'PEN',
      forma_pago: this.paymentType() === 'credito' ? 'CREDITO' : 'CONTADO',
      descuento_global: this.discountAmount(),
      anticipos: anticipos.length ? anticipos : undefined,
      cuotas: this.paymentType() === 'credito' ? [{ numero: 1, fecha_vence: this.dueDateStr(), monto: this.amountDue() }] : undefined,
      detalles,
    };

    this.savingSale.set(true);
    this.ventaApi.create(payload).subscribe({
      next: (res: any) => {
        this.savingSale.set(false);
        const serie = res?.serie ?? this.series();
        const corr = res?.correlativo != null ? String(res.correlativo).padStart(8, '0') : '';
        this.saleSuccess.set(`Venta registrada: ${serie}-${corr}`.replace(/-$/, ''));
        this.cart.set([]);
        this.discount.set(0);
        this.advanceSelections.set([]);
        this.loadAdvances();
      },
      error: (err) => {
        this.savingSale.set(false);
        this.saleError.set(err?.error?.message || err?.error?.error || 'No se pudo registrar la venta.');
      },
    });
  }
  loadAdvances(): void {
    const doc = this.docNumber();
    if (!this.isFactura() || doc.length !== 11) { this.clearAdvanceState(); return; }
    this.advancesDoc = doc;
    this.advancesLoading.set(true);
    this.ventaApi.getAdvances({ cliente_nro_doc: doc, moneda: 'PEN' }).subscribe({
      next: (rows) => {
        if (this.advancesDoc !== doc || !this.isFactura()) return;
        this.advances.set(rows ?? []);
        this.advanceSelections.set([]);
        this.advancesLoading.set(false);
      },
      error: () => {
        if (this.advancesDoc !== doc) return;
        this.advances.set([]);
        this.advanceSelections.set([]);
        this.advancesLoading.set(false);
      },
    });
  }

  clearAdvanceState(): void {
    this.advancesDoc = '';
    this.advances.set([]);
    this.advanceSelections.set([]);
    this.advancesLoading.set(false);
  }

  clearAdvances(): void { this.advanceSelections.set([]); }

  isAdvanceSelected(adv: AvailableAdvance): boolean {
    return this.advanceSelections().some((s) => s.id === String(adv.id));
  }

  selectedAdvanceAmount(adv: AvailableAdvance): number {
    return this.advanceSelections().find((s) => s.id === String(adv.id))?.monto ?? this.toNum(adv.disponible);
  }

  toggleAdvance(adv: AvailableAdvance, checked: boolean): void {
    const id = String(adv.id);
    if (!checked) {
      this.advanceSelections.update((rows) => rows.filter((s) => s.id !== id));
      return;
    }
    const others = this.advanceSelections().filter((s) => s.id !== id).reduce((s, a) => s + a.monto, 0);
    const available = this.toNum(adv.disponible);
    const monto = +Math.max(0, Math.min(available, this.total() - others)).toFixed(2);
    if (monto <= 0) {
      this.saleError.set('El total de la venta ya está cubierto por otros anticipos.');
      return;
    }
    this.saleError.set('');
    this.advanceSelections.update((rows) => [...rows.filter((s) => s.id !== id), { id, monto }]);
  }

  setAdvanceAmount(adv: AvailableAdvance, value: string | number): void {
    const id = String(adv.id);
    const others = this.advanceSelections().filter((s) => s.id !== id).reduce((s, a) => s + a.monto, 0);
    const max = Math.max(0, Math.min(this.toNum(adv.disponible), this.total() - others));
    const monto = +Math.max(0, Math.min(max, Number(value) || 0)).toFixed(2);
    this.advanceSelections.update((rows) => rows.map((s) => s.id === id ? { ...s, monto } : s));
  }

  toNum(v: unknown): number { const n = Number(v); return Number.isFinite(n) ? n : 0; }

  private dueDateStr(): string {
    const d = new Date(this.issueDate() + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return this.issueDate();
    d.setDate(d.getDate() + 30);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  inc(id: string): void { this.cart.update((items) => items.map((i) => i.product.id === id ? { ...i, qty: i.qty + 1 } : i)); }
  dec(id: string): void { this.cart.update((items) => items.map((i) => i.product.id === id ? { ...i, qty: i.qty - 1 } : i).filter((i) => i.qty > 0)); }
  remove(id: string): void { this.cart.update((items) => items.filter((i) => i.product.id !== id)); }
  clear(): void { this.cart.set([]); this.advanceSelections.set([]); this.saleError.set(''); }
  setPrice(id: string, value: number | string): void {
    const price = Math.max(0, Number(value) || 0);
    this.cart.update((items) => items.map((i) => i.product.id === id ? { ...i, price } : i));
  }

  setDiscount(value: number | string): void {
    this.discount.set(Math.max(0, Number(value) || 0));
  }

  formatMoneyStr(value: number | string | null | undefined): string {
    const n = Number(value ?? 0);
    const v = Math.max(0, Number.isFinite(n) ? n : 0);
    return v.toFixed(2);
  }
}

