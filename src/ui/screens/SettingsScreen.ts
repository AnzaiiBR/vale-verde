import { h } from '../components/dom';
import type { ScreenCtx } from './context';
import { settings, saveSettings } from '../../game/settings';

export function openSettings(ctx: ScreenCtx, onChange: () => void) {
  const upd = () => { saveSettings(); onChange(); };
  ctx.modal.open('⚙️ Configurações', (body) => {
    const row = (label: string, el: HTMLElement) => body.append(h('div', { cls: 'set-row' }, h('span', { text: label }), el));
    const snd = h('input', { type: 'checkbox' }) as HTMLInputElement; snd.type = 'checkbox'; snd.checked = settings.sound;
    snd.onchange = () => { settings.sound = snd.checked; upd(); };
    const vol = document.createElement('input'); vol.type = 'range'; vol.min = '0'; vol.max = '1'; vol.step = '0.05'; vol.value = String(settings.volume);
    vol.oninput = () => { settings.volume = Number(vol.value); upd(); };
    const spd = document.createElement('select');
    [['0.5', 'Lento (0.5x)'], ['1', 'Normal (1x)'], ['2', 'Rápido (2x)'], ['4', 'Muito rápido (4x)']].forEach(([v, l]) => spd.append(new Option(l, v, false, Number(v) === settings.timeSpeed)));
    spd.onchange = () => { settings.timeSpeed = Number(spd.value); upd(); };
    const zm = document.createElement('select');
    [['auto', 'Automático'], ['1.5', '1.5x'], ['2', '2x'], ['3', '3x']].forEach(([v, l]) => zm.append(new Option(l, v, false, String(settings.zoom) === v)));
    zm.onchange = () => { settings.zoom = zm.value === 'auto' ? 'auto' : Number(zm.value); upd(); };
    const help = document.createElement('input'); help.type = 'checkbox'; help.checked = settings.showHelp;
    help.onchange = () => { settings.showHelp = help.checked; upd(); };
    row('Efeitos sonoros', snd); row('Volume', vol); row('Velocidade do tempo', spd); row('Zoom da câmera', zm); row('Mostrar dicas de controle', help);
    body.append(h('div', { cls: 'sub', text: 'As configurações ficam salvas neste navegador.' }));
  });
}
