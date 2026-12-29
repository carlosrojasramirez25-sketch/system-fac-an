import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpRequest, HttpResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { NetworkService } from './network.service';

export interface QueuedRequest {
  id: string;
  url: string;
  method: string;
  body: unknown;
  createdAt: number;
}

const DB_NAME = 'fs-offline';
const STORE = 'outbox';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function allItems(): Promise<QueuedRequest[]> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readonly');
  const req = tx.objectStore(STORE).getAll() as IDBRequest<QueuedRequest[]>;
  const items = await new Promise<QueuedRequest[]>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result ?? []);
    req.onerror = () => reject(req.error);
  });
  await txDone(tx);
  db.close();
  return items.sort((a, b) => a.createdAt - b.createdAt);
}

async function putItem(item: QueuedRequest): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put(item);
  await txDone(tx);
  db.close();
}

async function deleteItem(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readwrite');
  tx.objectStore(STORE).delete(id);
  await txDone(tx);
  db.close();
}

@Injectable({ providedIn: 'root' })
export class OfflineQueueService {
  private readonly http = inject(HttpClient);
  private readonly network = inject(NetworkService);

  readonly pendingCount = signal(0);
  readonly syncing = signal(false);
  readonly lastSyncError = signal<string | null>(null);

  constructor() {
    void this.refreshCount();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => void this.sync());
    }
  }

  async refreshCount(): Promise<void> {
    try {
      const items = await allItems();
      this.pendingCount.set(items.length);
    } catch {
      // ignore
    }
  }

  async enqueue(req: HttpRequest<unknown>): Promise<QueuedRequest> {
    const item: QueuedRequest = {
      id: `offline-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      url: req.urlWithParams,
      method: req.method,
      body: req.body ?? null,
      createdAt: Date.now(),
    };
    await putItem(item);
    await this.refreshCount();
    return item;
  }

  shouldQueue(req: HttpRequest<unknown>): boolean {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) return false;
    const url = req.urlWithParams;
    if (!url.includes('/api/')) return false;
    if (url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/logout') || url.includes('/auth/refresh')) return false;
    if (url.includes('/sunat/') || url.includes('/consultas/')) return false;
    return true;
  }

  async sync(): Promise<void> {
    if (this.syncing() || !this.network.online()) return;
    this.syncing.set(true);
    this.lastSyncError.set(null);
    try {
      const items = await allItems();
      for (const item of items) {
        try {
          await firstValueFrom(this.http.request(item.method, item.url, { body: item.body, withCredentials: true }));
          await deleteItem(item.id);
          this.pendingCount.update((n) => Math.max(0, n - 1));
        } catch (err: any) {
          // 4xx means server rejected payload; drop it to avoid blocking queue.
          const status = err?.status;
          if (typeof status === 'number' && status >= 400 && status < 500) {
            await deleteItem(item.id);
            this.pendingCount.update((n) => Math.max(0, n - 1));
            continue;
          }
          // network/server error: stop and retry later
          this.lastSyncError.set('No se pudo sincronizar. Se reintentará al volver la conexión.');
          break;
        }
      }
    } finally {
      this.syncing.set(false);
      await this.refreshCount();
    }
  }
}
