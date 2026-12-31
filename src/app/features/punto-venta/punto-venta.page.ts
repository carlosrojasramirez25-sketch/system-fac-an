import { Component, HostListener, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { TipoDocumentoApi, type TipoDocumento } from '../../core/catalogos/tipo-documento.api';
import { ProductoApi, type Producto } from '../../core/productos/producto.api';
import { CategoriaApi, type Categoria } from '../../core/categorias/categoria.api';
import { MarcaApi, type Marca } from '../../core/marcas/marca.api';
import { UnidadApi, type Unidad } from '../../core/unidades/unidad.api';
import { ProductoConceptoApi, type ProductoConcepto } from '../../core/producto-conceptos/producto-concepto.api';
import { ClienteApi, type Cliente, type CreateClientePayload, type TipoPersona } from '../../core/clientes/cliente.api';
import { ConsultaApi } from '../../core/consulta/consulta.api';
import { UbigeoApi, type Departamento, type Distrito, type Provincia } from '../../core/ubigeo/ubigeo.api';
import { VentaApi, type AvailableAdvance } from '../../core/ventas/venta.api';
import { AuthService } from '../../core/auth/auth.service';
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
              <button type="button" (click)="paymentType.set('credito')" class="inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold transition" [class.bg-blue-600]="paymentType() === 'credito'" [class.text-white]="paymentType() === 'credito'" [class.shadow-sm]="paymentType() === 'credito'" [class.text-slate-600]="paymentType() !== 'credito'" [class.hover:text-slate-900]="paymentType() !== 'credito'">Crédito</button>
            </div>
          }
          @if (showIssueDate()) {
            <label class="relative">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Fecha de emisión</span>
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
            <button type="button" (click)="openQuickClient()" class="inline-flex h-11 items-center justify-center gap-2 self-end whitespace-nowrap sm:ml-auto rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(5,150,105,.85)] transition hover:bg-emerald-700">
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
              <input [ngModel]="query()" (ngModelChange)="query.set($event)" type="text" placeholder="Nombre o código..."
                class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white pl-10 pr-3.5 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]" />
            </label>
            <label class="relative sm:w-[240px]">
              <span class="pointer-events-none absolute left-3 top-0 z-[1] -translate-y-1/2 bg-white px-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] leading-none text-slate-500 transition-colors peer-focus:text-blue-600">Categoría</span>
              <select [ngModel]="category()" (ngModelChange)="category.set($event)" class="peer h-11 w-full rounded-xl border border-slate-200/80 bg-white px-3 text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/[0.08]">
                <option value="Todos">Todas las categorías</option>
                @for (c of categories(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
              </select>
            </label>
            <button type="button" (click)="openQuickProduct()" class="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,.8)] transition hover:bg-blue-700">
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
                  <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">{{ p.category || 'Sin categoría' }}</span>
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
        <button type="button" (click)="togglePosField('showPaymentType')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Contado / Crédito</span><span class="text-xs text-emerald-600">{{ showPaymentType() ? '?' : '' }}</span></button>
        <button type="button" (click)="togglePosField('showIssueDate')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Fecha de emisión</span><span class="text-xs text-emerald-600">{{ showIssueDate() ? '?' : '' }}</span></button>
        <button type="button" (click)="togglePosField('showDiscount')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Descuento</span><span class="text-xs text-emerald-600">{{ showDiscount() ? '?' : '' }}</span></button>
        <button type="button" (click)="togglePosField('showRegisterClient')" class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-100"><span>Registrar cliente</span><span class="text-xs text-emerald-600">{{ showRegisterClient() ? '?' : '' }}</span></button>
      </div>
    }

    @if (showQuickClient()) {
      <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/45 p-4 sm:p-6" (click)="closeQuickClient()">
        <div class="flex w-full max-w-4xl flex-col overflow-hidden rounded-md border border-slate-300 bg-white shadow-2xl max-h-[calc(100vh-2rem)]" (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between border-b border-slate-300 bg-[#f8f9fa] px-5 py-3">
            <div class="flex items-center gap-3"><h3 class="m-0 text-[17px] font-semibold text-slate-800">Nuevo cliente</h3><span class="inline-flex items-center rounded bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">Punto de venta</span></div>
            <button type="button" (click)="closeQuickClient()" class="grid h-8 w-8 place-items-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-800" aria-label="Cerrar"><svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg></button>
          </div>
          <div class="border-b border-slate-200 bg-white px-5 py-3 flex items-center gap-2">
            <button type="button" (click)="saveQuickClient()" [disabled]="savingQuickClient() || !clientForm().razon_social.trim() || !clientForm().nro_doc.trim()" class="inline-flex h-8 items-center rounded border border-emerald-700 bg-emerald-600 px-3 text-[13px] font-medium text-white hover:bg-emerald-700 disabled:opacity-50">{{ savingQuickClient() ? 'Guardando...' : 'Guardar' }}</button>
            <button type="button" (click)="closeQuickClient()" class="inline-flex h-8 items-center rounded border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Descartar</button>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <div class="grid gap-x-8 gap-y-4 md:grid-cols-2">
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">Tipo documento <span class="text-red-500">*</span></span>
                <select [ngModel]="clientForm().tipo_doc_codigo" (ngModelChange)="patchClient({tipo_doc_codigo:$event, tipo_persona: $event==='6'?'JURIDICA':'NATURAL'})" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="6">RUC</option><option value="1">DNI</option><option value="4">CARNET EXTRANJERIA</option><option value="7">PASAPORTE</option><option value="0">OTROS</option></select>
              </label>
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">Número documento <span class="text-red-500">*</span></span>
                <div class="flex items-center gap-2 border-b border-slate-300 focus-within:border-[#714B67]">
                  <input [ngModel]="clientForm().nro_doc" (ngModelChange)="patchClient({nro_doc:$event})" class="h-9 w-full border-0 bg-transparent px-0 text-[13px] outline-none" [placeholder]="clientForm().tipo_doc_codigo==='6' ? '11 dígitos' : 'Número'" />
                  @if (clientForm().tipo_doc_codigo === '6') { <button type="button" (click)="consultarRucPos()" [disabled]="consultandoRuc()" class="shrink-0 text-[12px] font-medium text-[#714B67] hover:underline disabled:opacity-50">{{ consultandoRuc() ? 'Consultando...' : 'Consultar SUNAT' }}</button> }
                </div>
                @if (quickClientConsultaMsg()) { <span class="text-[11px] text-emerald-600">{{ quickClientConsultaMsg() }}</span> }
              </label>
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">Tipo persona</span><select [ngModel]="clientForm().tipo_persona" (ngModelChange)="patchClient({tipo_persona:$event})" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="JURIDICA">Jurídica</option><option value="NATURAL">Natural</option></select></label>
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">{{ clientForm().tipo_persona === 'JURIDICA' ? 'Razón social' : 'Nombre completo' }} <span class="text-red-500">*</span></span><input [ngModel]="clientForm().razon_social" (ngModelChange)="patchClient({razon_social:$event})" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]" /></label>
              <label class="grid gap-1 md:col-span-2"><span class="text-[13px] text-slate-700">Nombre comercial</span><input [ngModel]="clientForm().nombre_comercial || ''" (ngModelChange)="patchClient({nombre_comercial:$event})" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]" /></label>
              <label class="grid gap-1 md:col-span-2"><span class="text-[13px] text-slate-700">Dirección</span><input [ngModel]="clientForm().direccion || ''" (ngModelChange)="patchClient({direccion:$event})" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]" placeholder="Dirección fiscal / domicilio" /></label>
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">Departamento</span><select [ngModel]="dep()" (ngModelChange)="onDepChange($event)" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="">Seleccionar</option>@for (d of departamentos(); track d.codigo) { <option [value]="d.codigo">{{ d.nombre }}</option> }</select></label>
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">Provincia</span><select [ngModel]="prov()" (ngModelChange)="onProvChange($event)" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="">Seleccionar</option>@for (p of provincias(); track p.codigo) { <option [value]="p.codigo">{{ p.nombre }}</option> }</select></label>
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">Distrito</span><select [ngModel]="dist()" (ngModelChange)="onDistChange($event)" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="">Seleccionar</option>@for (d of distritos(); track d.codigo) { <option [value]="d.codigo">{{ d.nombre }}</option> }</select></label>
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">Ubigeo</span><input [ngModel]="clientForm().ubigeo || ''" readonly class="h-9 border-0 border-b border-slate-200 bg-transparent px-0 text-[13px] text-slate-500 outline-none" placeholder="Se completa al elegir distrito" /></label>
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">Email</span><input [ngModel]="clientForm().email || ''" (ngModelChange)="patchClient({email:$event})" type="email" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]" /></label>
              <label class="grid gap-1"><span class="text-[13px] text-slate-700">Teléfono</span><input [ngModel]="clientForm().telefono || ''" (ngModelChange)="patchClient({telefono:$event})" class="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]" /></label>
              <div class="flex items-center gap-6 pt-2 md:col-span-2">
                <label class="inline-flex items-center gap-2 text-[13px] text-slate-700"><input type="checkbox" [ngModel]="clientForm().retenedor" (ngModelChange)="patchClient({retenedor:$event})" class="h-4 w-4 rounded border-slate-300 text-[#714B67]" /> Agente retenedor</label>
                <label class="inline-flex items-center gap-2 text-[13px] text-slate-700"><input type="checkbox" [ngModel]="clientForm().activo" (ngModelChange)="patchClient({activo:$event})" class="h-4 w-4 rounded border-slate-300 text-[#714B67]" /> Activo</label>
              </div>
            </div>
            @if (quickClientError()) { <p class="m-0 mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ quickClientError() }}</p> }
          </div>
        </div>
      </div>
    }

    @if (showQuickProduct()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 sm:p-6" (click)="closeQuickProduct()">
        <div class="flex w-full max-w-5xl flex-col overflow-hidden rounded-md border border-slate-300 bg-white shadow-2xl max-h-[calc(100vh-2rem)]" (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between border-b border-slate-300 bg-[#f8f9fa] px-5 py-3">
            <div class="flex items-center gap-3"><h3 class="m-0 text-[17px] font-semibold text-slate-800">Nuevo producto</h3><span class="inline-flex items-center rounded bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">Punto de venta</span></div>
            <button type="button" (click)="closeQuickProduct()" class="grid h-8 w-8 place-items-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-800" aria-label="Cerrar"><svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg></button>
          </div>
          <div class="border-b border-slate-200 bg-white px-5 py-3 flex items-center gap-2">
            <button type="button" (click)="saveQuickProduct()" [disabled]="savingQuickProduct() || !productForm().descripcion.trim()" class="inline-flex h-8 items-center rounded border border-blue-700 bg-blue-600 px-3 text-[13px] font-medium text-white hover:bg-blue-700 disabled:opacity-50">{{ savingQuickProduct() ? 'Guardando...' : 'Guardar' }}</button>
            <button type="button" (click)="closeQuickProduct()" class="inline-flex h-8 items-center rounded border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50">Descartar</button>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
              <div class="min-w-0 flex-1">
                <label class="block"><span class="mb-1 block text-[13px] font-medium text-slate-700">Nombre del producto <span class="text-red-500">*</span></span><input type="text" [ngModel]="productForm().descripcion" (ngModelChange)="patchProduct({descripcion:$event})" placeholder="Ej. Laptop HP 15&quot;" class="h-11 w-full border-0 border-b-2 border-slate-300 bg-transparent px-0 text-[28px] font-medium text-slate-900 outline-none placeholder:text-slate-300 focus:border-[#714B67]" /></label>
                <div class="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                  <label class="inline-flex items-center gap-2 text-[13px] text-slate-700"><input type="radio" name="posTipoProducto" [checked]="productForm().tipo==='PRODUCTO'" (change)="patchProduct({tipo:'PRODUCTO'})" class="h-4 w-4 border-slate-300 text-[#714B67]" /> Producto</label>
                  <label class="inline-flex items-center gap-2 text-[13px] text-slate-700"><input type="radio" name="posTipoProducto" [checked]="productForm().tipo==='SERVICIO'" (change)="patchProduct({tipo:'SERVICIO'})" class="h-4 w-4 border-slate-300 text-[#714B67]" /> Servicio</label>
                  <label class="sm:ml-4 inline-flex items-center gap-2 text-[13px] text-slate-700"><input type="checkbox" [ngModel]="productForm().activo" (ngModelChange)="patchProduct({activo:$event})" class="h-4 w-4 rounded border-slate-300 text-[#714B67]" /> Activo</label>
                </div>
              </div>
              <div class="w-full shrink-0 lg:w-[140px]">
                <div class="group relative aspect-square overflow-hidden border border-slate-300 bg-slate-50">
                  @if (productForm().imagen_preview) { <img [src]="productForm().imagen_preview" alt="Imagen" class="h-full w-full object-cover" /> }
                  @else { <div class="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-400"><svg class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.2"><path stroke-linecap="round" stroke-linejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z"/></svg><span class="text-[11px]">Imagen</span></div> }
                  <label class="absolute inset-0 flex cursor-pointer items-center justify-center bg-slate-900/0 text-transparent transition group-hover:bg-slate-900/35 group-hover:text-white" [class.pointer-events-none]="uploadingImage()"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="hidden" (change)="onProductImageSelected($event)" /><span class="rounded bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-800 shadow-sm">{{ uploadingImage() ? 'Subiendo...' : 'Cambiar' }}</span></label>
                </div>
                @if (productForm().imagen_url && !uploadingImage()) { <button type="button" (click)="removeProductImage()" class="mt-1 w-full text-center text-[12px] text-[#714B67] hover:underline">Quitar imagen</button> }
              </div>
            </div>
            <div class="mt-6 border-b border-slate-200"><span class="inline-block border-b-2 border-[#714B67] px-1 pb-2 text-[13px] font-medium text-slate-800">Información general</span></div>
            <div class="mt-5 grid gap-x-10 gap-y-4 md:grid-cols-2">
              <div class="space-y-4">
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Código interno</span><input type="text" [ngModel]="productForm().codigo" (ngModelChange)="patchProduct({codigo:$event})" placeholder="SKU / código" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]" /></label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Código SUNAT</span><input type="text" [ngModel]="productForm().codigo_sunat" (ngModelChange)="patchProduct({codigo_sunat:$event})" placeholder="Opcional" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]" /></label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Categoría</span><select [ngModel]="productForm().categoria_id" (ngModelChange)="patchProduct({categoria_id:$event})" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="">Sin categoría</option>@for (c of categories(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }</select></label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Marca</span><select [ngModel]="productForm().marca_id" (ngModelChange)="patchProduct({marca_id:$event})" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="">Sin marca</option>@for (m of marcas(); track m.id) { <option [value]="m.id">{{ m.nombre }}</option> }</select></label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Concepto</span><select [ngModel]="productForm().producto_concepto_id" (ngModelChange)="patchProduct({producto_concepto_id:$event})" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="">Sin concepto</option>@for (c of conceptos(); track c.id) { <option [value]="c.id">{{ c.codigo }} - {{ c.nombre }}</option> }</select></label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Unidad</span><select [ngModel]="productForm().unidad_codigo" (ngModelChange)="patchProduct({unidad_codigo:$event})" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]">@for (u of unidades(); track u.codigo) { <option [value]="u.codigo">{{ u.codigo }} - {{ u.nombre }}</option> }@if (!unidades().length) { <option value="NIU">NIU - UNIDAD</option> }</select></label>
              </div>
              <div class="space-y-4">
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Precio de venta</span><div class="flex items-center gap-2 border-b border-slate-300 focus-within:border-[#714B67]"><span class="text-[13px] text-slate-500">{{ productForm().moneda }}</span><input type="text" inputmode="decimal" [ngModel]="productForm().precio_venta" (ngModelChange)="patchProduct({precio_venta:$event})" placeholder="0.00" class="h-8 w-full border-0 bg-transparent px-0 text-[13px] outline-none" /></div></label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Costo</span><div class="flex items-center gap-2 border-b border-slate-300 focus-within:border-[#714B67]"><span class="text-[13px] text-slate-500">{{ productForm().moneda }}</span><input type="text" inputmode="decimal" [ngModel]="productForm().costo" (ngModelChange)="patchProduct({costo:$event})" placeholder="0.00" class="h-8 w-full border-0 bg-transparent px-0 text-[13px] outline-none" /></div></label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Moneda</span><select [ngModel]="productForm().moneda" (ngModelChange)="patchProduct({moneda:$event})" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="PEN">PEN - Soles</option><option value="USD">USD - Dólares</option></select></label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Afectación IGV</span><select [ngModel]="productForm().afectacion_igv" (ngModelChange)="patchProduct({afectacion_igv:$event})" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]"><option value="GRAVADO">Gravado</option><option value="EXONERADO">Exonerado</option><option value="INAFECTO">Inafecto</option><option value="EXPORTACION">Exportación</option><option value="GRATUITO">Gratuito</option></select></label>
                <label class="grid grid-cols-[160px_minmax(0,1fr)] items-center gap-3"><span class="text-[13px] text-slate-700">Peso (kg)</span><input type="text" inputmode="decimal" [ngModel]="productForm().peso" (ngModelChange)="patchProduct({peso:$event})" placeholder="Opcional" class="h-8 w-full border-0 border-b border-slate-300 bg-transparent px-0 text-[13px] outline-none focus:border-[#714B67]" /></label>
                <div class="grid grid-cols-[160px_minmax(0,1fr)] items-start gap-3 pt-1"><span class="pt-0.5 text-[13px] text-slate-700">Opciones</span><div class="space-y-2.5"><label class="flex items-center gap-2 text-[13px] text-slate-700"><input type="checkbox" [ngModel]="productForm().precio_incluye_igv" (ngModelChange)="patchProduct({precio_incluye_igv:$event})" class="h-4 w-4 rounded border-slate-300 text-[#714B67]" /> Precio incluye IGV</label><label class="flex items-center gap-2 text-[13px] text-slate-700"><input type="checkbox" [ngModel]="productForm().controla_stock" (ngModelChange)="patchProduct({controla_stock:$event})" class="h-4 w-4 rounded border-slate-300 text-[#714B67]" /> Controla stock</label></div></div>
              </div>
            </div>
            @if (quickProductError()) { <p class="m-0 mt-5 rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{{ quickProductError() }}</p> }
          </div>
        </div>
      </div>
    }
    </div>
  `,
})
export class PuntoVentaPage {
  private readonly tipoDocumentoApi = inject(TipoDocumentoApi);
  private readonly productoApi = inject(ProductoApi);
  private readonly categoriaApi = inject(CategoriaApi);
  private readonly marcaApi = inject(MarcaApi);
  private readonly unidadApi = inject(UnidadApi);
  private readonly conceptoApi = inject(ProductoConceptoApi);
  private readonly clienteApi = inject(ClienteApi);
  private readonly consultaApi = inject(ConsultaApi);
  private readonly ubigeoApi = inject(UbigeoApi);
  private readonly ventaApi = inject(VentaApi);
  private readonly auth = inject(AuthService);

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

  readonly showQuickClient = signal(false);
  readonly savingQuickClient = signal(false);
  readonly quickClientError = signal('');
  readonly quickClientConsultaMsg = signal('');
  readonly consultandoRuc = signal(false);
  readonly clientForm = signal<CreateClientePayload>({ tipo_doc_codigo: '6', nro_doc: '', tipo_persona: 'JURIDICA', razon_social: '', nombre_comercial: '', direccion: '', ubigeo: '', email: '', telefono: '', retenedor: false, activo: true });
  readonly departamentos = signal<Departamento[]>([]);
  readonly provincias = signal<Provincia[]>([]);
  readonly distritos = signal<Distrito[]>([]);
  readonly dep = signal(''); readonly prov = signal(''); readonly dist = signal('');

  readonly showQuickProduct = signal(false);
  readonly savingQuickProduct = signal(false);
  readonly quickProductError = signal('');
  readonly uploadingImage = signal(false);
  readonly marcas = signal<Marca[]>([]);
  readonly unidades = signal<Unidad[]>([]);
  readonly conceptos = signal<ProductoConcepto[]>([]);
  readonly productForm = signal<any>({ descripcion: '', codigo: '', codigo_sunat: '', imagen_url: '', imagen_preview: '', categoria_id: '', marca_id: '', producto_concepto_id: '', unidad_codigo: 'NIU', tipo: 'PRODUCTO', moneda: 'PEN', precio_venta: '', costo: '', peso: '', afectacion_igv: 'GRAVADO', precio_incluye_igv: true, controla_stock: false, activo: true });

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
    effect(() => {
      const user = this.auth.user();
      const sucursalId = user?.sucursalId ?? null;
      const tenantId = user?.tenantId ?? null;
      untracked(() => {
        this.seriesList.set([]);
        this.series.set(this.defaultSeries());
        if (tenantId && sucursalId) this.loadSeries();
      });
    });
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
      const precio = +(Number(i.price) || 0).toFixed(2);
      const cantidad = +(Number(i.qty) || 0);
      return {
        producto_id: Number(i.product.id),
        descripcion: i.product.name,
        unidad_codigo: 'NIU',
        cantidad,
        valor_unitario: +(precio / 1.18).toFixed(10),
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

  openQuickClient(): void {
    this.quickClientError.set(''); this.quickClientConsultaMsg.set('');
    const isRuc = this.isRucDoc();
    const digits = this.docNumber();
    this.clientForm.set({ tipo_doc_codigo: isRuc ? '6' : '1', nro_doc: digits.length === (isRuc ? 11 : 8) ? digits : '', tipo_persona: isRuc ? 'JURIDICA' : 'NATURAL', razon_social: this.customerName() || '', nombre_comercial: '', direccion: '', ubigeo: '', email: '', telefono: '', retenedor: false, activo: true });
    this.dep.set(''); this.prov.set(''); this.dist.set(''); this.provincias.set([]); this.distritos.set([]);
    this.showQuickClient.set(true);
    if (!this.departamentos().length) this.ubigeoApi.departamentos().subscribe({ next: (r) => this.departamentos.set(r ?? []), error: () => this.departamentos.set([]) });
  }
  closeQuickClient(): void { if (!this.savingQuickClient()) this.showQuickClient.set(false); }
  patchClient(p: Partial<CreateClientePayload>): void { this.clientForm.set({ ...this.clientForm(), ...p }); }
  consultarRucPos(): void {
    const ruc = (this.clientForm().nro_doc || '').trim();
    if (!/^\d{11}$/.test(ruc)) { this.quickClientError.set('Ingresa un RUC de 11 dígitos.'); return; }
    this.consultandoRuc.set(true); this.quickClientError.set(''); this.quickClientConsultaMsg.set('');
    this.consultaApi.consultarRuc(ruc).subscribe({
      next: (res) => {
        this.patchClient({ nro_doc: res.ruc || ruc, razon_social: res.razon_social || this.clientForm().razon_social, direccion: res.direccion || this.clientForm().direccion, ubigeo: res.ubigeo || this.clientForm().ubigeo });
        this.loadUbigeoFromValue(res.ubigeo || '');
        this.consultandoRuc.set(false);
        this.quickClientConsultaMsg.set(res.es_baja ? `Encontrado (estado: ${res.estado || 'BAJA'})` : `Encontrado: ${res.condicion || res.estado || 'ACTIVO'}`);
      },
      error: (err) => { this.consultandoRuc.set(false); this.quickClientError.set(err?.error?.message || err?.error?.error || 'No se pudo consultar el RUC.'); },
    });
  }
  onDepChange(codigo: string): void {
    this.dep.set(codigo || ''); this.prov.set(''); this.dist.set(''); this.provincias.set([]); this.distritos.set([]); this.patchClient({ ubigeo: '' });
    if (this.dep()) this.ubigeoApi.provincias(this.dep()).subscribe({ next: (r) => this.provincias.set(r ?? []), error: () => this.provincias.set([]) });
  }
  onProvChange(codigo: string): void {
    this.prov.set(codigo || ''); this.dist.set(''); this.distritos.set([]); this.patchClient({ ubigeo: '' });
    if (this.dep() && this.prov()) this.ubigeoApi.distritos(this.dep(), this.prov()).subscribe({ next: (r) => this.distritos.set(r ?? []), error: () => this.distritos.set([]) });
  }
  onDistChange(codigo: string): void { this.dist.set(codigo || ''); this.patchClient({ ubigeo: (this.dep() && this.prov() && this.dist()) ? `${this.dep()}${this.prov()}${this.dist()}` : '' }); }
  private loadUbigeoFromValue(u?: string | null): void {
    const v = (u || '').replace(/\D/g, ''); this.dep.set(v.slice(0,2)); this.prov.set(v.slice(2,4)); this.dist.set(v.slice(4,6));
    this.provincias.set([]); this.distritos.set([]);
    if (this.dep()) this.ubigeoApi.provincias(this.dep()).subscribe({ next: (p) => { this.provincias.set(p ?? []); if (this.dep() && this.prov()) this.ubigeoApi.distritos(this.dep(), this.prov()).subscribe({ next: (d) => this.distritos.set(d ?? []), error: () => this.distritos.set([]) }); }, error: () => this.provincias.set([]) });
  }
  saveQuickClient(): void {
    const f = this.clientForm();
    if (!f.tipo_doc_codigo?.trim() || !f.nro_doc?.trim() || !f.razon_social?.trim()) { this.quickClientError.set('Tipo de documento, número y razón social son obligatorios.'); return; }
    const payload: CreateClientePayload = { ...f, tipo_doc_codigo: f.tipo_doc_codigo.trim(), nro_doc: f.nro_doc.trim(), razon_social: f.razon_social.trim(), nombre_comercial: f.nombre_comercial?.trim() || null, direccion: f.direccion?.trim() || null, ubigeo: f.ubigeo?.trim() || null, email: f.email?.trim() || null, telefono: f.telefono?.trim() || null, retenedor: !!f.retenedor, activo: !!f.activo };
    this.savingQuickClient.set(true); this.quickClientError.set('');
    this.clienteApi.create(payload).subscribe({
      next: (c) => {
        this.savingQuickClient.set(false); this.showQuickClient.set(false);
        const pos = this.toPosClient(c);
        this.clients.update((rows) => { const rest = rows.filter((r) => r.id !== pos.id); return [...rest, pos].sort((a, b) => a.name.localeCompare(b.name)); });
        this.docType.set(pos.type === 'factura' ? '01' : '03'); this.loadSeries();
        this.docNumber.set(pos.doc); this.customerName.set(pos.name); this.docInput.set(`${pos.doc} - ${pos.name}`); this.selectedClientId.set(pos.id); this.saleError.set('');
      },
      error: (err) => { this.savingQuickClient.set(false); this.quickClientError.set(err?.error?.message || err?.error?.error || 'No se pudo registrar el cliente.'); },
    });
  }

  openQuickProduct(): void {
    this.quickProductError.set(''); this.uploadingImage.set(false);
    const catId = this.category() !== 'Todos' ? this.category() : '';
    this.productForm.set({ descripcion: this.query().trim(), codigo: '', codigo_sunat: '', imagen_url: '', imagen_preview: '', categoria_id: catId, marca_id: '', producto_concepto_id: '', unidad_codigo: this.unidades()[0]?.codigo ?? 'NIU', tipo: 'PRODUCTO', moneda: 'PEN', precio_venta: '', costo: '', peso: '', afectacion_igv: 'GRAVADO', precio_incluye_igv: true, controla_stock: false, activo: true });
    this.showQuickProduct.set(true);
    if (!this.marcas().length) this.marcaApi.list().subscribe({ next: (r) => this.marcas.set((r ?? []).filter((x: any) => x.activo)), error: () => {} });
    if (!this.unidades().length) this.unidadApi.list().subscribe({ next: (r) => this.unidades.set((r ?? []).filter((x: any) => x.activo)), error: () => {} });
    if (!this.conceptos().length) this.conceptoApi.list().subscribe({ next: (r) => this.conceptos.set((r ?? []).filter((x: any) => x.activo)), error: () => {} });
  }
  closeQuickProduct(): void { if (!this.savingQuickProduct()) this.showQuickProduct.set(false); }
  patchProduct(p: any): void { this.productForm.set({ ...this.productForm(), ...p }); }
  onProductImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement; const file = input.files?.[0]; input.value = ''; if (!file) return;
    if (!file.type.startsWith('image/')) { this.quickProductError.set('Selecciona una imagen válida.'); return; }
    if (file.size > 2 * 1024 * 1024) { this.quickProductError.set('La imagen no debe superar 2MB.'); return; }
    this.quickProductError.set(''); this.uploadingImage.set(true); this.patchProduct({ imagen_preview: URL.createObjectURL(file) });
    this.productoApi.uploadImage(file).subscribe({
      next: (res) => { this.patchProduct({ imagen_url: res.url, imagen_preview: this.imgUrl(res.url) || res.url }); this.uploadingImage.set(false); },
      error: (err) => { this.uploadingImage.set(false); this.patchProduct({ imagen_url: '', imagen_preview: '' }); this.quickProductError.set(err?.error?.message || 'No se pudo subir la imagen.'); },
    });
  }
  removeProductImage(): void { this.patchProduct({ imagen_url: '', imagen_preview: '' }); }
  saveQuickProduct(): void {
    const f = this.productForm();
    const descripcion = (f.descripcion || '').trim();
    if (!descripcion) { this.quickProductError.set('La descripción es obligatoria.'); return; }
    const num = (v: any) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.max(0, n) : undefined; };
    const payload: any = { descripcion, codigo: (f.codigo||'').trim() || undefined, codigo_sunat: (f.codigo_sunat||'').trim() || undefined, imagen_url: f.imagen_url || undefined, categoria_id: f.categoria_id ? Number(f.categoria_id) : undefined, marca_id: f.marca_id ? Number(f.marca_id) : undefined, producto_concepto_id: f.producto_concepto_id ? Number(f.producto_concepto_id) : undefined, unidad_codigo: f.unidad_codigo || 'NIU', tipo: f.tipo, moneda: f.moneda, precio_venta: num(f.precio_venta), costo: num(f.costo), peso: num(f.peso), afectacion_igv: f.afectacion_igv, precio_incluye_igv: !!f.precio_incluye_igv, controla_stock: !!f.controla_stock, activo: !!f.activo };
    this.savingQuickProduct.set(true); this.quickProductError.set('');
    this.productoApi.create(payload).subscribe({
      next: (p) => {
        this.savingQuickProduct.set(false); this.showQuickProduct.set(false); this.loadProducts();
        this.add({ id: String(p.id), name: p.descripcion, price: +p.precio_venta! || 0, category: p.categoria?.nombre ?? '', categoryId: p.categoria?.id ? String(p.categoria.id) : (p.categoria_id ? String(p.categoria_id) : null), imageUrl: this.imgUrl(p.imagen_url) });
      },
      error: (err) => { this.savingQuickProduct.set(false); this.quickProductError.set(err?.error?.message || err?.error?.error || 'No se pudo crear el producto.'); },
    });
  }
}
