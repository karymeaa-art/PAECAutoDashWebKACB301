export const readStorage = (key, fallback = null) => {
  try {
    const value = window.localStorage.getItem(key)
    return value === null ? fallback : value
  } catch (error) {
    console.warn(`No se pudo leer "${key}" desde localStorage:`, error)
    return fallback
  }
}

export const writeStorage = (key, value) => {
  try {
    window.localStorage.setItem(key, value)
    return true
  } catch (error) {
    console.warn(`No se pudo guardar "${key}" en localStorage:`, error)
    return false
  }
}
