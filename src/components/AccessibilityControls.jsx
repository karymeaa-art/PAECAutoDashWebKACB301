import { useState } from 'react'
import { useVoiceAccessibility } from './VoiceAccessibility'

export function AccessibilityControls({ navigationData }) {
  const voice = useVoiceAccessibility()
  const [open, setOpen] = useState(false)

  if (!voice) {
    return null
  }

  const readNavigation = () => {
    if (!navigationData?.available) {
      voice.speak('No hay información de navegación disponible en este momento.', 1)
      return
    }

    const parts = []
    if (navigationData.instruction) parts.push(navigationData.instruction)
    if (navigationData.distance) parts.push(`Distancia restante: ${navigationData.distance}`)
    if (navigationData.heading) parts.push(`Dirección: ${navigationData.heading}`)
    if (navigationData.eta) parts.push(`Tiempo estimado de llegada: ${navigationData.eta}`)
    voice.speak(parts.join('. '), 1)
  }

  return (
    <div className="accessibility-controls">
      <button
        type="button"
        className={`voice-toggle ${voice.enabled ? 'active' : ''}`}
        aria-pressed={voice.enabled}
        onClick={() => voice.setEnabled((current) => !current)}
        title={voice.enabled ? 'Desactivar instrucciones por voz' : 'Activar instrucciones por voz'}
      >
        <span aria-hidden="true">{voice.enabled ? '◉' : '○'}</span>
        <span>{voice.enabled ? 'Voz activa' : 'Voz apagada'}</span>
      </button>
      <button type="button" className="voice-settings-button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Ajustes de voz
      </button>
      {open && (
        <div className="voice-settings-panel" role="dialog" aria-label="Configuración de accesibilidad por voz">
          {!voice.supported && <p className="voice-warning">Este navegador no admite síntesis de voz.</p>}
          <label>
            Voz española
            <select value={voice.voiceUri} onChange={(event) => voice.setVoiceUri(event.target.value)}>
              <option value="">Voz automática en español</option>
              {voice.voices
                .filter((item) => /^es\b/i.test(item.lang))
                .map((item) => (
                  <option key={item.voiceURI} value={item.voiceURI}>{item.name}</option>
                ))}
            </select>
          </label>
          <label>
            Velocidad
            <input type="range" min="0.5" max="2" step="0.1" value={voice.rate} onChange={(event) => voice.setRate(Number(event.target.value))} />
            <span>{voice.rate.toFixed(1)}x</span>
          </label>
          <label>
            Volumen
            <input type="range" min="0" max="1" step="0.05" value={voice.volume} onChange={(event) => voice.setVolume(Number(event.target.value))} />
            <span>{Math.round(voice.volume * 100)}%</span>
          </label>
          <label>
            Límite de velocidad
            <input type="number" min="0" max="200" step="1" value={voice.speedLimit} onChange={(event) => voice.setSpeedLimit(Math.max(0, Number(event.target.value) || 0))} />
            <span>km/h</span>
          </label>
          <div className="voice-actions">
            <button type="button" onClick={readNavigation}>Leer navegación</button>
            <button type="button" onClick={voice.cancelSpeech}>Cancelar mensajes</button>
          </div>
          <small className="voice-status" aria-live="polite">{voice.status}</small>
        </div>
      )}
    </div>
  )
}

