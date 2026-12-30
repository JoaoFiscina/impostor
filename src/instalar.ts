interface EventoInstalar extends Event { prompt(): Promise<void> }

let evento: EventoInstalar | null = null
const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((o) => o())

// O navegador dispara isto cedo, antes de a tela inicial existir.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  evento = e as EventoInstalar
  avisar()
})
window.addEventListener('appinstalled', () => { evento = null; avisar() })

export const assinarInstalacao = (o: () => void) => { ouvintes.add(o); return () => { ouvintes.delete(o) } }
export const podeInstalar = () => evento !== null
export async function instalar() {
  const atual = evento
  evento = null
  avisar()
  await atual?.prompt()
}
export const instalado = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const ehIphone = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
