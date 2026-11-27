function ChatMessage({ message, onResend, onSpeak, onStopSpeaking }) {
  const isUser = message.role === 'user'

  return (
    <article className={`chat-message ${isUser ? 'chat-message-user' : 'chat-message-assistant'}`}>
      <div className="chat-message-author">{isUser ? 'Tú' : 'AutoDash AI'}</div>
      <div className="chat-message-bubble">
        <p>{message.text}</p>
        {!isUser && (
          <div className="chat-message-actions">
            <button type="button" onClick={() => onSpeak(message.text)} aria-label="Leer respuesta">Leer</button>
            <button type="button" onClick={onStopSpeaking} aria-label="Detener lectura">Detener</button>
            {onResend && <button type="button" onClick={() => onResend(message)} aria-label="Volver a enviar">Reenviar</button>}
          </div>
        )}
      </div>
    </article>
  )
}

export default ChatMessage
