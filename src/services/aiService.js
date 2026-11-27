const API_URL = import.meta.env.VITE_CHATBOT_API_URL?.trim() || ''

export const isAiApiConfigured = () => Boolean(API_URL)

export const requestAiResponse = async ({ question, history, dashboardContext }) => {
  if (!API_URL) {
    return null
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: history.slice(-12).map((message) => ({
        role: message.role === 'assistant' ? 'assistant' : 'user',
        content: message.text,
      })),
      question,
      dashboardContext,
    }),
  })

  if (!response.ok) {
    throw new Error(`El servicio de IA respondió HTTP ${response.status}.`)
  }

  const data = await response.json()
  if (typeof data.answer !== 'string' || !data.answer.trim()) {
    throw new Error('El servicio de IA no devolvió una respuesta válida.')
  }

  return data.answer.trim()
}
