import test from 'node:test'
import assert from 'node:assert'
import { DEFAULT_SPEED_LIMIT, getNextSpeedAlertState } from './accessibilityUtils.js'

test('alerta solo al cruzar por primera vez el límite', () => {
  const first = getNextSpeedAlertState(false, 31, 30)
  assert.equal(first.exceeded, true)
  assert.equal(first.shouldAlert, true)

  const repeated = getNextSpeedAlertState(first.exceeded, 35, 30)
  assert.equal(repeated.shouldAlert, false)
})

test('permite una nueva alerta después de volver a velocidad normal', () => {
  const normal = getNextSpeedAlertState(true, 20, 30)
  assert.equal(normal.exceeded, false)
  assert.equal(normal.shouldAlert, false)

  const nextViolation = getNextSpeedAlertState(normal.exceeded, 31, 30)
  assert.equal(nextViolation.shouldAlert, true)
})

test('usa el límite predeterminado válido', () => {
  assert.equal(DEFAULT_SPEED_LIMIT, 30)
  assert.equal(getNextSpeedAlertState(false, 29, 30).shouldAlert, false)
})
