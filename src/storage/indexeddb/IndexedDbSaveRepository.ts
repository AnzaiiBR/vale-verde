import type { SaveData, SaveRepository } from '../repositories/SaveRepository';

const DB = 'vale-verde', STORE = 'saves', KEY = 'slot1';

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((res, rej) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error);
  }));
}
export class IndexedDbSaveRepository implements SaveRepository {
  async load() { return ((await run('readonly', (s) => s.get(KEY))) as SaveData | undefined) ?? null; }
  async save(d: SaveData) { await run('readwrite', (s) => s.put(d, KEY)); }
  async clear() { await run('readwrite', (s) => s.delete(KEY)); }
}
