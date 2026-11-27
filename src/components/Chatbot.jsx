import { useEffect, useRef, useState } from 'react'
import ChatMessage from './ChatMessage'
import { createChatContext, generateLocalChatResponse } from '../services/chatbotService'
import { isAiApiConfigured, requestAiResponse } from '../services/aiService'
import { useVoiceAccessibility } from './VoiceAccessibility'
import VoiceInput from './VoiceInput'

const SUGGESTIONS = [
  '¿Cuál es la velocidad actual?',
  '¿Cuánta batería tenemos?',
  '¿Tenemos tareas pendientes de mantenimiento?',
  '¿Cómo puedo buscar un destino?',
]

function Chatbot({ dashboardData }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hola. Soy AutoDash AI. Puedo explicar los módulos y consultar los datos disponibles del tablero.',
    },
  ])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [shareDashboardData, setShareDashboardData] = useState(false)
  const [autoSendVoice, setAutoSendVoice] = useState(true)
  const [interimTranscript, setInterimTranscript] = useState('')
  const conversationRef = useRef(null)
  const voice = useVoiceAccessibility()
  const isSpeaking = Boolean(voice?.status.startsWith('Leyendo:'))

  useEffect(() => {
    conversationRef.current?.scrollTo({
      top: conversationRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages, loading])

  const sendQuestion = async (question) => {
    const text = String(question || '').trim()
    if (!text || loading) {
      return
    }

    setNotice('')
    setDraft('')
    const userMessage = { role: 'user', text }
    const context = createChatContext(dashboardData)
    setMessages((previous) => [...previous, userMessage])
    setLoading(true)

    try {
      const history = [...messages, userMessage]
      let answer = null

      if (isAiApiConfigured()) {
        answer = await requestAiResponse({
          question: text,
          history,
          dashboardContext: shareDashboardData ? context : undefined,
        })
      }

      if (!answer) {
        answer = generateLocalChatResponse(text, context, history.slice(0, -1))
      }

      setMessages((previous) => [...previous, { role: 'assistant', text: answer }])
      if (voice?.enabled && voice.supported) {
        voice.speak(answer, 1)
      }
    } catch (error) {
      console.error('No se pudo generar la respuesta del chatbot:', error)
      const localAnswer = generateLocalChatResponse(text, context, history.slice(0, -1))
      const fallbackAnswer = `${localAnswer} El servicio de IA externo no respondió; esta respuesta se generó localmente.`
      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          text: fallbackAnswer,
        },
      ])
      if (voice?.enabled && voice.supported) {
        voice.speak(fallbackAnswer, 1)
      }
      setNotice('Se usó el modo local por un error del servicio externo.')
    } finally {
      setLoading(false)
    }
  }

  const clearConversation = () => {
    setMessages([
      {
        role: 'assistant',
        text: 'Conversación reiniciada. ¿Qué deseas consultar?',
      },
    ])
    setDraft('')
    setNotice('')
  }

  const resendUserMessage = (message) => {
    sendQuestion(message.text)
  }

  const speakResponse = (text) => {
    if (!voice?.enabled) {
      setNotice('Activa Respuestas habladas en este chat para leer las respuestas.')
      return
    }
    voice.speak(text, 1)
  }

  return (
    <div className="chatbot-page">
      <div className="chatbot-header">
        <div>
          <span className="chip chip-cyan">Asistente IA</span>
          <h2>AutoDash AI</h2>
          <p>{isAiApiConfigured() ? 'IA externa configurada' : 'Modo local con datos reales disponibles'}</p>
        </div>
        <div className="chatbot-header-actions">
          <button
            type="button"
            className={`chat-voice-toggle ${voice?.enabled ? 'active' : ''}`}
            aria-pressed={Boolean(voice?.enabled)}
            onClick={() => voice?.setEnabled((enabled) => !enabled)}
            disabled={!voice?.supported}
          >
            Respuestas habladas: {voice?.enabled ? 'activadas' : 'desactivadas'}
          </button>
          {isSpeaking && (
            <button type="button" className="chat-clear-button" onClick={voice?.cancelSpeech}>
              Detener respuesta
            </button>
          )}
          <button type="button" className="chat-clear-button" onClick={clearConversation}>
            Limpiar conversación
          </button>
        </div>
      </div>

      {voice?.enabled && voice.supported && (
        <div className="chatbot-voice-settings">
          <label>
            Velocidad de voz
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={voice.rate}
              onChange={(event) => voice.setRate(Number(event.target.value))}
            />
            <span>{voice.rate.toFixed(1)}x</span>
          </label>
          <label>
            Volumen
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={voice.volume}
              onChange={(event) => voice.setVolume(Number(event.target.value))}
            />
            <span>{Math.round(voice.volume * 100)}%</span>
          </label>
        </div>
      )}

      {isAiApiConfigured() && (
        <label className="chatbot-consent">
          <input
            type="checkbox"
            checked={shareDashboardData}
            onChange={(event) => setShareDashboardData(event.target.checked)}
          />
          Permitir enviar datos del tablero a la API configurada para esta conversación
        </label>
      )}

      <div className="chatbot-layout">
        <aside className="chatbot-suggestions">
          <strong>Preguntas sugeridas</strong>
          {SUGGESTIONS.map((suggestion) => (
            <button key={suggestion} type="button" onClick={() => sendQuestion(suggestion)}>
              {suggestion}
            </button>
          ))}
        </aside>

        <section className="chatbot-conversation" aria-label="Conversación con AutoDash AI">
          <div className="chatbot-messages" ref={conversationRef} aria-live="polite">
            {messages.map((message, index) => {
              const previousUserMessage = message.role === 'assistant'
                ? [...messages].slice(0, index).reverse().find((item) => item.role === 'user')
                : null

              return (
                <ChatMessage
                  key={`${message.role}-${index}`}
                  message={message}
                  onResend={previousUserMessage ? () => resendUserMessage(previousUserMessage) : null}
                  onSpeak={speakResponse}
                  onStopSpeaking={() => voice?.cancelSpeech()}
                />
              )
            })}
            {loading && (
              <div className="chat-loading" role="status">
                <span />
                <span />
                <span />
                <small>Procesando pregunta...</small>
              </div>
            )}
            {isSpeaking && (
              <div className="chat-speaking-indicator" role="status">
                Respondiendo en voz alta...
              </div>
            )}
          </div>

          {notice && <p className="chatbot-notice" role="status">{notice}</p>}

          <form
            className="chatbot-input"
            onSubmit={(event) => {
              event.preventDefault()
              sendQuestion(draft)
            }}
          >
            <label className="chatbot-input-label" htmlFor="chatbot-question">Pregunta para AutoDash AI</label>
            <div>
              <VoiceInput
                autoSend={autoSendVoice}
                onRecognized={(text, shouldSend) => {
                  setDraft(text)
                  if (shouldSend) {
                    setInterimTranscript('')
                    sendQuestion(text)
                  }
                }}
                onInterim={setInterimTranscript}
                isSpeaking={isSpeaking}
              />
              <input
                id="chatbot-question"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Escribe tu pregunta..."
                autoComplete="off"
              />
              <button type="submit" disabled={!draft.trim() || loading}>
                Enviar
              </button>
            </div>
            <label className="voice-auto-send-option">
              <input
                type="checkbox"
                checked={autoSendVoice}
                onChange={(event) => setAutoSendVoice(event.target.checked)}
              />
              Enviar automáticamente la pregunta reconocida
            </label>
            {interimTranscript && (
              <small className="voice-transcript-preview" aria-live="polite">
                Escuchando: {interimTranscript}
              </small>
            )}
          </form>
        </section>
      </div>
    </div>
  )
}

export default Chatbot
