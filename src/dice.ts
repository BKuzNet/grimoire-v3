export function rollDiceExpr(expr:string, random:()=>number=Math.random) {
  const m = String(expr || '').trim().match(/^(\d{0,2})[кКdD](\d+)(?:\s*([+−-])\s*(\d+))?$/);
  if (!m) return null;
  const n = Math.max(1, Math.min(30, m[1] ? Number(m[1]) : 1));
  const sides = Number(m[2]);
  if(![4,6,8,10,12,20,100].includes(sides))return null
  const mod = m[4] ? (m[3] === '+' ? Number(m[4]) : -Number(m[4])) : 0;
  const rolls = Array.from({ length: n }, () => Math.floor(random() * sides) + 1);
  const sum = rolls.reduce((a, b) => a + b, 0);
  const total = sum + mod;
  const modText = mod ? (mod > 0 ? ` + ${mod}` : ` − ${Math.abs(mod)}`) : '';
  const detail = n === 1 && !mod ? expr : `${expr}: [${rolls.join(' + ')}]${modText}`;
  return { expr, rolls, mod, total, detail };
}
