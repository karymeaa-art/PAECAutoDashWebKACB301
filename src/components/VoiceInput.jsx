import { useEffect, useRef, useState } from 'react'

const getSpeechRecognition = () => {
  if (typeof window === 'undefined') {
    return null
  }
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

const getRecognitionErrorMessage = (code) => {
  const messages = {
    'not-allowed': 'Permiso de micrófono denegado. Habilítalo en la configuración del navegador.',
    'service-not-allowed': 'El navegador no permite utilizar el servicio de reconocimiento de voz.',
    'audio-capture': 'No se encontró un micrófono disponible.',
    'no-speech': 'No se detectó voz. Puedes intentarlo de nuevo.',
    network: 'El reconocimiento de voz requiere conexión o no está disponible en este momento.',
    aborted: 'La captura de voz se detuvo.',
  }
  return messages[code] || `No se pudo reconocer la voz (${code || 'error desconocido'}).`
}

function VoiceInput({ autoSend, onRecognized, onInterim, isSpeaking }) {
  const [supported] = useState(() => Boolean(getSpeechRecognition()))
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState('')
  const recognitionRef = useRef(null)
  const listeningRef = useRef(false)
  const finalTranscriptRef = useRef('')
  const callbacksRef = useRef({ autoSend, onRecognized, onInterim })
  const autoSendRef = useRef(autoSend)
  const wasStoppedByUserRef = useRef(false)

  useEffect(() => {
    callbacksRef.current = { autoSend, onRecognized, onInterim }
    autoSendRef.current = autoSend
  }, [autoSend, onRecognized, onInterim])

  useEffect(() => {
    const SpeechRecognition = getSpeechRecognition()
    if (!SpeechRecognition) {
      return undefined
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'es-MX'
    recognition.continuous = false
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      listeningRef.current = true
      finalTranscriptRef.current = ''
      wasStoppedByUserRef.current = false
      setListening(true)
      setMessage('')
    }

    recognition.onresult = (event) => {
      let finalTranscript = ''
      let interimTranscript = ''

      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index]
        const transcript = result[0]?.transcript || ''
        if (result.isFinal) {
          finalTranscript += `${transcript} `
        } else {
          interimTranscript += `${transcript} `
        }
      }

      finalTranscriptRef.current = finalTranscript.trim()
      callbacksRef.current.onInterim?.(interimTranscript.trim())

      if (finalTranscriptRef.current) {
        callbacksRef.current.onRecognized?.(finalTranscriptRef.current, false)
      }
    }

    recognition.onerror = (event) => {
      setMessage(getRecognitionErrorMessage(event.error))
    }

    recognition.onend = () => {
      listeningRef.current = false
      setListening(false)
      callbacksRef.current.onInterim?.('')
      const transcript = finalTranscriptRef.current.trim()
      if (transcript) {
        callbacksRef.current.onRecognized?.(transcript, autoSendRef.current)
        setMessage(autoSendRef.current ? 'Pregunta reconocida y enviada.' : 'Texto reconocido. Puedes corregirlo antes de enviarlo.')
      } else if (wasStoppedByUserRef.current) {
        setMessage('Escucha detenida.')
      }
    }

    recognitionRef.current = recognition
    return () => {
      listeningRef.current = false
      recognition.onstart = null
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      recognition.abort()
      recognitionRef.current = null
    }
  }, [])

  useEffect(() => {
    if (isSpeaking && listeningRef.current) {
      wasStoppedByUserRef.current = true
      recognitionRef.current?.abort()
    }
  }, [isSpeaking])

  const startListening = () => {
    const recognition = recognitionRef.current
    if (!recognition || listeningRef.current || isSpeaking) {
      return
    }

    finalTranscriptRef.current = ''
    wasStoppedByUserRef.current = false
    setMessage('Solicitando acceso al micrófono...')
    try {
      recognition.start()
    } catch (error) {
      if (error?.name === 'InvalidStateError') {
        return
      }
      setMessage('No se pudo iniciar el micrófono. Revisa los permisos del navegador.')
      console.error('No se pudo iniciar el reconocimiento de voz:', error)
    }
  }

  const stopListening = () => {
    if (!listeningRef.current) {
      return
    }
    wasStoppedByUserRef.current = true
    recognitionRef.current?.stop()
  }

  const toggleListening = () => {
    if (listeningRef.current) {
      stopListening()
      return
    }
    startListening()
  }

  return (
    <div className="voice-input-control">
      <button
        type="button"
        className={`chat-microphone-button ${listening ? 'is-listening' : ''}`}
        onClick={toggleListening}
        disabled={!supported || isSpeaking}
        aria-pressed={listening}
        aria-label={listening ? 'Detener micrófono' : 'Iniciar reconocimiento de voz'}
        title={!supported ? 'Este navegador no admite reconocimiento de voz' : undefined}
      >
        <span aria-hidden="true">{listening ? '■' : '🎙'}</span>
        <span>{listening ? 'Detener' : 'Hablar'}</span>
      </button>
      {!supported && <small className="voice-input-message">Reconocimiento de voz no disponible; puedes escribir tu pregunta.</small>}
      {listening && <small className="voice-listening-indicator" role="status">Escuchando...</small>}
      {message && <small className="voice-input-message" role="status">{message}</small>}
    </div>
  )
}

export default VoiceInput
