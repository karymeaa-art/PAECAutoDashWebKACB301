export const DEFAULT_SPEED_LIMIT = 30

export const getNextSpeedAlertState = (previousExceeded, speedKmh, speedLimit) => {
  const safeSpeed = Number.isFinite(Number(speedKmh)) ? Number(speedKmh) : 0
  const safeLimit = Number.isFinite(Number(speedLimit)) ? Number(speedLimit) : DEFAULT_SPEED_LIMIT
  const exceeded = safeSpeed > safeLimit

  return {
    exceeded,
    shouldAlert: exceeded && !previousExceeded,
  }
}

