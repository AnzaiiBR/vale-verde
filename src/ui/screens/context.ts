import type { GameState } from '../../game/GameState';
import type { Modal } from '../components/Modal';
export interface ScreenCtx { state: GameState; modal: Modal; toast(msg: string): void; changed(): void; sfx(n: 'coin' | 'error' | 'level'): void; }
