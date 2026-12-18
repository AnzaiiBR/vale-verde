import { IndexedDbSaveRepository } from './indexeddb/IndexedDbSaveRepository';
import type { SaveRepository } from './repositories/SaveRepository';
/** Ponto único de troca da implementação de persistência. */
export const saveRepository: SaveRepository = new IndexedDbSaveRepository();
