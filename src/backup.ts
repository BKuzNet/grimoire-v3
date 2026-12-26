import { appendList, mergeProfiles } from './profiles'
import { cleanList, type GrimoireState } from './state'
import { downloadJSON as downloadJsonBlob } from './uiHelpers'
import type { ReaderContext } from './readerContext'

interface NativeImportBuffer {
  mode: string
  chunks: Uint8Array[]
  length: number
}

export function initBackupAndBridge(ctx: ReaderContext): {
  downloadJSON: (obj: unknown, filename: string) => void
  handleIncomingBackup: (raw: any, mode: string) => void
  applyImport: (mode: 'merge' | 'replace') => void
} {
  const { $, reader, native } = ctx
  let recovery: any = reader.recovery
  let importing = false

  function downloadJSON(obj: unknown, filename: string): void {
    if (native?.exportFile) {
      native.exportFile(JSON.stringify(obj, null, 2), filename).catch(ctx.showError)
      return
    }
    if (ctx.nativeHost() && typeof window.AndroidApp?.exportJson === 'function') {
      window.AndroidApp.exportJson(JSON.stringify(obj, null, 2), filename)
      return
    }
    downloadJsonBlob(obj, filename)
  }

  async function commitImport(next: GrimoireState, message: string, undo = false): Promise<void> {
    if (importing) return
    importing = true
    const previous = ctx.state
    const undoImport = $('restoreBeforeBtn')
    const buttons = [undoImport, $('importMergeBtn'), $('importReplaceBtn'), $('importAllBtn')]
    buttons.forEach(b => { b.disabled = true })
    try {
      await reader.save(next, undo ? null : { before: previous })
      recovery = undo ? null : previous
      undoImport.hidden = !recovery
      ctx.state = next
      ctx.pendingImport = null
      ctx.favRemovedInline.clear()
      $('importDialog').close()
      ctx.applyAppearance()
      ctx.renderCurrentTab()
      $('infoStatus').textContent = message
    } catch (error) {
      $('importDialog').close()
      ctx.showError(error)
    } finally {
      importing = false
      buttons.forEach(b => { b.disabled = false })
    }
  }

  function handleIncomingBackup(raw: any, mode: string): void {
    if (!raw || typeof raw !== 'object' || (mode !== 'list' && raw.version !== 1 && (!Array.isArray(raw.lists) || !raw.lists.length || raw.schema !== 2))) {
      throw Error('Invalid backup')
    }
    if (raw.packId && raw.packId !== reader.info.packId) {
      throw Error('Open pack: ' + raw.packId)
    }
    if (!raw.packId && reader.info.packId === 'grimoire.demo' && raw.version === 1) {
      throw Error('Open the original content pack first')
    }
    if (mode === 'list') {
      const src = raw.grimoireList || (Array.isArray(raw.lists) ? raw.lists[0] : raw)
      if (!Array.isArray(src?.items)) throw Error('Invalid list')
      const cleaned = cleanList(src, 'list_' + Date.now().toString(36))
      void commitImport(appendList(ctx.state, cleaned) as GrimoireState, 'Список добавлен.')
      return
    }
    const parsed = ctx.cleanState(raw)
    const totalItems = parsed.lists.reduce((s, l) => s + l.items.length, 0)
    ctx.pendingImport = parsed
    $('importSummary').textContent = `В файле: списков — ${parsed.lists.length}, карточек в избранном — ${totalItems}, правок тегов — ${Object.keys(parsed.tagOverrides).length}. Выберите, как загрузить копию:`
    $('importDialog').showModal()
  }

  function applyImport(mode: 'merge' | 'replace'): void {
    if (!ctx.pendingImport) return
    if (mode === 'replace') {
      void commitImport(ctx.pendingImport, 'Копия полностью загружена.')
    } else {
      void commitImport(mergeProfiles(ctx.state, ctx.pendingImport) as GrimoireState, 'Данные из копии объединены с текущими.')
    }
  }

  const undoImport = $('restoreBeforeBtn')
  undoImport.hidden = !recovery
  undoImport.onclick = () => {
    if (!recovery || importing) return
    const hint = reader.ui === 'en'
      ? 'Restore data from before the last import? Changes made since then will be lost.'
      : 'Вернуть данные до последнего импорта? Изменения после него будут потеряны.'
    if (confirm(hint)) void commitImport(ctx.cleanState(recovery), 'Восстановлено состояние до импорта.', true)
  }

  // Android native import chunk receiver
  let nativeImportBuf: NativeImportBuffer | null = null
  window.grimoireBeginImport = (mode: string) => {
    nativeImportBuf = { mode, chunks: [], length: 0 }
  }
  window.grimoireAppendImport = (encoded: string) => {
    if (!nativeImportBuf) return
    const bin = atob(encoded)
    const arr = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
    nativeImportBuf.length += arr.length
    if (nativeImportBuf.length > 16777216) {
      nativeImportBuf = null
      return
    }
    nativeImportBuf.chunks.push(arr)
  }
  window.grimoireFinishImport = () => {
    const inc = nativeImportBuf
    nativeImportBuf = null
    if (!inc) return
    try {
      const bytes = new Uint8Array(inc.length)
      let at = 0
      for (const p of inc.chunks) {
        bytes.set(p, at)
        at += p.length
      }
      const raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
      handleIncomingBackup(raw, inc.mode)
    } catch (err: any) {
      $('infoStatus').textContent = 'Не удалось прочитать файл копии: ' + (err?.message || String(err))
    }
  }

  window.grimoireAndroidBack = () => {
    const mapSearchPop = document.getElementById('mapSearchPop')
    if (mapSearchPop && !mapSearchPop.hidden) {
      document.getElementById('mapSearchClose')?.click()
      return true
    }
    const mapSheet = document.getElementById('mapLocSheet')
    if (mapSheet?.classList.contains('is-open')) {
      document.getElementById('mapLocCloseBtn')?.click()
      return true
    }
    if (document.body.classList.contains('viewing-map')) {
      $('mapFullBtn').click()
      return true
    }
    if ($('artLightbox').open) {
      $('artLightbox').close()
      return true
    }
    if ($('detailDialog').open) {
      if (ctx.dialogStack.length) {
        const prev = ctx.dialogStack.pop()!
        void ctx.openDetail(prev.kind, prev.id, { pushHistory: false, scrollTop: prev.scrollTop, slideDir: 'back' })
        return true
      }
      $('detailDialog').close()
      return true
    }
    if ($('compareDialog').open) {
      $('compareDialog').close()
      return true
    }
    if ($('browseDialog').open) {
      if (ctx.browseState.selected) {
        ctx.browseState.selected = ''
        ctx.renderBrowse()
        return true
      }
      $('browseDialog').close()
      return true
    }
    if ($('omniDialog').open) {
      $('omniDialog').close()
      return true
    }
    const openDlg = [...document.querySelectorAll('dialog[open]')].at(-1) as HTMLDialogElement | undefined
    if (openDlg) {
      openDlg.close()
      return true
    }
    if (ctx.popNavHistory()) return true
    if (ctx.state.tab !== 'catalog') {
      ctx.switchTab('catalog')
      return true
    }
    ctx.save()
    return false
  }

  window.rememberView = () => ctx.save()
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return
    const mapSearchPop = document.getElementById('mapSearchPop')
    if (mapSearchPop && !mapSearchPop.hidden) {
      document.getElementById('mapSearchClose')?.click()
      return
    }
    const mapSheet = document.getElementById('mapLocSheet')
    if (mapSheet?.classList.contains('is-open')) {
      document.getElementById('mapLocCloseBtn')?.click()
      return
    }
    if (document.body.classList.contains('viewing-map')) $('mapFullBtn').click()
  })
  if (!window.AndroidApp) {
    const push = () => history.pushState({ reader: true }, '')
    try { push() } catch {}
    addEventListener('popstate', () => {
      if (window.grimoireAndroidBack?.()) push()
      else history.back()
    })
  }

  return { downloadJSON, handleIncomingBackup, applyImport }
}
