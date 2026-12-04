import { useEffect, useRef, useState } from 'react'

function isStandaloneDisplay() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
}

function PwaControls() {
  const [online, setOnline] = useState(() => navigator.onLine)
  const [installed, setInstalled] = useState(isStandaloneDisplay)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installHelpOpen, setInstallHelpOpen] = useState(false)
  const [registration, setRegistration] = useState(null)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const refreshAfterUpdate = useRef(false)

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    const handleAppInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
      setInstallHelpOpen(false)
    }
    const handleDisplayModeChange = () => setInstalled(isStandaloneDisplay())

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    const displayMode = window.matchMedia('(display-mode: standalone)')
    displayMode.addEventListener?.('change', handleDisplayModeChange)

    let activeRegistration
    let disposed = false
    let installingWorker

    const handleControllerChange = () => {
      if (refreshAfterUpdate.current) {
        window.location.reload()
      }
    }

    const handleWorkerStateChange = () => {
      if (
        installingWorker?.state === 'installed'
        && navigator.serviceWorker.controller
      ) {
        setUpdateAvailable(true)
      }
    }

    const watchInstallingWorker = () => {
      installingWorker = activeRegistration?.installing
      installingWorker?.addEventListener('statechange', handleWorkerStateChange)
    }

    const handleUpdateFound = () => watchInstallingWorker()

    async function registerServiceWorker() {
      if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
        return
      }

      try {
        activeRegistration = await navigator.serviceWorker.ready
        if (disposed) {
          return
        }

        setRegistration(activeRegistration)
        activeRegistration.addEventListener('updatefound', handleUpdateFound)
        navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)

        if (activeRegistration.waiting && navigator.serviceWorker.controller) {
          setUpdateAvailable(true)
        }
        if (activeRegistration.installing) {
          watchInstallingWorker()
        }
      } catch (error) {
        console.error('No se pudo consultar la versión del Service Worker de AutoDash.', error)
      }
    }

    registerServiceWorker()

    return () => {
      disposed = true
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
      displayMode.removeEventListener?.('change', handleDisplayModeChange)
      activeRegistration?.removeEventListener('updatefound', handleUpdateFound)
      installingWorker?.removeEventListener('statechange', handleWorkerStateChange)
      navigator.serviceWorker?.removeEventListener('controllerchange', handleControllerChange)
    }
  }, [])

  const handleInstall = async () => {
    if (!installPrompt) {
      setInstallHelpOpen(true)
      return
    }

    try {
      await installPrompt.prompt()
      const { outcome } = await installPrompt.userChoice
      if (outcome === 'accepted') {
        setInstalled(true)
      }
      setInstallPrompt(null)
    } catch (error) {
      console.error('No se pudo iniciar la instalación de AutoDash.', error)
    }
  }

  const handleUpdate = () => {
    if (!registration?.waiting) {
      console.error('La actualización de AutoDash ya no está disponible.')
      setUpdateAvailable(false)
      return
    }

    refreshAfterUpdate.current = true
    registration.waiting.postMessage({ type: 'SKIP_WAITING' })
  }

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)

  return (
    <>
      <span className={`header-status${online ? '' : ' is-offline'}`} aria-live="polite">
        <span className="status-dot" />
        {online ? 'En línea' : 'Sin conexión'}
      </span>

      {!installed && (
        <button
          type="button"
          className="header-button pwa-install-button"
          onClick={handleInstall}
          aria-label="Instalar AutoDash"
        >
          Instalar
        </button>
      )}

      {!online && (
        <div className="pwa-banner pwa-offline-banner" role="status">
          Sin conexión. El tablero y los datos guardados siguen disponibles; mapas, clima y servicios multimedia requieren internet.
        </div>
      )}

      {updateAvailable && (
        <div className="pwa-banner pwa-update-banner" role="status">
          <span>Hay una actualización disponible.</span>
          <button type="button" onClick={handleUpdate}>Actualizar</button>
        </div>
      )}

      {installHelpOpen && (
        <div className="pwa-install-help" role="dialog" aria-labelledby="pwa-install-title">
          <strong id="pwa-install-title">Instalar AutoDash</strong>
          <p>
            {isIOS
              ? 'En Safari, toca Compartir y elige “Añadir a pantalla de inicio”.'
              : 'En Chrome o Edge, usa “Instalar aplicación” en el menú o el icono de instalación de la barra de direcciones. En Android, también puedes elegir “Agregar a pantalla principal”.'}
          </p>
          <p>La instalación requiere HTTPS (o localhost) y un navegador compatible.</p>
          <button type="button" onClick={() => setInstallHelpOpen(false)}>Cerrar</button>
        </div>
      )}
    </>
  )
}

export default PwaControls
