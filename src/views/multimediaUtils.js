export const MAX_GPS_SIGNAL_AGE_MS = 3000
export const MAX_VEHICLE_SIGNAL_AGE_MS = 1500
export const GPS_SAMPLE_WINDOW_MS = 10000
export const GPS_STOP_SPEED_KMH = 2.5
export const GPS_MOVING_SPEED_KMH = 5
export const GPS_STOP_CONFIRMATION_SAMPLES = 3
export const GPS_MOVING_CONFIRMATION_SAMPLES = 2

const SPOTIFY_CONTENT_TYPES = new Set(['track', 'album', 'playlist', 'episode', 'show'])
const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

export const parseSpotifyContent = (value) => {
  const input = value.trim()
  const uriMatch = input.match(/^spotify:(track|album|playlist|episode|show):([A-Za-z0-9]+)$/)

  if (uriMatch && SPOTIFY_CONTENT_TYPES.has(uriMatch[1])) {
    const [, type, id] = uriMatch
    return {
      type,
      id,
      embedUrl: `https://open.spotify.com/embed/${type}/${id}`,
      openUrl: `https://open.spotify.com/${type}/${id}`,
    }
  }

  try {
    const url = new URL(input)
    if (url.hostname !== 'open.spotify.com' && url.hostname !== 'www.open.spotify.com') {
      return null
    }

    const parts = url.pathname.split('/').filter(Boolean)
    const localizedParts = /^intl-[a-z]{2}(?:-[a-z]{2})?$/i.test(parts[0] || '') ? parts.slice(1) : parts
    const contentParts = localizedParts[0] === 'embed' ? localizedParts.slice(1) : localizedParts
    const [type, id] = contentParts

    if (!SPOTIFY_CONTENT_TYPES.has(type) || !/^[A-Za-z0-9]+$/.test(id || '')) {
      return null
    }

    return {
      type,
      id,
      embedUrl: `https://open.spotify.com/embed/${type}/${id}`,
      openUrl: `https://open.spotify.com/${type}/${id}`,
    }
  } catch {
    return null
  }
}

export const getSpotifyEmbedUrl = (value) => parseSpotifyContent(value)?.embedUrl || null

export const getYouTubeVideoId = (value) => {
  const input = value.trim()
  if (YOUTUBE_VIDEO_ID_PATTERN.test(input)) {
    return input
  }

  try {
    const url = new URL(input)
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    let id = null

    if (host === 'youtu.be') {
      id = url.pathname.split('/').filter(Boolean)[0]
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const parts = url.pathname.split('/').filter(Boolean)
      if (url.pathname === '/watch') {
        id = url.searchParams.get('v')
      } else if (['embed', 'shorts', 'live'].includes(parts[0])) {
        id = parts[1]
      }
    }

    return id && YOUTUBE_VIDEO_ID_PATTERN.test(id) ? id : null
  } catch {
    return null
  }
}

export const addGpsMotionSample = (previousState, reading, now = Date.now()) => {
  const previous = previousState || { samples: [], motionState: 'unknown' }
  const validReading =
    reading &&
    Number.isFinite(reading.speedKmh) &&
    reading.speedKmh >= 0 &&
    Number.isFinite(reading.receivedAt) &&
    reading.receivedAt <= now &&
    now - reading.receivedAt <= MAX_GPS_SIGNAL_AGE_MS

  if (!validReading) {
    return { samples: [], motionState: 'unknown' }
  }

  const lastSample = previous.samples[previous.samples.length - 1]
  if (lastSample && reading.receivedAt <= lastSample.receivedAt) {
    return previous
  }

  const samples = [...previous.samples, reading].filter(
    (sample) =>
      sample.receivedAt <= reading.receivedAt &&
      reading.receivedAt - sample.receivedAt <= GPS_SAMPLE_WINDOW_MS,
  )
  const latest = samples.slice(-GPS_STOP_CONFIRMATION_SAMPLES)
  const recent = samples.slice(-GPS_MOVING_CONFIRMATION_SAMPLES)
  let motionState = previous.motionState

  if (
    latest.length === GPS_STOP_CONFIRMATION_SAMPLES &&
    latest.every((sample) => sample.speedKmh <= GPS_STOP_SPEED_KMH) &&
    Math.max(...latest.map((sample) => sample.speedKmh)) -
      Math.min(...latest.map((sample) => sample.speedKmh)) <= GPS_STOP_SPEED_KMH
  ) {
    motionState = 'stopped'
  } else {
    if (
      recent.length === GPS_MOVING_CONFIRMATION_SAMPLES &&
      recent.every((sample) => sample.speedKmh >= GPS_MOVING_SPEED_KMH)
    ) {
      motionState = 'moving'
    } else if (
      recent.length === GPS_MOVING_CONFIRMATION_SAMPLES &&
      recent.every((sample) => sample.speedKmh > GPS_STOP_SPEED_KMH)
    ) {
      motionState = 'unknown'
    }
  }

  return { samples, motionState }
}

export const canPlayVideoSafely = (gpsReading, vehicleReading, now = Date.now()) =>
  Boolean(
    gpsReading &&
      gpsReading.motionState === 'stopped' &&
      Number.isFinite(gpsReading.receivedAt) &&
      now >= gpsReading.receivedAt &&
      now - gpsReading.receivedAt <= MAX_GPS_SIGNAL_AGE_MS &&
      vehicleReading &&
      vehicleReading.source === 'vehicle-controller' &&
      vehicleReading.isSimulated === false &&
      vehicleReading.parkingBrakeEngaged === true &&
      Number.isFinite(vehicleReading.speedKmh) &&
      vehicleReading.speedKmh === 0 &&
      Number.isFinite(vehicleReading.receivedAt) &&
      now >= vehicleReading.receivedAt &&
      now - vehicleReading.receivedAt <= MAX_VEHICLE_SIGNAL_AGE_MS,
  )

export const getVideoBlockReason = (gpsEnabled, gpsReading, vehicleReading, now = Date.now()) => {
  if (!gpsEnabled) {
    return 'La detección GPS está desactivada; el video permanece bloqueado.'
  }
  if (!gpsReading || !Number.isFinite(gpsReading.speedKmh)) {
    return 'No hay una lectura GPS reciente y confiable.'
  }
  if (now < gpsReading.receivedAt || now - gpsReading.receivedAt > MAX_GPS_SIGNAL_AGE_MS) {
    return 'La lectura GPS está desactualizada.'
  }
  if (gpsReading.motionState !== 'stopped') {
    return gpsReading.motionState === 'moving'
      ? 'El GPS confirma movimiento del vehículo.'
      : 'Se necesitan varias lecturas GPS consistentes para confirmar que está detenido.'
  }
  if (!vehicleReading) {
    return 'No hay una señal confiable del controlador del vehículo.'
  }
  if (
    !Number.isFinite(vehicleReading.receivedAt) ||
    now < vehicleReading.receivedAt ||
    now - vehicleReading.receivedAt > MAX_VEHICLE_SIGNAL_AGE_MS
  ) {
    return 'La señal del controlador del vehículo está desactualizada.'
  }
  if (vehicleReading.isSimulated !== false || vehicleReading.source !== 'vehicle-controller') {
    return 'La señal del controlador no es confiable.'
  }
  if (vehicleReading.speedKmh !== 0) {
    return 'El controlador indica que el vehículo no está detenido.'
  }
  if (vehicleReading.parkingBrakeEngaged !== true) {
    return 'El freno de estacionamiento no está confirmado como activado.'
  }
  return ''
}
