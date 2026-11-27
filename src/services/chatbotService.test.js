import test from 'node:test'
import assert from 'node:assert'
import { generateLocalChatResponse } from './chatbotService.js'

test('reports the real battery value from dashboard context', () => {
  const answer = generateLocalChatResponse('¿Cuánta batería tenemos?', {
    battery: 75,
    batterySimulated: true,
  })
  assert.match(answer, /75 %/)
  assert.match(answer, /estimado/)
})

test('reports missing dashboard speed instead of inventing one', () => {
  const answer = generateLocalChatResponse('¿Cuál es la velocidad actual?', {})
  assert.match(answer, /no puedo consultar/i)
})

test('reports real maintenance pending task count', () => {
  const answer = generateLocalChatResponse('¿Tenemos tareas pendientes de mantenimiento?', {
    maintenanceTasks: [
      { status: 'todo' },
      { status: 'doing' },
      { status: 'done' },
    ],
  })
  assert.match(answer, /2 tareas pendientes/)
})

test('keeps project answers in Spanish', () => {
  const answer = generateLocalChatResponse('¿Cómo se calcula la ruta?', {})
  assert.match(answer, /Leaflet|ruta/i)
})

test('answers map and solar charging questions', () => {
  assert.match(generateLocalChatResponse('¿Cómo funciona el mapa?', {}), /OpenStreetMap/)
  assert.match(generateLocalChatResponse('¿Cómo aprovechar mejor la energía solar?', {}), /no controla la carga solar/)
})

test('uses the previous user question for short follow-ups', () => {
  const answer = generateLocalChatResponse('¿Y eso?', {}, [
    { role: 'user', text: '¿Qué significa el ETA?' },
    { role: 'assistant', text: 'ETA es el tiempo estimado de llegada.' },
  ])
  assert.match(answer, /Sobre tu pregunta anterior/)
  assert.match(answer, /ETA/)
})

test('reports available climate, route, autonomy and consumption values', () => {
  const context = {
    climate: { available: true, city: 'Alhuey', description: 'cielo claro', temperatureC: 25 },
    navigation: { available: true, distance: '4.2 km', heading: 'N hacia destino', eta: '8 min' },
    autonomyRemainingKm: 6.4,
    consumedPercent: 12.5,
    tripActive: true,
  }
  assert.match(generateLocalChatResponse('¿Qué clima tenemos?', context), /25 °C/)
  assert.match(generateLocalChatResponse('¿Cuál es el ETA?', context), /8 min/)
  assert.match(generateLocalChatResponse('¿Qué significa autonomía disponible?', context), /6.40 km/)
  assert.match(generateLocalChatResponse('¿Cuánto consumo llevamos?', context), /12.5 %/)
})
