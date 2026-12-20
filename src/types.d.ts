declare const __CAP__: boolean
declare const __PERSONAL__: boolean
declare const __PACK_VERSION__: string

declare module '*?raw' { const value: string; export default value }
declare module '*.css'

declare module 'react-dom' {
  export function flushSync<R>(fn: () => R): R
}
declare module 'react-dom/client' {
  import type { ReactNode } from 'react'
  export interface Root {
    render(children: ReactNode): void
    unmount(): void
  }
  export function createRoot(container: Element | DocumentFragment): Root
}

declare module '@capacitor/core' {
  export const Capacitor: {
    isNativePlatform(): boolean
    getPlatform(): string
  }
}
declare module '@capacitor-community/sqlite' {
  export const CapacitorSQLite: any
  export class SQLiteConnection {
    constructor(sqlite: any)
    checkConnectionsConsistency(): Promise<{ result?: boolean }>
    isConnection(db: string, readonly: boolean): Promise<{ result?: boolean }>
    retrieveConnection(db: string, readonly: boolean): Promise<any>
    createConnection(db: string, encrypted: boolean, mode: string, version: number, readonly: boolean): Promise<any>
  }
}
declare module '@capacitor/app' {
  export const App: {
    addListener(event: string, cb: () => void): Promise<any>
    exitApp(): Promise<void>
    minimizeApp(): Promise<void>
  }
}
declare module '@capacitor/share' {
  export const Share: {
    share(opts: { title?: string; text?: string; url?: string; files?: string[]; dialogTitle?: string }): Promise<any>
  }
}
declare module '@capacitor/haptics' {
  export const Haptics: { impact(opts: { style: any }): Promise<void>; selectionChanged(): Promise<void> }
  export const ImpactStyle: { Light: string; Medium: string; Heavy: string }
}
declare module '@capacitor-community/keep-awake' {
  export const KeepAwake: { keepAwake(): Promise<void>; allowSleep(): Promise<void> }
}
declare module '@capacitor/filesystem' {
  export const Filesystem: {
    writeFile(opts: { path: string; data: string; directory: any; encoding: any }): Promise<{ uri: string }>
  }
  export const Directory: { Cache: string; Documents: string }
  export const Encoding: { UTF8: string }
}

interface Window {
  AndroidApp?: any
  grimoireAndroidBack?: () => boolean
  grimoireImport?: (data: unknown, mode: string) => void
  grimoireBeginImport?: (mode: string) => void
  grimoireAppendImport?: (encoded: string) => void
  grimoireFinishImport?: () => void
  rememberView?: () => void
  __pack?: string
}
