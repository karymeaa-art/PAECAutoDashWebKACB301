import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_SPEED_LIMIT, getNextSpeedAlertState } from './accessibilityUtils'
import { readStorage, writeStorage } from './storageUtils'

const VoiceContext = createContext(null)

export function VoiceAccessibilityProvider({ children, currentSpeed = 0 }) {
  const [enabled, setEnabled] = useState(() => readStorage('autodash-voice-enabled', 'false') === 'true')
  const [rate, setRate] = useState(() => Number(readStorage('autodash-voice-rate', '1')))
  const [volume, setVolume] = useState(() => Number(readStorage('autodash-voice-volume', '0.85')))
  const [speedLimit, setSpeedLimit] = useState(() =>
    Number(readStorage('autodash-speed-limit', String(DEFAULT_SPEED_LIMIT))),
  )
  const [voices, setVoices] = useState([])
  const [voiceUri, setVoiceUri] = useState(() => readStorage('autodash-voice-uri', ''))
  const [supported, setSupported] = useState(() => 'speechSynthesis' in window)
  const [status, setStatus] = useState('Voz desactivada')
  const queueRef = useRef([])
  const speakingRef = useRef(false)

  const startQueue = useCallback(() => {
    if (!enabled || !supported || speakingRef.current || queueRef.current.length === 0) {
      return
    }

    speakingRef.current = true
    const item = queueRef.current.shift()
    const utterance = new SpeechSynthesisUtterance(item.text)
    const selectedVoice = voices.find((voice) => voice.voiceURI === voiceUri)
    if (selectedVoice) {
      utterance.voice = selectedVoice
    } else {
      const spanishVoice = voices.find((voice) => /^es\b/i.test(voice.lang))
      if (spanishVoice) {
        utterance.voice = spanishVoice
      }
    }
    utterance.lang = selectedVoice?.lang || 'es-ES'
    utterance.rate = Math.max(0.5, Math.min(2, rate))
    utterance.volume = Math.max(0, Math.min(1, volume))
    utterance.onend = () => {
      speakingRef.current = false
      setStatus(queueRef.current.length > 0 ? 'Leyendo siguiente aviso...' : 'Voz activa')
      startQueue()
    }
    utterance.onerror = () => {
      speakingRef.current = false
      setStatus('Voz activa')
      startQueue()
    }

    setStatus(`Leyendo: ${item.text}`)
    window.speechSynthesis.speak(utterance)
  }, [enabled, supported, voices, voiceUri, rate, volume])

  const speak = useCallback((text, priority = 1) => {
    const cleanText = String(text || '').trim()
    if (!enabled || !supported || !cleanText) {
      return
    }

    if (priority >= 2) {
      queueRef.current = [{ text: cleanText, priority }]
      window.speechSynthesis.cancel()
      speakingRef.current = false
    } else {
      queueRef.current.push({ text: cleanText, priority })
      queueRef.current.sort((a, b) => b.priority - a.priority)
    }
    startQueue()
  }, [enabled, supported, startQueue])

  const cancelSpeech = useCallback(() => {
    queueRef.current = []
    speakingRef.current = false
    if (supported) {
      window.speechSynthesis.cancel()
    }
    setStatus(enabled ? 'Voz activa' : 'Voz desactivada')
  }, [enabled, supported])

  useEffect(() => {
    setSupported('speechSynthesis' in window)
    if (!('speechSynthesis' in window)) {
      setStatus('Síntesis de voz no disponible')
      return undefined
    }

    const loadVoices = () => setVoices(window.speechSynthesis.getVoices())
    loadVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices)
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices)
  }, [])

  useEffect(() => {
    writeStorage('autodash-voice-enabled', String(enabled))
    setStatus(enabled ? 'Voz activa' : 'Voz desactivada')
    if (!enabled) {
      cancelSpeech()
    }
  }, [enabled, cancelSpeech])

  useEffect(() => {
    writeStorage('autodash-voice-rate', String(rate))
  }, [rate])
  useEffect(() => {
    writeStorage('autodash-voice-volume', String(volume))
  }, [volume])
  useEffect(() => {
    writeStorage('autodash-speed-limit', String(speedLimit))
  }, [speedLimit])
  useEffect(() => {
    writeStorage('autodash-voice-uri', voiceUri)
  }, [voiceUri])

  const speedExceededRef = useRef(false)
  useEffect(() => {
    const result = getNextSpeedAlertState(speedExceededRef.current, currentSpeed, speedLimit)
    if (result.shouldAlert) {
      speak('Advertencia: velocidad superior al límite establecido.', 2)
    }
    speedExceededRef.current = result.exceeded
  }, [currentSpeed, speedLimit, speak])

  const value = useMemo(() => ({
    enabled,
    setEnabled,
    rate,
    setRate,
    volume,
    setVolume,
    speedLimit,
    setSpeedLimit,
    voices,
    voiceUri,
    setVoiceUri,
    supported,
    status,
    speak,
    cancelSpeech,
  }), [enabled, rate, volume, speedLimit, voices, voiceUri, supported, status, speak, cancelSpeech])

  return <VoiceContext.Provider value={value}>{children}</VoiceContext.Provider>
}

export function useVoiceAccessibility() {
  return useContext(VoiceContext)
}

