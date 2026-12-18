export interface NpcDef { id: 'bento' | 'rita' | 'zeca'; name: string; role: string; tx: number; ty: number; greeting: string; }
export const NPCS: NpcDef[] = [
  { id: 'bento', name: 'Seu Bento', role: 'Dono da Loja', tx: 23, ty: 8, greeting: 'Bem-vindo à Loja do Vale! Sementes frescas e ferramentas boas.' },
  { id: 'rita',  name: 'Dona Rita', role: 'Corretora de Terras', tx: 19, ty: 14, greeting: 'Quer aumentar sua fazenda? Terra boa não fica à venda por muito tempo!' },
  { id: 'zeca',  name: 'Zeca', role: 'Vizinho', tx: 28, ty: 11, greeting: 'Opa, vizinho! Tenho uns pedidos de colheita pra você.' },
];
