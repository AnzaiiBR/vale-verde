export interface Props { cls?: string; text?: string; html?: string; onclick?: () => void; disabled?: boolean; title?: string; type?: string; }
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, p: Props = {}, ...kids: (Node | string | null)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (p.cls) e.className = p.cls;
  if (p.text !== undefined) e.textContent = p.text;
  if (p.html !== undefined) e.innerHTML = p.html;
  if (p.title) e.title = p.title;
  if (p.onclick) e.addEventListener('click', p.onclick);
  if (p.disabled) (e as HTMLButtonElement).disabled = true;
  for (const k of kids) if (k !== null) e.append(k);
  return e;
}
