export function preserveScroll(fn: () => void): void {
  const y = window.scrollY
  fn()
  if (!document.querySelector('dialog[open]')) {
    window.scrollTo(0, y)
    requestAnimationFrame(() => window.scrollTo(0, y))
  }
}

let measureCtx: CanvasRenderingContext2D | null = null
function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d')
  return measureCtx
}

export function fitQuickRow(row: HTMLElement | null): void {
  if (!row || !row.clientWidth) return
  const btns = [...row.querySelectorAll('button')]
  if (!btns.length) return
  const ctx = getMeasureCtx()
  const gap = parseFloat(getComputedStyle(row).columnGap || getComputedStyle(row).gap) || 0
  for (const b of btns) b.classList.remove('is-compact')
  const items = btns.map(b => {
    const fullEl = b.querySelector('.lbl-full')
    const shortEl = b.querySelector('.lbl-short')
    const fullTxt = (fullEl ? fullEl.textContent : b.textContent) || ''
    const shortTxt = (shortEl ? shortEl.textContent : fullTxt) || ''
    const css = getComputedStyle(b)
    if (ctx) ctx.font = css.font
    const pad = (parseFloat(css.paddingLeft) || 0) + (parseFloat(css.paddingRight) || 0) + 4
    return {
      b,
      full: (ctx ? ctx.measureText(fullTxt).width : fullTxt.length * 8) + pad,
      short: (ctx ? ctx.measureText(shortTxt).width : shortTxt.length * 8) + pad
    }
  })
  let total = items.reduce((n, x) => n + x.full, 0) + gap * (btns.length - 1)
  if (total <= row.clientWidth) return
  for (const it of [...items].sort((a, b) => (b.full - b.short) - (a.full - a.short))) {
    if (total <= row.clientWidth && it.b.scrollWidth <= it.b.clientWidth + 1) continue
    if (it.full > it.short) {
      it.b.classList.add('is-compact')
      total -= (it.full - it.short)
    }
  }
  for (const it of items) {
    if (it.full > it.short && it.b.scrollWidth > it.b.clientWidth + 1) it.b.classList.add('is-compact')
  }
}

export function downloadJSON(
  obj: unknown,
  filename: string,
  nativeExport?: (filename: string, json: string) => Promise<void>
): void {
  const json = JSON.stringify(obj, null, 2)
  if (nativeExport) {
    nativeExport(filename, json).catch(console.error)
    return
  }
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
