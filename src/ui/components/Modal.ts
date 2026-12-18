import { h } from './dom';

/** Janela modal reutilizada por todas as telas (loja, expansão, inventário, config...). */
export class Modal {
  private ov: HTMLElement; private titleEl: HTMLElement; private body: HTMLElement;
  private renderFn: ((body: HTMLElement) => void) | null = null;
  private onCloseFn?: () => void;
  constructor(root: HTMLElement) {
    this.titleEl = h('div', { cls: 'm-title' });
    this.body = h('div', { cls: 'm-body' });
    const box = h('div', { cls: 'panel m-box' }, h('div', { cls: 'm-head' }, this.titleEl, h('button', { cls: 'btn m-x', text: '✕', onclick: () => this.close() })), this.body);
    this.ov = h('div', { cls: 'm-ov' }, box); root.appendChild(this.ov);
  }
  get isOpen() { return this.ov.style.display === 'flex'; }
  open(title: string, render: (body: HTMLElement) => void, onClose?: () => void) {
    this.renderFn = render; this.onCloseFn = onClose; this.titleEl.textContent = title;
    this.body.innerHTML = ''; render(this.body); this.ov.style.display = 'flex'; this.body.scrollTop = 0;
  }
  /** Redesenha mantendo a rolagem. */
  refresh() {
    if (!this.renderFn) return; const st = this.body.scrollTop; this.body.innerHTML = ''; this.renderFn(this.body); this.body.scrollTop = st;
  }
  close() {
    if (!this.isOpen) return; this.ov.style.display = 'none'; this.renderFn = null; const f = this.onCloseFn; this.onCloseFn = undefined; f?.();
  }
}
