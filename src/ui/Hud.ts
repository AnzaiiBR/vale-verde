import { itemInfo } from '../data/items/items';
import { CONFIG } from '../game/config';
import type { Slot } from '../game/inventory/Inventory';

export interface HudCallbacks {
  onSelect(i: number): void; onSave(): void; onResume(): void; onReset(): void;
  onInventory(): void; onSettings(): void; onExport(): void; onImport(file: File): void; onCredits(): void;
}

export class Hud {
  private el: Record<string, HTMLElement> = {};
  constructor(public root: HTMLElement, private cb: HudCallbacks) {
    root.innerHTML = `
      <div id="stats" class="panel">
        <div class="row"><span id="lvl">Nível 1</span><span id="money">🪙 0</span></div>
        <div class="bar"><i id="xpbar"></i></div>
        <div id="xptxt" style="font-size:11px;margin-top:2px">0 / 0 XP</div>
      </div>
      <div id="clock" class="panel"><div class="time" id="time">06:00</div><div id="date">-</div>
        <div class="mini"><button class="btn" id="b-inv" title="Inventário (I)">🎒</button><button class="btn" id="b-set" title="Configurações">⚙️</button></div>
      </div>
      <div id="toasts"></div>
      <div id="hint" class="panel"></div>
      <div id="selname"></div>
      <div id="hotbar"></div>
      <div id="help">WASD/Setas: andar · Espaço/J: usar · 1-0: item · E: interagir · I: inventário · Esc: menu</div>
      <div id="pause"><div class="box panel">
        <h2>Vale Verde</h2>
        <button class="btn" id="b-resume">Continuar</button>
        <button class="btn" id="b-save">💾 Salvar agora</button>
        <button class="btn" id="b-set2">⚙️ Configurações</button>
        <button class="btn" id="b-exp">⬇️ Exportar progresso (JSON)</button>
        <button class="btn" id="b-imp">⬆️ Importar progresso (JSON)</button>
        <input type="file" id="f-imp" accept="application/json,.json" style="display:none">
        <button class="btn" id="b-cred">ℹ️ Créditos</button>
        <button class="btn danger" id="b-reset">Apagar progresso</button>
      </div></div>`;
    for (const id of ['lvl', 'money', 'xpbar', 'xptxt', 'time', 'date', 'toasts', 'hint', 'selname', 'hotbar', 'pause', 'help']) this.el[id] = root.querySelector('#' + id)!;
    const on = (id: string, f: () => void) => root.querySelector('#' + id)!.addEventListener('click', f);
    on('b-resume', cb.onResume); on('b-save', cb.onSave); on('b-inv', cb.onInventory); on('b-set', cb.onSettings); on('b-set2', cb.onSettings);
    on('b-exp', cb.onExport); on('b-cred', cb.onCredits);
    const f = root.querySelector('#f-imp') as HTMLInputElement;
    on('b-imp', () => f.click());
    f.addEventListener('change', () => { if (f.files?.[0]) cb.onImport(f.files[0]); f.value = ''; });
    on('b-reset', () => { if (confirm('Apagar todo o progresso? Isso não pode ser desfeito.')) cb.onReset(); });
  }
  setStats(money: number, level: number, xp: number, next: number) {
    this.el.lvl.textContent = 'Nível ' + level; this.el.money.textContent = '🪙 ' + money;
    (this.el.xpbar as HTMLElement).style.width = Math.min(100, (xp / next) * 100) + '%';
    this.el.xptxt.textContent = `${xp} / ${next} XP`;
  }
  setClock(time: string, date: string, darkness: number) {
    this.el.time.textContent = time; this.el.date.textContent = date;
    (document.getElementById('night') as HTMLElement).style.opacity = String(darkness);
  }
  setHotbar(slots: (Slot | null)[], selected: number) {
    const hb = this.el.hotbar; hb.innerHTML = '';
    slots.slice(0, CONFIG.hotbarSlots).forEach((s, i) => {
      const d = document.createElement('div'); d.className = 'slot' + (i === selected ? ' sel' : '');
      const info = s ? itemInfo(s.kind, s.id) : null;
      d.innerHTML = `<span class="k">${(i + 1) % 10}</span>${info ? info.icon : ''}${s && s.kind !== 'tool' ? `<span class="q">${s.qty}</span>` : ''}`;
      d.addEventListener('click', () => this.cb.onSelect(i)); hb.appendChild(d);
    });
    const cur = slots[selected]; this.el.selname.textContent = cur ? itemInfo(cur.kind, cur.id).name : '';
  }
  toast(msg: string) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; this.el.toasts.appendChild(t);
    while (this.el.toasts.children.length > 4) this.el.toasts.firstChild!.remove();
    setTimeout(() => t.remove(), 2800);
  }
  setHint(msg: string | null) { const h = this.el.hint; h.style.display = msg ? 'block' : 'none'; if (msg) h.textContent = msg; }
  showPause(v: boolean) { this.el.pause.style.display = v ? 'flex' : 'none'; }
  showHelp(v: boolean) { this.el.help.style.display = v ? 'block' : 'none'; }
}
