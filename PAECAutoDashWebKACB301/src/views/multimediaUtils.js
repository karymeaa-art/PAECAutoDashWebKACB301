export const MAX_GPS_SIGNAL_AGE_MS = 3000

const SPOTIFY_CONTENT_TYPES = new Set(['track', 'album', 'playlist', 'episode', 'show'])
const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

export const getSpotifyEmbedUrl = (value) => {
  const input = value.trim()
  const uriMatch = input.match(/^spotify:(track|album|playlist|episode|show):([A-Za-z0-9]+)$/)

  if (uriMatch && SPOTIFY_CONTENT_TYPES.has(uriMatch[1])) {
    return `https://open.spotify.com/embed/${uriMatch[1]}/${uriMatch[2]}`
  }

  try {
    const url = new URL(input)
    if (url.hostname !== 'open.spotify.com' && url.hostname !== 'www.open.spotify.com') {
      return null
    }

    const parts = url.pathname.split('/').filter(Boolean)
    const contentParts = parts[0] === 'embed' ? parts.slice(1) : parts
    const [type, id] = contentParts

    if (!SPOTIFY_CONTENT_TYPES.has(type) || !/^[A-Za-z0-9]+$/.test(id || '')) {
      return null
    }

    return `https://open.spotify.com/embed/${type}/${id}`
  } catch {
    return null
  }
}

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

export const canPlayVideoAtStoppedSpeed = (reading, now = Date.now()) =>
  Boolean(
    reading &&
      Number.isFinite(reading.speedKmh) &&
      reading.speedKmh === 0 &&
      Number.isFinite(reading.receivedAt) &&
      now >= reading.receivedAt &&
      now - reading.receivedAt <= MAX_GPS_SIGNAL_AGE_MS,
  )
