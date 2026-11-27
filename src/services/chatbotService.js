const PROJECT_RESPONSES = [
  {
    match: /(qué|que) (información|datos).*dashboard|qué muestra el dashboard/,
    answer: 'El Dashboard muestra el velocímetro, el clima, la batería y el historial de recorridos. Los datos GPS y de batería estimada pueden identificarse en sus propios indicadores.',
  },
  {
    match: /(cómo|como) funciona el velocímetro|velocímetro/,
    answer: 'El velocímetro usa la Geolocation API cuando el navegador dispone de GPS y contexto HTTPS. Si no hay una señal válida, muestra 0 o informa que la ubicación no está disponible.',
  },
  {
    match: /batería|bateria|energía solar|energia solar/,
    answer: 'Puedes consultar la carga en el panel de batería del Dashboard y configurar una autonomía estimada. Esta carga es el valor configurado o estimado por la aplicación; no representa necesariamente una medición física certificada.',
  },
  {
    match: /autonomía|autonomia|consumo energético|consumo energetico|historial de consumo/,
    answer: 'La autonomía disponible es una estimación configurada en kilómetros. El historial registra recorridos, distancia, duración y consumo estimado; los porcentajes pueden variar según el vehículo real.',
  },
  {
    match: /aprovechar.*energia solar|energia solar/,
    answer: 'La aplicación muestra información de batería y clima, pero no controla la carga solar ni mide la energía generada. Para optimizarla se requiere consultar los datos del sistema de carga real.',
  },
  {
    match: /buscar un destino|cómo.*destino|como.*destino/,
    answer: 'En Navegación escribe una dirección o coordenadas, usa el mapa para elegir una ubicación o selecciona “Ubicación actual”. La búsqueda y el trazado usan servicios externos.',
  },
  {
    match: /cómo.*ruta|como.*ruta|se calcula la ruta/,
    answer: 'La ruta se solicita a servidores de enrutamiento y se representa con Leaflet y OpenStreetMap. Si el servicio no responde, la aplicación muestra una ruta estimada, no una navegación certificada.',
  },
  {
    match: /mapa|leaflet|openstreetmap/,
    answer: 'El mapa interactivo usa Leaflet y teselas de OpenStreetMap. Puedes moverlo o seleccionar un destino; para buscar lugares y cargar mapas necesitas conexión a internet.',
  },
  {
    match: /eta|tiempo estimado|lle[a-z]*ada/,
    answer: 'ETA significa tiempo estimado de llegada. Se calcula a partir de la distancia y la duración que reportan los servicios de ruta o, si fallan, de una estimación aproximada.',
  },
  {
    match: /tareas pendientes|pendientes de mantenimiento|tareas/,
    answer: 'Las tareas pendientes se leen desde el tablero de mantenimiento guardado en este dispositivo. Pregunta “¿Tenemos tareas pendientes de mantenimiento?” para conocer el número real.',
  },
  {
    match: /agrego una tarea|crear.*tarea|añadir.*tarea|agregar.*tarea/,
    answer: 'En Mantenimiento selecciona “Nueva tarea”. Completa nombre, descripción, categoría, prioridad y estado; el Kanban guardará el registro en este dispositivo.',
  },
  {
    match: /kanban|tablero/,
    answer: 'El tablero Kanban organiza las tareas en Por hacer, En proceso y Hecho. Puedes cambiar una tarea de estado desde su tarjeta o desde el formulario de edición.',
  },
  {
    match: /antes.*viaje|previaje|pre-viaje|cotejo|revisar/,
    answer: 'Antes de viajar usa la lista pre-viaje: batería, neumáticos, luces, frenos, conexiones, seguridad y daños visibles. Es una guía básica y no sustituye una inspección técnica.',
  },
  {
    match: /música|musica|reproductor|spotify|youtube|radio|archivos locales/,
    answer: 'En Multimedia puedes usar Spotify, YouTube, Radio o archivos locales. Spotify, YouTube y radio requieren internet según su servicio; los archivos locales reproducen formatos compatibles con el navegador.',
  },
  {
    match: /bloquea.*video|video.*movimiento|seguridad.*video/,
    answer: 'Los videos se bloquean mientras el vehículo está en movimiento o mientras falta una señal segura. Para reproducirlos se requieren lecturas GPS consistentes y confirmación independiente del controlador vehicular.',
  },
  {
    match: /activo.*voz|activar.*voz|desactivo.*voz|desactivar.*voz/,
    answer: 'Abre Ajustes de voz en la cabecera y activa el interruptor. Puedes elegir una voz española, ajustar velocidad y volumen, o cancelar el mensaje actual.',
  },
  {
    match: /alerta.*velocidad|velocidad.*alerta/,
    answer: 'Las alertas comparan la velocidad disponible con el límite configurado. Avisan al superar el límite una vez por episodio y vuelven a alertar después de regresar a una velocidad normal.',
  },
]

const normalize = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,]/g, '')
    .trim()

const readMaintenance = () => {
  try {
    const tasks = JSON.parse(localStorage.getItem('autodash-maintenance-tasks') || '[]')
    return Array.isArray(tasks) ? tasks : []
  } catch (error) {
    console.warn('No se pudieron consultar las tareas de mantenimiento:', error)
    return null
  }
}

export const createChatContext = (dashboardData) => {
  const maintenanceTasks = readMaintenance()
  return {
    ...(dashboardData || {}),
    maintenanceTasks,
  }
}

export const generateLocalChatResponse = (question, context = {}, history = []) => {
  const normalized = normalize(question)

  if (/^(y eso|por que|que significa eso|y el eta)$/.test(normalized)) {
    const previousQuestion = [...history].reverse().find((message) => message.role === 'user')?.text
    if (previousQuestion) {
      return `Sobre tu pregunta anterior: ${generateLocalChatResponse(previousQuestion, context)}`
    }
    return '¿A qué dato o módulo te refieres? Puedo ayudarte con batería, velocidad, autonomía, rutas o mantenimiento.'
  }

  if (/aprovechar.*energia solar|energia solar/.test(normalized)) {
    const climate = context.climate
    const weatherNote = climate?.available
      ? ` El clima disponible para ${climate.city} es ${climate.description}, con ${Math.round(climate.temperatureC)} °C.`
      : ' No hay datos meteorológicos disponibles ahora.'
    return `La aplicación no controla la carga solar ni mide la energía generada.${weatherNote} Para optimizarla se requiere consultar los datos del sistema de carga real.`
  }

  if (/clima|temperatura/.test(normalized)) {
    const climate = context.climate
    if (!climate?.available || !Number.isFinite(climate.temperatureC)) {
      return 'No puedo consultar el clima actual porque el servicio no ha proporcionado datos meteorológicos.'
    }
    return `El clima disponible para ${climate.city} es ${climate.description}, con ${Math.round(climate.temperatureC)} °C.`
  }

  if (/autonomia|alcance disponible|cuantos kilometros.*alcance/.test(normalized)) {
    if (!Number.isFinite(context.autonomyRemainingKm)) {
      return 'No puedo consultar la autonomía restante porque el Dashboard no tiene una estimación disponible.'
    }
    return `La autonomía restante estimada es de ${context.autonomyRemainingKm.toFixed(2)} km. Esta cifra se calcula con la autonomía configurada y el recorrido registrado.`
  }

  if (/consumo actual|consumo estimado actual|cuanto consumo|cuanto hemos consumido/.test(normalized)) {
    if (!context.tripActive || !Number.isFinite(context.consumedPercent)) {
      return 'No hay un recorrido activo con una estimación de consumo actual disponible.'
    }
    return `El consumo estimado del recorrido actual es ${context.consumedPercent.toFixed(1)} %.`
  }

  if (/distancia restante|cuanto falta|que distancia|eta|tiempo estimado.*llegada|direccion.*ruta/.test(normalized)) {
    const navigation = context.navigation
    if (!navigation?.available) {
      return 'No puedo consultar distancia, dirección o ETA porque no hay datos de ruta disponibles.'
    }
    const routeDetails = []
    if (navigation.distance) routeDetails.push(`distancia restante: ${navigation.distance}`)
    if (navigation.heading) routeDetails.push(`dirección: ${navigation.heading}`)
    if (navigation.eta) routeDetails.push(`ETA: ${navigation.eta}`)
    return routeDetails.length
      ? `La navegación indica ${routeDetails.join('; ')}.`
      : 'La navegación está disponible, pero todavía no proporciona distancia, dirección o ETA.'
  }

  if (/velocidad actual|cuál.*velocidad|cual.*velocidad|nuestra velocidad/.test(normalized)) {
    if (!Number.isFinite(context.speed)) {
      return 'No puedo consultar la velocidad actual porque el velocímetro no ha entregado una lectura disponible.'
    }
    return `Actualmente el velocímetro indica ${Math.round(context.speed)} km/h. ${context.speedSource === 'simulated' ? 'Esta lectura es simulada.' : 'Esta lectura procede del GPS disponible en el navegador.'}`
  }

  if (/batería tenemos|bateria tenemos|cuánta batería|cuanta bateria|nivel.*batería|nivel.*bateria/.test(normalized)) {
    if (!Number.isFinite(context.battery)) {
      return 'No puedo consultar el nivel de batería porque el Dashboard no tiene una carga disponible.'
    }
    return `La batería registra actualmente ${Math.round(context.battery)} %. ${context.batterySimulated ? 'El nivel mostrado es estimado o configurable, no proviene de un sensor físico certificado.' : ''}`.trim()
  }

  if (/tareas pendientes|pendientes de mantenimiento|tienes tareas|tenemos tareas/.test(normalized)) {
    if (!Array.isArray(context.maintenanceTasks)) {
      return 'No pude consultar las tareas porque no está disponible el almacenamiento de mantenimiento.'
    }
    const pending = context.maintenanceTasks.filter((task) => task.status !== 'done')
    const doing = pending.filter((task) => task.status === 'doing').length
    return `Hay ${pending.length} tarea${pending.length === 1 ? '' : 's'} pendiente${pending.length === 1 ? '' : 's'} en el tablero${doing ? `: ${doing} en proceso` : ''}.`
  }

  if (/recorrido|kilometraje|historial/.test(normalized)) {
    if (!Number.isFinite(context.totalMileageKm)) {
      return 'No puedo consultar el kilometraje porque no hay un historial disponible.'
    }
    return `El historial registra ${Number(context.totalMileageKm).toFixed(2)} km acumulados y ${context.tripCount || 0} recorridos guardados.`
  }

  if (/adios|hola|buenas/.test(normalized)) {
    return 'Hola. Puedo explicar las funciones de AutoDash y consultar la velocidad, batería, recorridos y tareas disponibles.'
  }

  const match = PROJECT_RESPONSES.find((item) => item.match.test(normalized))
  if (match) {
    return match.answer
  }

  if (/python|capital|politica|deporte|clima actual|presupuesto/.test(normalized)) {
    return 'No puedo ayudarte con temas ajenos a AutoDash. Puedo consultar datos del vehículo, explicar los módulos y orientar sobre navegación, mantenimiento, energía o multimedia.'
  }

  return 'Puedo ayudarte con el Dashboard, batería, navegación, mantenimiento, multimedia o accesibilidad. Reformula la pregunta indicando el módulo que te interesa.'
}
