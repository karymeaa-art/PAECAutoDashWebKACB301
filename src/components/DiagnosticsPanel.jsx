import { useEffect, useState } from 'react'

const readNavigationTiming = () => {
  if (!window.performance?.getEntriesByType) {
    return null
  }
  const navigation = window.performance.getEntriesByType('navigation')[0]
  return navigation
    ? {
        loadMs: Math.round(navigation.loadEventEnd),
        responseMs: Math.round(navigation.responseStart),
        domMs: Math.round(navigation.domInteractive),
      }
    : null
}

export default function DiagnosticsPanel() {
  const [open, setOpen] = useState(false)
  const [timing] = useState(() => readNavigationTiming())
  const [online, setOnline] = useState(() => navigator.onLine)
  const [errors, setErrors] = useState([])
  const [memory, setMemory] = useState(null)
  const [interactionMs, setInteractionMs] = useState(null)

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)
    const handleError = (event) => setErrors((previous) => [...previous.slice(-9), event.message || 'Error de JavaScript'])
    const handleInteraction = () => {
      const start = performance.now()
      requestAnimationFrame(() => setInteractionMs(Math.round(performance.now() - start)))
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('error', handleError)
    window.addEventListener('pointerdown', handleInteraction)
    setMemory(window.performance?.memory?.jsHeapSizeLimit ? {
      limitMb: Math.round(window.performance.memory.jsHeapSizeLimit / 1048576),
      usedMb: Math.round(window.performance.memory.usedJSHeapSize / 1048576),
    } : null)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('error', handleError)
      window.removeEventListener('pointerdown', handleInteraction)
    }
  }, [])

  return (
    <div className="diagnostics-controls">
      <button type="button" className="diagnostics-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Diagnóstico
      </button>
      {open && (
        <div className="diagnostics-panel" role="dialog" aria-label="Diagnóstico de rendimiento">
          <dl>
            <div><dt>Carga</dt><dd>{timing ? `${timing.loadMs} ms` : 'No disponible'}</dd></div>
            <div><dt>Respuesta inicial</dt><dd>{timing ? `${timing.responseMs} ms` : 'No disponible'}</dd></div>
            <div><dt>DOM interactivo</dt><dd>{timing ? `${timing.domMs} ms` : 'No disponible'}</dd></div>
            <div><dt>Respuesta táctil</dt><dd>{interactionMs === null ? 'Sin interacción registrada' : `${interactionMs} ms`}</dd></div>
            <div><dt>Conexión</dt><dd>{online ? 'En línea' : 'Sin conexión'}</dd></div>
            <div><dt>Memoria JS</dt><dd>{memory ? `${memory.usedMb} MB usados / ${memory.limitMb} MB límite` : 'API no disponible en este navegador'}</dd></div>
          </dl>
          <div className="diagnostic-errors">
            <strong>Errores JavaScript recientes</strong>
            {errors.length === 0 ? <p>Sin errores registrados en esta sesión.</p> : errors.map((error, index) => <p key={`${error}-${index}`}>{error}</p>)}
          </div>
          <small>RAM física, CPU y consumo energético requieren herramientas externas o medición del hardware vehicular.</small>
        </div>
      )}
    </div>
  )
}
