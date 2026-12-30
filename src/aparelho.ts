import { useEffect } from 'react'

let audio: AudioContext | null = null

export function tocar(notas: number[]) {
  try {
    audio ??= new AudioContext()
    void audio.resume()
    notas.forEach((frequencia, i) => {
      const inicio = audio!.currentTime + i * 0.13
      const som = audio!.createOscillator()
      const volume = audio!.createGain()
      som.type = 'triangle'
      som.frequency.value = frequencia
      volume.gain.setValueAtTime(0.0001, inicio)
      volume.gain.exponentialRampToValueAtTime(0.18, inicio + 0.02)
      volume.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.24)
      som.connect(volume).connect(audio!.destination)
      som.start(inicio)
      som.stop(inicio + 0.25)
    })
  } catch { /* sem som neste aparelho */ }
}

export const vibrar = (padrao: number | number[]) => { navigator.vibrate?.(padrao) }

export function useTelaAcesa(ativa: boolean) {
  useEffect(() => {
    if (!ativa || !('wakeLock' in navigator)) return
    let trava: WakeLockSentinel | null = null
    let cancelado = false
    const pedir = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const nova = await navigator.wakeLock.request('screen')
        if (cancelado) void nova.release()
        else trava = nova
      } catch { /* bateria fraca ou permissão negada */ }
    }
    void pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      cancelado = true
      document.removeEventListener('visibilitychange', pedir)
      void trava?.release()
    }
  }, [ativa])
}
