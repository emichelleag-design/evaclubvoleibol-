import { TestDefinition } from './types';

export const TEST_DEFINITIONS: TestDefinition[] = [
  {
    id: 'sj',
    name: 'Squat Jump (SJ)',
    category: 'Potencia',
    objective: 'Evaluar la fuerza explosiva concéntrica pura del tren inferior sin almacenamiento de energía elástica.',
    materials: ['Cinta métrica o sistema de medición digital (plataforma de contacto)', 'Superficie plana antideslizante'],
    protocol: [
      'Iniciar en posición de media sentadilla con rodillas flexionadas a 90 grados.',
      'Mantener las manos fijas sobre la cintura para evitar el impulso del braceo.',
      'Sostener la posición de flexión isométrica durante 2 segundos para disipar la energía de contramovimiento.',
      'Realizar un salto vertical máximo con despegue exclusivamente concéntrico e instantáneo.'
    ],
    unit: 'cm',
    interpretationRules: [
      { min: 0, max: 20, label: 'Bajo', feedback: 'Se observa una limitada capacidad de producción de fuerza explosiva desde posición estática. Se recomienda fortalecer la musculatura extensora de miembros inferiores.', level: 'danger' },
      { min: 20, max: 25, label: 'Promedio', feedback: 'Nivel estándar para etapas formativas. Permite despegues dinámicos regulares.', level: 'warning' },
      { min: 25, max: 30, label: 'Bueno', feedback: 'Adecuada fuerza concéntrica del tren inferior.', level: 'info' },
      { min: 30, max: 200, label: 'Excelente', feedback: 'Excelente reclutamiento neuromuscular y gran capacidad de despegue vertical.', level: 'success' },
    ]
  },
  {
    id: 'cmj',
    name: 'Countermovement Jump (CMJ)',
    category: 'Potencia',
    objective: 'Evaluar la fuerza explosiva elástico-reactiva utilizando la eficiencia del ciclo de estiramiento-acortamiento (CEA).',
    materials: ['Estadiómetro / Plataforma de contacto', 'Celular con cámara de alta velocidad', 'Superficie de salto'],
    protocol: [
      'Iniciar de pie, erguido, con los pies separados a lo ancho de los hombros.',
      'Mantener las manos fijas en la cintura durante todo el transcurso de la prueba.',
      'Realizar una flexión rápida de rodillas (contramovimiento) seguida inmediatamente de una extensión violenta y salto vertical máximo.'
    ],
    unit: 'cm',
    interpretationRules: [
      { min: 0, max: 22, label: 'Bajo', feedback: 'La utilización del ciclo estiramiento-acortamiento presenta margen de mejora. Se recomienda incorporar saltos reactivos y ejercicios pliométricos progresivos.', level: 'danger' },
      { min: 22, max: 28, label: 'Promedio', feedback: 'Eficiencia elástica regular.', level: 'warning' },
      { min: 28, max: 34, label: 'Bueno', feedback: 'Sólida reactividad y buena transición excéntrica-concéntrica.', level: 'info' },
      { min: 34, max: 200, label: 'Excelente', feedback: 'Nivel sobresaliente de reactividad tendinosa muscular.', level: 'success' },
    ]
  },
  {
    id: 'abalakov',
    name: 'Salto Abalakov (AJ)',
    category: 'Potencia',
    objective: 'Evaluar la potencia neuromuscular coordinativa de salto utilizando el impulso coordinado de los brazos.',
    materials: ['Sistema de medición vertical (plataforma de saltos o tiza de marcar)'],
    protocol: [
      'Iniciar erguido sobre la zona de despegue con la faja o el sensor calibrado.',
      'Realizar un contramovimiento rápido descendiendo el centro de gravedad mientras se lanzan libremente los brazos hacia atrás.',
      'Efectuar un salto vertical explosivo máximo impulsándose simultáneamente por el swing coordinado y violento de los brazos hacia arriba.'
    ],
    unit: 'cm',
    interpretationRules: [
      { min: 0, max: 25, label: 'Bajo', feedback: 'Existe una utilización limitada de la coordinación entre miembros superiores e inferiores durante el salto. Se recomienda trabajo técnico específico de impulsión.', level: 'danger' },
      { min: 25, max: 32, label: 'Promedio', feedback: 'Coordinación biomecánica motriz estándar.', level: 'warning' },
      { min: 32, max: 38, label: 'Bueno', feedback: 'Buen aprovechamiento y sincronización de cadena cinética.', level: 'info' },
      { min: 38, max: 200, label: 'Excelente', feedback: 'Optima transferencia técnica del braceo para salto de red.', level: 'success' },
    ]
  },
  {
    id: 'horizontal',
    name: 'Salto Horizontal',
    category: 'Potencia',
    objective: 'Evaluar la potencia explosiva horizontal e impulso dinámico de avance del tren inferior.',
    materials: ['Cinta métrica metálica de precisión', 'Línea de saque o despegue', 'Superficie de goma antideslizante'],
    protocol: [
      'Posicionarse de pie con la punta de las zapatillas inmediatamente detrás de la línea de despegue.',
      'Realizar una sentadilla libre con braceo hacia atrás opcional para balance de impulso.',
      'Saltar horizontalmente lo más lejos posible aterrizando firmemente sobre ambos pies (sin caer hacia atrás).',
      'Medir la distancia exacta desde la línea de partida hasta la marca del talón más cercano.'
    ],
    unit: 'cm',
    interpretationRules: [
      { min: 0, max: 140, label: 'Bajo', feedback: 'La fuerza explosiva horizontal se encuentra por debajo de los valores esperados para su grupo etario. Se recomienda trabajo de aceleración y potencia horizontal.', level: 'danger' },
      { min: 140, max: 170, label: 'Promedio', feedback: 'Nivel medio de transferencia de fuerza horizontal.', level: 'warning' },
      { min: 170, max: 200, label: 'Bueno', feedback: 'Buena potencia traslacional y estabilidad en aterrizaje.', level: 'info' },
      { min: 200, max: 500, label: 'Excelente', feedback: 'Excelente empuje de cadera y potencia muscular horizontal.', level: 'success' },
    ]
  },
  {
    id: 'sprint10',
    name: 'Sprint 10m',
    category: 'Velocidad',
    objective: 'Evaluar la capacidad de aceleración rectilínea estática pura y tiempo de arranque inicial de la jugadora.',
    materials: ['Conos demarcadores', 'Cronómetro digital o fotocélulas de precisión'],
    protocol: [
      'Iniciar detrás de la línea de partida con postura de salida de voley baja alta (un pie adelantado).',
      'Mantener inmovilidad completa previa a la señal auditiva o visual.',
      'Correr a máxima intensidad lineal el tramo de 10 metros atravesando el plano final sin desacelerar antes de cruzar.'
    ],
    unit: 's',
    interpretationRules: [
      { min: 2.40, max: 10, label: 'Bajo', feedback: 'Aceleración inicial baja. Requiere trabajo específico de potencia de metatarso.', level: 'danger' },
      { min: 2.20, max: 2.40, label: 'Promedio', feedback: 'La aceleración inicial se encuentra dentro de los valores esperados para su edad y nivel deportivo.', level: 'warning' },
      { min: 2.00, max: 2.20, label: 'Bueno', feedback: 'Buena tasa de aceleración reactiva y salida veloz.', level: 'info' },
      { min: 0, max: 2.00, label: 'Excelente', feedback: 'Excelente arranque explosivo de primer nivel.', level: 'success' },
    ]
  },
  {
    id: 'ttest',
    name: 'T-Test Modificado',
    category: 'Agilidad',
    objective: 'Evaluar la agilidad multidireccional, cambio de perfil, frenado excéntrico y control de desplazamientos laterales.',
    materials: ['4 conos fluorescentes', 'Cinta métrica para medir distancias', 'Cronómetro'],
    protocol: [
      'Conos dispuestos en T: Cono A (base), Cono B a 5m frontal, Conos C y D a 2.5m de distancia hacia la izquierda y derecha de cono B.',
      'Carrera directa de A a B (tocar base de cono); desplazamiento lateral izquierdo de B a C; lateral derecho cruzando hasta D; lateral de retorno a B, e inclinando el cuerpo hacia adelante, correr en retroceso coordinado de B a A.',
      'Registrar el tiempo total cronometrado en segundos.'
    ],
    unit: 's',
    interpretationRules: [
      { min: 10.0, max: 30, label: 'Bajo', feedback: 'Dificultad de desaceleración y cambio de perfil lateral coordinado.', level: 'danger' },
      { min: 9.0, max: 10.0, label: 'Promedio', feedback: 'Agilidad y rapidez coordinada en rangos esperados para su categoría.', level: 'warning' },
      { min: 8.0, max: 9.0, label: 'Bueno', feedback: 'Presenta una adecuada capacidad para acelerar, desacelerar y cambiar de dirección manteniendo control corporal.', level: 'info' },
      { min: 0, max: 8.0, label: 'Excelente', feedback: 'Demuestra un alto nivel de agilidad multidireccional y eficiencia neuromuscular durante desplazamientos complejos.', level: 'success' },
    ]
  },
  {
    id: 'yoyo',
    name: 'Yo-Yo IR1 Adaptado',
    category: 'Resistencia',
    objective: 'Evaluar la resistencia específica intermitente y capacidad de recuperación aeróbica ante esfuerzos máximos repetidos.',
    materials: ['Conos para marcar tramos de 20m y 5m de descanso activo', 'Audio Yo-Yo Test IR1 oficial', 'Megáfono o parlante potente'],
    protocol: [
      'Marcar un carril de 20 metros para ida y vuelta, y un tramo posterior de 5 metros para descanso activo.',
      'Correr ida y vuelta cubriendo la distancia al ritmo señalado por los beeps progresivos del audio.',
      'Realizar una caminata de recuperación de 10 segundos en la zona de descanso antes de iniciar el siguiente tramo.',
      'La prueba culmina al no poder mantener la velocidad requerida en dos oportunidades consecutivas.'
    ],
    unit: 'm',
    interpretationRules: [
      { min: 0, max: 360, label: 'Bajo', feedback: 'Capacidad aeróbica funcional limitada bajo fatiga intermitente.', level: 'danger' },
      { min: 360, max: 720, label: 'Promedio', feedback: 'La capacidad aeróbica funcional permite sostener esfuerzos intermitentes habituales durante la práctica deportiva.', level: 'warning' },
      { min: 720, max: 1040, label: 'Bueno', feedback: 'Excelente base de tolerancia aeróbica funcional para partidos intensos.', level: 'info' },
      { min: 1040, max: 5000, label: 'Excelente', feedback: 'Formidable nivel cardiorespiratorio y velocidad de recuperación extrema.', level: 'success' },
    ]
  },
  {
    id: 'talla',
    name: 'Estatura Total',
    category: 'Antropometría',
    objective: 'Medir la estatura de pie para registro antropométrico estructural básico.',
    materials: ['Estadiómetro móvil o fijo con resolución de 1mm'],
    protocol: ['Jugadora descalza, en ropa ligera, talones juntos apoyados en el estadiómetro, hombros relajados y mirada en plano de Frankfurt.'],
    unit: 'cm',
    interpretationRules: [{ min: 0, max: 300, label: 'Registro', feedback: 'Mapeo de la estatura de pie.', level: 'info' }]
  },
  {
    id: 'peso',
    name: 'Peso Corporal',
    category: 'Antropometría',
    objective: 'Medir la masa corporal total de la jugadora.',
    materials: ['Báscula médica digital calibrada'],
    protocol: ['La atleta se posiciona inmóvil en el centro de la báscula, sin calzado y con el mínimo de prendas complementarias.'],
    unit: 'kg',
    interpretationRules: [{ min: 0, max: 200, label: 'Registro', feedback: 'Insumo elemental para composición y correlación de fuerza vertical.', level: 'info' }]
  },
  {
    id: 'envergadura',
    name: 'Envergadura',
    category: 'Antropometría',
    objective: 'Determinar la amplitud máxima horizontal de los brazos totalmente extendidos.',
    materials: ['Cinta métrica fijada horizontalmente de cara a la pared'],
    protocol: ['De espaldas al plano de medición, brazos completamente extendidos en ángulo de 90° con el tronco, medir desde el extremo lateral de los dedos medios de ambas manos.'],
    unit: 'cm',
    interpretationRules: [{ min: 0, max: 300, label: 'Registro', feedback: 'Mapeo del alcance estructural horizontal.', level: 'info' }]
  },
  {
    id: 'phv',
    name: 'Madurez Biológica (PHV)',
    category: 'Madurez Biológica',
    objective: 'Estimar matemáticamente los años para alcanzar o que han transcurrido del Pico de Velocidad de Crecimiento (PHV).',
    materials: ['Estadiómetro', 'Báscula de pesaje', 'Cajón calibrado para medir altura de sentado'],
    protocol: ['Requiere procesar la edad real, peso actual, estatura de pie y la medición de estatura en posición sentado para aplicar la ecuación predictiva de Mirwald.'],
    unit: 'años',
    interpretationRules: []
  }
];
