import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canPlayVideoAtStoppedSpeed,
  getSpotifyEmbedUrl,
  getYouTubeVideoId,
  MAX_GPS_SIGNAL_AGE_MS,
} from './multimediaUtils.js'

test('converts supported Spotify links and URIs into official embeds', () => {
  assert.equal(
    getSpotifyEmbedUrl('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=test'),
    'https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M',
  )
  assert.equal(
    getSpotifyEmbedUrl('spotify:track:4uLU6hMCjMI75M1A2tKUQC'),
    'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC',
  )
  assert.equal(getSpotifyEmbedUrl('https://example.com/track/123'), null)
  assert.equal(getSpotifyEmbedUrl('https://open.spotify.com/user/name'), null)
})

test('extracts YouTube IDs from direct IDs and supported link formats', () => {
  assert.equal(getYouTubeVideoId('dQw4w9WgXcQ'), 'dQw4w9WgXcQ')
  assert.equal(getYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=3'), 'dQw4w9WgXcQ')
  assert.equal(
    getYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'dQw4w9WgXcQ',
  )
  assert.equal(getYouTubeVideoId('https://youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ')
  assert.equal(getYouTubeVideoId('https://example.com/watch?v=dQw4w9WgXcQ'), null)
  assert.equal(getYouTubeVideoId('https://youtu.be/not-a-valid-id'), null)
})

test('allows video only with a fresh, explicit zero-speed GPS reading', () => {
  const now = 10000
  assert.equal(canPlayVideoAtStoppedSpeed(null, now), false)
  assert.equal(canPlayVideoAtStoppedSpeed({ speedKmh: 0, receivedAt: now - 1 }, now), true)
  assert.equal(canPlayVideoAtStoppedSpeed({ speedKmh: 1, receivedAt: now }, now), false)
  assert.equal(
    canPlayVideoAtStoppedSpeed({ speedKmh: 0, receivedAt: now - MAX_GPS_SIGNAL_AGE_MS - 1 }, now),
    false,
  )
  assert.equal(canPlayVideoAtStoppedSpeed({ speedKmh: 0, receivedAt: now + 1 }, now), false)
})
