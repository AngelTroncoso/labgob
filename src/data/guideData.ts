export type PhaseId = 'explorar' | 'desarrollar' | 'entorno-real';

export type AnswerSource = 'user' | 'ai';

export interface AnswerEntry {
  text: string;
  source: AnswerSource;
  updatedAt: string;
}

export type AnswersMap = Record<string, AnswerEntry>;

export interface MatrixQuestion {
  id: string;
  code: string;
  label: string;
  prompt: string;
  hint: string;
  placeholder: string;
  quickOptions?: string[];
}

export interface MatrixSection {
  id: string;
  title: string;
  subtitle: string;
  questions: MatrixQuestion[];
}

export interface GuideStep {
  id: string;
  number: number;
  phaseId: PhaseId;
  title: string;
  shortTitle: string;
  summary: string;
  trl: string;
  sourceRef: string;
  deliverables: string[];
  matrixSections: MatrixSection[];
  suggestedPrompts: string[];
}

export interface GuidePhase {
  id: PhaseId;
  code: string;
  title: string;
  subtitle: string;
  trlRange: string;
  description: string;
  stepNumbers: number[];
}

export interface RagChunk {
  id: string;
  title: string;
  phaseId?: PhaseId;
  stepNumber?: number;
  pageRef: string;
  keywords: string[];
  content: string;
}

export interface FinalRecommendation {
  number: number;
  title: string;
  category: string;
  priority: 'Alta' | 'Media' | 'Estratégica';
  rationale: string;
  actionStep: string;
  guideReference: string;
}

export const GUIDE_PHASES: GuidePhase[] = [
  {
    id: 'explorar',
    code: 'Fase I',
    title: 'Explorar',
    subtitle: 'Descubrir valor y condiciones',
    trlRange: 'TRL 1–3',
    description:
      'Identificar el problema público real, construir mentalidad experimental, evaluar la madurez de datos, fijar principios de IA responsable, mapear datasets y definir el modelamiento inicial.',
    stepNumbers: [1, 2, 3, 4, 5, 6],
  },
  {
    id: 'desarrollar',
    code: 'Fase II',
    title: 'Desarrollar',
    subtitle: 'Probar y comparar',
    trlRange: 'TRL 4–6',
    description:
      'Construir prototipos de bajo riesgo, ejecutar pruebas unitarias, de integración, rendimiento y aceptación de usuario (UAT), y preparar el modelo desde la línea base hasta gran escala.',
    stepNumbers: [7, 8, 9],
  },
  {
    id: 'entorno-real',
    code: 'Fase III',
    title: 'Entorno real',
    subtitle: 'Escalar, monitorear y rendir cuentas',
    trlRange: 'TRL 7–9',
    description:
      'Operar el sistema en producción con vigilancia continua de Data & Concept Drift, reentrenamiento gobernado, calidad de modelos combinados, feedback ciudadano y trazabilidad auditable.',
    stepNumbers: [10],
  },
];

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'paso-1',
    number: 1,
    phaseId: 'explorar',
    title: 'Entendimiento del problema y potencial uso de la IA en el sector público',
    shortTitle: 'Entendimiento del problema',
    summary:
      'Canvas de tres dimensiones (Visión del problema, Visión del producto IA y Potencial impacto) para asegurar que la iniciativa responda a un problema público real y no solo a un apetito tecnológico.',
    trl: 'TRL 1',
    sourceRef: 'Diagrama 2 · Págs. 17–21',
    deliverables: [
      'Canvas de entendimiento del problema y valor público completado',
      'Mapeo de actores clave directos e indirectos',
      'Métrica primaria de éxito y criterios iniciales de idoneidad IA vs no-IA',
    ],
    suggestedPrompts: [
      '¿Cómo diferenciar síntomas de causas en el Canvas del Paso 1?',
      '¿Qué preguntas debo responder para evaluar si la IA es idónea frente a soluciones más sencillas?',
      '¿Qué actores clave debemos alinear en un proyecto público de IA?',
    ],
    matrixSections: [
      {
        id: 'p1-dim1',
        title: 'Dimensión 1 · Visión del problema',
        subtitle: 'Clarifica qué problema público se busca abordar, quiénes lo sienten, dónde ocurre y qué evidencia lo respalda.',
        questions: [
          {
            id: 'p1_q1_reto',
            code: '1.1',
            label: 'Reto del sector público',
            prompt:
              '¿Qué problema público se busca resolver con datos o IA, separando síntomas de causas, por qué es relevante y cómo se alinea con los objetivos estratégicos?',
            hint: 'Evite partir por la tecnología. Describa la brecha ciudadana o administrativa y su alineación estratégica institucional.',
            placeholder: 'Ej. Demora promedio de 45 días en la revisión manual de antecedentes para subsidios...',
          },
          {
            id: 'p1_q2_alcance',
            code: '1.2',
            label: 'Alcance geográfico y funcional',
            prompt: '¿Dónde ocurre el problema y cuáles son sus límites geográficos, territoriales o funcionales?',
            hint: 'Especifique regiones, comunas, unidades administrativas, trámites o canales cubiertos.',
            placeholder: 'Ej. Cobertura nacional en 16 regiones, enfocado en canales digitales y oficinas presenciales...',
          },
          {
            id: 'p1_q3_actores',
            code: '1.3',
            label: 'Actores clave e impacto',
            prompt: '¿Quiénes son los actores clave directos e indirectos, cuáles son sus necesidades/expectativas y cómo les impacta la solución?',
            hint: 'Considere ciudadanía, funcionarios de primera línea, áreas jurídicas, TI, datos y órganos de control.',
            placeholder: 'Ej. Directos: postulantes y analistas regionales; Indirectos: Contraloría, área jurídica y TI...',
          },
          {
            id: 'p1_q4_validacion',
            code: '1.4',
            label: 'Validación del problema',
            prompt: '¿Cómo se sabe que este problema es real y relevante? ¿Qué datos cuantitativos y cualitativos respaldan el planteamiento?',
            hint: 'Cite estadísticas de atención, encuestas de satisfacción, auditorías o estudios previos.',
            placeholder: 'Ej. 62% de reclamos OIRS corresponden a falta de claridad en requisitos y tiempos de respuesta...',
          },
          {
            id: 'p1_q5_metricas',
            code: '1.5',
            label: 'Métricas de impacto',
            prompt: '¿Cómo se medirá el impacto de la solución y qué métricas indicarán que resolvió el problema público?',
            hint: 'Defina indicadores de valor público (tiempo de respuesta, reducción de errores, cobertura, satisfacción).',
            placeholder: 'Ej. Reducir tiempo de pre-evaluación en 40% manteniendo tasa de error bajo el 2%...',
          },
        ],
      },
      {
        id: 'p1-dim2',
        title: 'Dimensión 2 · Visión del producto de IA',
        subtitle: 'Traduce el problema en una idea concreta de solución realista según el contexto institucional y técnico.',
        questions: [
          {
            id: 'p1_q6_interfaz',
            code: '2.1',
            label: 'Interfaz de usuario',
            prompt: '¿Qué tipo de solución IA se imagina construir (app, web, chatbot, algoritmo interno) y cómo interactuarán los usuarios?',
            hint: 'Defina si requiere interfaz visible ciudadana, apoyo interno a funcionarios o integración silenciosa en back-office.',
            placeholder: 'Ej. Módulo web integrado al escritorio del funcionario con asistente de verificación documental...',
          },
          {
            id: 'p1_q7_modelos',
            code: '2.2',
            label: 'Tipo de modelo IA',
            prompt: '¿El problema requiere clasificación, predicción, detección de patrones, optimización o generación de contenido?',
            hint: 'Vincule la tarea analítica principal con el flujo del proceso público.',
            placeholder: 'Ej. Clasificación documental + extracción estructurada de campos y RAG normativo...',
            quickOptions: [
              'Clasificación',
              'Predicción / Regresión',
              'Detección de patrones / Anomalías',
              'Optimización',
              'Generación de contenido / RAG',
            ],
          },
          {
            id: 'p1_q8_benchmark',
            code: '2.3',
            label: 'Benchmark y referentes',
            prompt: '¿Existen soluciones con IA previas al reto identificado (en Chile u otros gobiernos) y cuál ha sido su efectividad?',
            hint: 'Revise experiencias comparadas en la región, OCDE o sector público chileno.',
            placeholder: 'Ej. Experiencia de ChileAtiende y pilotos de verificación documental en gobiernos OCDE...',
          },
          {
            id: 'p1_q9_datos',
            code: '2.4',
            label: 'Disponibilidad y calidad inicial de datos',
            prompt: '¿Se cuenta con datos relevantes, accesibles y suficientes con calidad mínima (consistencia, sin sesgos críticos, actualización)?',
            hint: 'Evalúe preliminarmente si existen registros históricos digitales y su estado.',
            placeholder: 'Ej. Existen 120.000 expedientes digitalizados desde 2022 en formato PDF y tablas SQL...',
          },
          {
            id: 'p1_q10_costo',
            code: '2.5',
            label: 'Costo, perfiles y tiempo estimado',
            prompt: '¿Qué recursos tecnológicos, perfiles y presupuesto/tiempo aproximado se requieren frente a una intervención humana tradicional?',
            hint: 'Compare inversión tecnológica y mantención versus el costo operativo actual.',
            placeholder: 'Ej. Equipo de 4 perfiles (política pública, datos, TI, jurídico) por 16 semanas de piloto...',
          },
        ],
      },
      {
        id: 'p1-dim3',
        title: 'Dimensión 3 · Potencial impacto de la IA',
        subtitle: 'Evalúa si la IA es idónea, qué beneficios y limitaciones existen y si los actores clave están alineados.',
        questions: [
          {
            id: 'p1_q11_idoneidad',
            code: '3.1',
            label: 'Idoneidad de la IA',
            prompt: '¿Es la IA la herramienta adecuada o existe una solución más sencilla o barata? ¿Cuál es la tolerancia a errores y al no determinismo?',
            hint: 'Considere si reglas deterministas o mejoras de proceso bastan, y el impacto de un falso positivo/negativo.',
            placeholder: 'Ej. La variabilidad de certificados escaneados supera reglas fijas; tolerancia baja sin revisión humana...',
          },
          {
            id: 'p1_q12_beneficios',
            code: '3.2',
            label: 'Beneficios institucionales y ciudadanos',
            prompt: '¿Qué procesos actuales se beneficiarían con automatización o asistencia mediante IA y qué beneficios directos percibiría la ciudadanía?',
            hint: 'Distinga entre eficiencia interna y valor público percibido por las personas.',
            placeholder: 'Ej. Liberación de 1.200 horas/mes de revisión mecánica y respuesta en 5 días hábiles al ciudadano...',
          },
          {
            id: 'p1_q13_limitaciones',
            code: '3.3',
            label: 'Limitaciones y riesgos iniciales',
            prompt: '¿Qué limitaciones existen en calidad/interoperabilidad de datos, capacidad técnica, marco legal/ético o confianza ciudadana?',
            hint: 'Anticipe brechas normativas (Ley de Protección de Datos), infraestructura heredada o resistencia cultural.',
            placeholder: 'Ej. Interoperabilidad limitada con registros civiles antiguos y necesidad de validar base legal...',
          },
          {
            id: 'p1_q14_factibilidad',
            code: '3.4',
            label: 'Factibilidad y preparación',
            prompt: '¿Cómo se encuentra su entidad en capacidades institucionales, recursos humanos, financiamiento e infraestructura para implementar IA?',
            hint: 'Sea realista respecto al punto de partida operativo y presupuestario.',
            placeholder: 'Ej. Contamos con unidad de estudios y nube pública autorizada, pero requerimos apoyo jurídico-ético...',
          },
          {
            id: 'p1_q15_alineacion',
            code: '3.5',
            label: 'Alineación de actores clave',
            prompt: '¿Están alineadas las expectativas de todos los actores clave y cómo se comunicarán y negociarán los riesgos y beneficios?',
            hint: 'Defina estrategia de gobernanza directiva y comunicación transparente hacia equipos y ciudadanía.',
            placeholder: 'Ej. Mesa quincenal con jefaturas de división, asociaciones de funcionarios y equipo de comunicaciones...',
          },
        ],
      },
    ],
  },
  {
    id: 'paso-2',
    number: 2,
    phaseId: 'explorar',
    title: 'Mentalidad experimental con IA',
    shortTitle: 'Mentalidad experimental',
    summary:
      'Preparar la cultura organizacional para aprender haciendo, probar múltiples aproximaciones, documentar errores sin penalizarlos, iterar con usuarios y mantener el foco en valor público.',
    trl: 'TRL 1–2',
    sourceRef: 'Diagrama 3 · Págs. 22–24',
    deliverables: [
      'Plan de experimentación con hipótesis claras y alcance acotado',
      'Bitácora de aprendizajes y fallas tempranas',
      'Conformación de equipo multidisciplinario y cadencia de validación',
    ],
    suggestedPrompts: [
      '¿Cuáles son los 5 criterios de mentalidad experimental en la guía CEPAL?',
      '¿Cómo estructurar el aprendizaje de fallas en un piloto público sin penalización?',
      '¿Qué perfiles multidisciplinarios deben participar desde la exploración?',
    ],
    matrixSections: [
      {
        id: 'p2-criterios',
        title: 'Matriz de cultura organizacional para la experimentación con IA',
        subtitle: 'Conecte su proyecto con los cinco criterios culturales definidos en el Diagrama 3 de la guía.',
        questions: [
          {
            id: 'p2_q1_aproximaciones',
            code: '2.1',
            label: 'Explorar diferentes aproximaciones',
            prompt: '¿Qué alternativas existen para resolver este reto con IA y qué metodologías diferentes podemos probar antes de decidir?',
            hint: 'Compare al menos 2 enfoques (ej. reglas + ML clásico vs LLM con RAG) antes de comprometer presupuesto.',
            placeholder: 'Ej. Contrastar modelo de clasificación tabular con flujo OCR + LLM acotado antes de escalar...',
          },
          {
            id: 'p2_q2_fallas',
            code: '2.2',
            label: 'Aprender de las fallas',
            prompt: '¿Qué podríamos aprender de este piloto si no llegara a funcionar y cómo registraremos y compartiremos los aprendizajes?',
            hint: 'Defina criterios de detención temprana y repositorio interno de lecciones aprendidas.',
            placeholder: 'Ej. Si la precisión en documentos manuscritos <75%, documentamos brecha de digitalización en wiki interna...',
          },
          {
            id: 'p2_q3_interaccion',
            code: '2.3',
            label: 'Interacción continua',
            prompt: '¿Con qué frecuencia validaremos avances con usuarios y cómo integraremos la retroalimentación de actores clave?',
            hint: 'Establezca ciclos cortos (semanales o quincenales) con funcionarios de primera línea y ciudadanía.',
            placeholder: 'Ej. Demos quincenales con 8 analistas regionales y encuesta estructurada de usabilidad...',
          },
          {
            id: 'p2_q4_colaboracion',
            code: '2.4',
            label: 'Colaboración multidisciplinaria',
            prompt: '¿Quiénes deben participar en el experimento (técnicos, legales, sociales, ciudadanos) y qué valor agrega cada disciplina?',
            hint: 'Incluya política pública, ciencia de datos, TI/seguridad, jurídico, compras y usuarios finales.',
            placeholder: 'Ej. Política pública define criterios de elegibilidad; jurídico valida privacidad; datos diseña validación...',
          },
          {
            id: 'p2_q5_valor',
            code: '2.5',
            label: 'Orientación a valor público',
            prompt: '¿Qué problema ciudadano concreto resolvemos con esta prueba y qué riesgos sociales, éticos o legales debemos mitigar?',
            hint: 'Verifique que cada experimento apunte a impacto ciudadano medible y no solo a eficiencia técnica.',
            placeholder: 'Ej. Evitar exclusión injusta de familias rurales por mala calidad de escaneo mediante revisión humana obligatoria...',
          },
        ],
      },
    ],
  },
  {
    id: 'paso-3',
    number: 3,
    phaseId: 'explorar',
    title: 'Madurez de la organización basada en datos',
    shortTitle: 'Madurez basada en datos',
    summary:
      'Ubicar el escenario real del proyecto cruzando la madurez institucional en datos (Inmaduro, Madurez media, Maduro) con el avance del producto (Exploración, Desarrollo, Entorno real) en 9 criterios clave.',
    trl: 'TRL 2',
    sourceRef: 'Diagrama 4 y Cuadro 1 · Págs. 25–30',
    deliverables: [
      'Ubicación en la matriz 3×3 de madurez organizacional vs. producto IA',
      'Diagnóstico de brechas prioritarias en los 9 criterios institucionales',
      'Plan de cierre de brechas antes de avanzar a fases posteriores',
    ],
    suggestedPrompts: [
      '¿Qué diferencia hay entre Exploración Desordenada, Piloto Encauzado y Piloto Orquestado?',
      'Si nuestra entidad tiene madurez media en datos, ¿qué riesgos debemos cuidar al desarrollar IA?',
      '¿Cuáles son los 9 criterios del Cuadro 1 de madurez organizacional?',
    ],
    matrixSections: [
      {
        id: 'p3-ubicacion',
        title: 'Ubicación en matriz de madurez (Diagrama 4 y Cuadro 1)',
        subtitle: 'Determine en qué cuadrante de madurez institucional y de producto se encuentra su proyecto hoy.',
        questions: [
          {
            id: 'p3_q1_nivel_org',
            code: '3.1',
            label: 'Madurez institucional y escenario actual',
            prompt: '¿En qué nivel de madurez basada en datos se ubica la institución (Inmaduro, Madurez media o Maduro) y en qué escenario del Cuadro 1 nace el proyecto?',
            hint: 'Escenarios: Exploración Desordenada / Piloto Encauzado / Piloto Orquestado / Construcción en Aislamiento / Operación Controlada / Valor Público a Escala.',
            placeholder: 'Ej. Madurez media — escenario Piloto Encauzado: datos parcialmente depurados y apoyo institucional...',
            quickOptions: [
              'Inmaduro · Exploración Desordenada',
              'Madurez media · Piloto Encauzado',
              'Maduro · Piloto Orquestado',
              'Inmaduro · Construcción en Aislamiento',
              'Madurez media · Desarrollo Gobernado',
              'Maduro · Desarrollo Integrado',
              'Inmaduro · Operación Riesgosa',
              'Madurez media · Operación Controlada',
              'Maduro · Valor Público a Escala',
            ],
          },
          {
            id: 'p3_q2_datos_gob',
            code: '3.2',
            label: 'Alineación, calidad de datos y gobernanza',
            prompt: 'Evalúe su estado en alineación estratégica, calidad de datos (limpieza, versionado, metadatos) y gobernanza (reglas de acceso, privacidad, trazabilidad).',
            hint: 'Identifique qué elementos ya existen y cuáles limitan el avance hacia desarrollo.',
            placeholder: 'Ej. Alineación clara con estrategia institucional; políticas básicas de acceso vigentes; falta versionado formal...',
          },
          {
            id: 'p3_q3_talento_tech',
            code: '3.3',
            label: 'Talento, modelamiento, métricas y tecnología',
            prompt: '¿Con qué capacidades internas cuenta en talento multidisciplinario, reproducibilidad de modelos, definición de métricas e infraestructura tecnológica?',
            hint: 'Señale si depende de consultores externos, analistas junior o equipo consolidado con MLOps.',
            placeholder: 'Ej. Equipo funcional datos + negocio con apoyo externo; entorno sandbox estable; sin pipelines MLOps aún...',
          },
          {
            id: 'p3_q4_etica_seg',
            code: '3.4',
            label: 'Ética, seguridad y brechas prioritarias',
            prompt: '¿Qué controles de ética (sesgos) y seguridad (segregación de ambientes) existen hoy y cuáles son las 3 brechas prioritarias a cerrar?',
            hint: 'Enfoque práctico: qué debe fortalecerse antes de pasar a Fase II.',
            placeholder: 'Ej. Controles de acceso mínimos implementados; prioridad cerrar análisis de sesgos y ambiente aislado de pruebas...',
          },
        ],
      },
    ],
  },
  {
    id: 'paso-4',
    number: 4,
    phaseId: 'explorar',
    title: 'Principios de IA responsable',
    shortTitle: 'IA responsable',
    summary:
      'Matriz de 6 principios éticos y operativos (Gobernanza, Rendición de cuentas, Seguridad y robustez, Privacidad, Explicabilidad y Equidad) con evidencias mínimas exigibles antes de avanzar.',
    trl: 'TRL 2–3',
    sourceRef: 'Diagrama 5 · Págs. 30–32',
    deliverables: [
      'Matriz RACI y dueño del resultado designado',
      'Evaluación de Impacto en Protección de Datos (DPIA) y base legal',
      'Umbrales de equidad, métricas de sesgo y plan de mitigación/remediación',
    ],
    suggestedPrompts: [
      '¿Cuáles son las evidencias mínimas de los 6 principios en el Diagrama 5?',
      '¿Qué debe incluir una DPIA y cuándo se exige revisión humana significativa?',
      '¿Qué métricas de equidad recomienda la guía para detectar sesgos?',
    ],
    matrixSections: [
      {
        id: 'p4-principios',
        title: 'Matriz de los 6 Principios de IA Responsable (Diagrama 5)',
        subtitle: 'Defina criterios de verificación y evidencias mínimas para decidir si el proyecto avanza, mitiga o se detiene.',
        questions: [
          {
            id: 'p4_q1_gobernanza',
            code: '01',
            label: 'Gobernanza',
            prompt: '¿Existe política de IA, registro de iniciativas, RACI (quién decide, ejecuta, audita, informa), criterios Go/No-Go y plan de participación ciudadana?',
            hint: 'Evidencias mínimas: Política de IA, Registro de casos, Acta de aprobación, matriz RACI.',
            placeholder: 'Ej. Caso inscrito en cartera de transformación digital; RACI firmado por Dirección, TI y Jurídica...',
          },
          {
            id: 'p4_q2_rendicion',
            code: '02',
            label: 'Rendición de cuentas',
            prompt: '¿Quién es el "dueño del resultado" (cargo)? ¿Cómo se garantiza revisión humana significativa, bitácoras de inferencia y canal de quejas/apelaciones?',
            hint: 'Evidencias mínimas: Dueño identificado, Procedimiento de apelación, Plantillas de bitácora, KPI de apelaciones.',
            placeholder: 'Ej. Jefatura de Operaciones es dueña del resultado; toda denegación requiere revisión humana y recurso vía OIRS...',
          },
          {
            id: 'p4_q3_seguridad',
            code: '03',
            label: 'Seguridad y robustez',
            prompt: '¿Qué criticidad/continuidad exige el caso? ¿Cómo se implementan controles de acceso, segregación de ambientes, pruebas adversariales y plan de incidentes (DRP)?',
            hint: 'Evidencias mínimas: Reportes de pentest/red team, Plan de incidentes, Runbooks, DRP probado.',
            placeholder: 'Ej. Criticidad media-alta; ambientes dev/prod segregados, sanitización de prompts y respaldos diarios probados...',
          },
          {
            id: 'p4_q4_privacidad',
            code: '04',
            label: 'Privacidad',
            prompt: '¿Cuál es la base legal de cada fuente? ¿Se aplica minimización de datos, DPIA, anonimización/eliminación de PII y respeto a derechos ARCO?',
            hint: 'Evidencias mínimas: DPIA, Matrices de datos con base legal y retención, Registro de accesos, Pruebas de reidentificación.',
            placeholder: 'Ej. Base legal Art. X ley orgánica; DPIA en curso; anonimización de RUT antes de entrenamiento...',
          },
          {
            id: 'p4_q5_explicabilidad',
            code: '05',
            label: 'Explicabilidad y transparencia',
            prompt: '¿A quién hay que explicar (ciudadano, operador, auditor) y en qué formato (fichas, tooltips, cartas)? ¿Cómo se documentan supuestos en la tarjeta del modelo?',
            hint: 'Evidencias mínimas: Plantillas de explicación por actor, Model Cards publicadas, Pruebas de usabilidad de explicaciones.',
            placeholder: 'Ej. Ciudadano recibe carta clara con causales; operador ve reglas/factores SHAP; Model Card pública en portal...',
          },
          {
            id: 'p4_q6_equidad',
            code: '06',
            label: 'Equidad y detección de sesgos',
            prompt: '¿Qué grupos sensibles podrían verse afectados (género, edad, etnia, discapacidad, territorio) y qué métricas de equidad, umbrales y remediación se aplicarán?',
            hint: 'Evidencias mínimas: Reporte de sesgos, Métricas por grupo (ej. TPR gap, disparate impact), Umbrales aprobados, Plan de remediación.',
            placeholder: 'Ej. Desagregación por región rural/urbana, edad y género; brecha máxima de falsos negativos <3%...',
          },
        ],
      },
    ],
  },
  {
    id: 'paso-5',
    number: 5,
    phaseId: 'explorar',
    title: 'Mapeo de datos',
    shortTitle: 'Mapeo de datos',
    summary:
      'Convertir inventarios dispersos en un catálogo estandarizado listo para IA (alineado con DCAT, SDMX y Data Cards) cubriendo las 6 dimensiones críticas de cada dataset.',
    trl: 'TRL 3',
    sourceRef: 'Diagrama 6 · Págs. 32–33',
    deliverables: [
      'Ficha de mapeo de datos estandarizada por fuente',
      'Evaluación de aptitud, completitud, sesgos conocidos y base legal',
      'Definición de punto de acceso, frecuencia y responsable del dataset',
    ],
    suggestedPrompts: [
      '¿Qué campos son críticos en la plantilla de Mapeo de Datos (Diagrama 6)?',
      '¿Qué estándares de metadatos recomienda la guía CEPAL para catálogos públicos?',
      '¿Cómo documentar sesgos conocidos y limitaciones de un dataset administrativo?',
    ],
    matrixSections: [
      {
        id: 'p5-dimensiones',
        title: 'Plantilla de Mapeo de Datos (6 Dimensiones · Diagrama 6)',
        subtitle: 'Estandarice los datasets principales que alimentarán el modelo para validar que son aptos, legales y suficientes.',
        questions: [
          {
            id: 'p5_q1_identificacion',
            code: '5.1',
            label: 'Identificación (Fuente, título y descripción)',
            prompt: 'Indique la fuente de datos institucional, el título oficial del dataset y una descripción precisa de su propósito y contenido.',
            hint: 'Ej. Registro Social de Hogares / Base histórica de postulaciones 2021–2025.',
            placeholder: 'Ej. Fuente: División de Beneficios Sociales · Dataset: Postulaciones y Resoluciones 2021-2025...',
          },
          {
            id: 'p5_q2_estructura',
            code: '5.2',
            label: 'Estructura y medición (Unidad, variables, unidades)',
            prompt: '¿Cuál es la unidad de observación (persona, hogar, trámite, comuna), cuáles son las variables clave y sus unidades de medida?',
            hint: 'Campos críticos según la guía: definen exactamente qué mide el dataset.',
            placeholder: 'Ej. Unidad: solicitud individual; variables: edad, tramo RSH, comuna, tipo documento, estado resolución...',
          },
          {
            id: 'p5_q3_cobertura',
            code: '5.3',
            label: 'Cobertura geográfica, temporal y frecuencia',
            prompt: '¿Qué cobertura geográfica y rango temporal abarca el dataset y con qué frecuencia se actualiza?',
            hint: 'Verifique si la vigencia temporal coincide con la realidad actual de la política pública.',
            placeholder: 'Ej. Cobertura nacional (346 comunas), periodo enero 2021 – diciembre 2025, actualización diaria...',
          },
          {
            id: 'p5_q4_calidad',
            code: '5.4',
            label: 'Calidad resumida y sesgos conocidos',
            prompt: '¿Cuál es el nivel de completitud, exactitud y actualidad del dataset? ¿Qué valores faltantes o sesgos históricos conocidos presenta?',
            hint: 'Documente si ciertas comunas, grupos etarios o periodos presentan subregistro.',
            placeholder: 'Ej. Completitud 94%; registros previos a 2022 con formatos heterogéneos y menor digitalización rural...',
          },
          {
            id: 'p5_q5_gobernanza',
            code: '5.5',
            label: 'Gobernanza y marco legal',
            prompt: '¿Quién es el responsable del dataset? ¿Cuál es su base legal, términos de uso, licencias y limitaciones de compartición?',
            hint: 'Asegure cumplimiento normativo antes de mover datos a entornos de entrenamiento.',
            placeholder: 'Ej. Responsable: Jefe Depto. Datos; base legal convenio interinstitucional; prohibido uso secundario externo...',
          },
          {
            id: 'p5_q6_acceso',
            code: '5.6',
            label: 'Acceso y ciclo de vida (URL/API y versión)',
            prompt: '¿Cuál es el punto de acceso técnico (URL, API REST, vista SQL segura) y la fecha-versión vigente del catálogo?',
            hint: 'Registre fecha de corte y esquema de versionado para asegurar trazabilidad.',
            placeholder: 'Ej. API interna REST v2.1 con autenticación OAuth institucional · Corte v2026.03...',
          },
        ],
      },
    ],
  },
  {
    id: 'paso-6',
    number: 6,
    phaseId: 'explorar',
    title: 'Modelamiento inicial',
    shortTitle: 'Modelamiento inicial',
    summary:
      'Traducir el problema institucional en un diseño técnico viable (sub-pasos 6.1 a 6.7), evaluando primero si bastan reglas o ML clásico antes de optar por LLM/RAG o agentes autónomos.',
    trl: 'TRL 3',
    sourceRef: 'Diagrama 1 (6.1–6.7) · Págs. 34–38',
    deliverables: [
      'Justificación de enfoque técnico (Reglas, ML tradicional, LLM+RAG o Agente)',
      'Definición de objetivos, limitaciones, requerimientos de data y métricas',
      'Traducción a objetivos misionales y selección de arquitectura candidata',
    ],
    suggestedPrompts: [
      '¿Cuándo basta un LLM con RAG y cuándo pensar en un agente autónomo según la guía?',
      '¿Qué criterios debo considerar al seleccionar el modelo final en el paso 6.7?',
      '¿Cómo convertir resultados analíticos en objetivos misionales?',
    ],
    matrixSections: [
      {
        id: 'p6-enfoque',
        title: 'Decisión de enfoque y diseño analítico inicial (6.1–6.7)',
        subtitle: 'Recorra los sub-pasos del modelamiento inicial desde la complejidad mínima necesaria hasta la selección del modelo.',
        questions: [
          {
            id: 'p6_q1_enfoque',
            code: '6.0',
            label: 'Selección de enfoque (complejidad mínima)',
            prompt: '¿Qué nivel de complejidad requiere el problema: Reglas/RPA clásica, ML tradicional, LLM sencillo con RAG o Agente multietapa? Justifique por qué no basta una opción más simple.',
            hint: 'La guía recomienda evaluar de menor a mayor complejidad; no todo problema público requiere un agente LLM.',
            placeholder: 'Ej. Híbrido ML tradicional (priorización tabular) + LLM con RAG sobre normativa vigente para citas exactas...',
            quickOptions: [
              'Reglas / Automatización clásica (RPA)',
              'ML tradicional (clasificación, regresión, XGBoost)',
              'LLM sencillo con RAG (grounding documental)',
              'Agente con razonamiento multietapa y HITL',
            ],
          },
          {
            id: 'p6_q2_objetivos',
            code: '6.1',
            label: 'Definición de objetivos (investigación a producción)',
            prompt: '¿Qué evidencia previa, estudios técnicos o diagnósticos sectoriales sustentan los objetivos analíticos y cómo se adaptan al sector público?',
            hint: 'Verifique replicabilidad de metodologías externas en el entorno real de su institución.',
            placeholder: 'Ej. Literatura de triaje administrativo muestra ganancias con modelos interpretables + validación humana...',
          },
          {
            id: 'p6_q3_limitaciones',
            code: '6.2',
            label: 'Limitaciones de la experimentación',
            prompt: '¿Qué sesgos en registros administrativos, restricciones normativas o límites de infraestructura condicionan el alcance inicial del modelo?',
            hint: 'Anticipar brechas evita trasladar supuestos inválidos a producción.',
            placeholder: 'Ej. Variabilidad en calidad de escaneos y restricción presupuestaria para GPUs dedicadas...',
          },
          {
            id: 'p6_q4_req_data',
            code: '6.3',
            label: 'Disponibilidad y requerimientos de data',
            prompt: '¿Qué volumen, granularidad y preprocesamiento de datos exige este enfoque y cómo se integrarán datos administrativos, operativos o de terceros?',
            hint: 'Asegure consistencia de los datos reales con los datos de entrenamiento.',
            placeholder: 'Ej. Mínimo 15.000 casos etiquetados balanceados por región más corpus normativo indexado en PDF...',
          },
          {
            id: 'p6_q5_metricas',
            code: '6.4',
            label: 'Métricas de desempeño y equidad',
            prompt: '¿Qué métricas técnicas (Exactitud, Precisión, Recall, F1-score, AUC, RMSE) y diferenciales por grupo evaluarán la efectividad del modelo?',
            hint: 'Analice si las métricas elegidas capturan adecuadamente el riesgo social y el impacto diferencial.',
            placeholder: 'Ej. F1-score >= 0.88, Recall >= 0.92 en casos prioritarios y paridad entre grupos etarios/territoriales...',
          },
          {
            id: 'p6_q6_misional',
            code: '6.5',
            label: 'Conversión a objetivos misionales',
            prompt: '¿Cómo se integrará el resultado del modelo en los flujos, sistemas o plataformas existentes para lograr impacto misional real?',
            hint: 'Especifique cómo la predicción o respuesta se convierte en una acción concreta del servicio público.',
            placeholder: 'Ej. El puntaje alimenta la bandeja priorizada del gestor de casos con alerta explicativa en el CRM actual...',
          },
          {
            id: 'p6_q7_etica_sel',
            code: '6.6–6.7',
            label: 'Consideraciones éticas y selección del modelo candidato',
            prompt: 'Considerando interpretabilidad, capacidad de generalización, costo computacional, normativa y facilidad de mantención, ¿qué modelo candidato se selecciona?',
            hint: 'Priorice modelos explicables, mantenibles y compatibles con la infraestructura pública disponible.',
            placeholder: 'Ej. LightGBM para puntaje tabular explicable (SHAP) + Gemini con RAG acotado para consultas de requisitos...',
          },
        ],
      },
    ],
  },
  {
    id: 'paso-7',
    number: 7,
    phaseId: 'desarrollar',
    title: 'Diseño de prototipado',
    shortTitle: 'Diseño de prototipo',
    summary:
      'Construir una versión preliminar controlada para validar viabilidad técnica, utilidad real, riesgos y costos antes de invertir en desarrollo masivo y evitar caer en un "PoC perpetuo".',
    trl: 'TRL 4',
    sourceRef: 'Fase II · Sección 1 · Págs. 39–41',
    deliverables: [
      'Prototipo seleccionado y ejecutado según objetivo de validación',
      'Data Card y Model Card preliminar para comités y compras',
      'Evidencia de interacción Humano-IA (HAX) y utilidad con usuarios reales',
    ],
    suggestedPrompts: [
      '¿Qué tipos de prototipos IA describe la guía (WoZ, Shadow Mode, Sandbox, HAX, GOV.UK)?',
      '¿Cómo elegir el tipo de prototipo correcto según lo que quiero validar?',
      '¿Qué es el riesgo de "PoC perpetuo" y cómo evitarlo en el sector público?',
    ],
    matrixSections: [
      {
        id: 'p7-prototipo',
        title: 'Matriz de diseño y selección de prototipado IA',
        subtitle: 'Elija el mecanismo de prototipo más efectivo para validar su hipótesis con bajo riesgo presupuestario y operativo.',
        questions: [
          {
            id: 'p7_q1_tipo',
            code: '7.1',
            label: 'Tipo de prototipo elegido',
            prompt: '¿Qué tipo(s) de prototipo aplicará (Wizard-of-Oz, Data Cards, Model Cards, Prompt Chaining, Interacción HAX, Shadow Mode, Sandbox, Servicio GOV.UK o Gobernanza/Compras) y por qué?',
            hint: 'WoZ para exploración temprana; Sandbox/Data Cards para riesgos; HAX/GOV.UK para UX explicable; Shadow mode antes del corte.',
            placeholder: 'Ej. Prototipo Sandbox con Data/Model Cards para validar precisión + HAX Toolkit para flujo Human-in-the-loop...',
            quickOptions: [
              'Wizard-of-Oz (WoZ) — Exploración temprana',
              'Data Cards y Model Cards — Riesgos y datos',
              'LLM Prompt Chaining — Reglas e instrucciones',
              'Interacción Humano-IA (HAX / GOV.UK) — UX explicable',
              'Shadow Mode (despliegue en sombra)',
              'Sandbox de evaluación controlado',
              'Piloto de Gobernanza y Compras (OECD)',
            ],
          },
          {
            id: 'p7_q2_hipotesis',
            code: '7.2',
            label: 'Hipótesis y criterios de validación del prototipo',
            prompt: '¿Qué hipótesis específicas de utilidad, precisión, costo o usabilidad debe demostrar el prototipo para pasar a testeo formal?',
            hint: 'Fije umbrales claros para evitar pruebas de concepto interminables sin decisión de avance.',
            placeholder: 'Ej. Validar que el 80% de los analistas comprende las explicaciones del modelo y reduce tiempo en >=30%...',
          },
          {
            id: 'p7_q3_human_ai',
            code: '7.3',
            label: 'Diseño de interacción Humano-IA (HITL)',
            prompt: '¿Cómo se diseñarán en la interfaz los estados de incertidumbre, explicaciones, confirmaciones, manejo de errores y control humano?',
            hint: 'Aplique lineamientos HAX: el funcionario o ciudadano debe poder verificar fuentes y corregir o anular sugerencias.',
            placeholder: 'Ej. Mostrar nivel de confianza, cita exacta de la norma y botón explícito de confirmación o corrección manual...',
          },
          {
            id: 'p7_q4_gobernanza_prot',
            code: '7.4',
            label: 'Documentación y preparación para compras/comités',
            prompt: '¿Qué artefactos rápidos (Data Card, Model Card, validación DPIA, cláusulas de contratación) acompañarán el prototipo para comités y compras públicas?',
            hint: 'Según la OCDE, validar gobernanza antes de licitar evita dependencias tecnológicas opacas.',
            placeholder: 'Ej. Ficha Model Card v0.1, estimación de costos por token/cómputo y requisitos de auditoría para bases técnicas...',
          },
        ],
      },
    ],
  },
  {
    id: 'paso-8',
    number: 8,
    phaseId: 'desarrollar',
    title: 'Testeo integral del sistema de IA',
    shortTitle: 'Testeo',
    summary:
      'Validar confiabilidad, seguridad, interoperabilidad, escalabilidad y adopción humana mediante ciclos cortos y seis niveles de prueba antes de avanzar a gran escala.',
    trl: 'TRL 5',
    sourceRef: 'Fase II · Sección 2 · Págs. 42–44',
    deliverables: [
      'Reporte de pruebas iniciales (>=2 métricas complementarias) e iteraciones',
      'Evidencia de pruebas unitarias, integración (legacy/APIs) y rendimiento',
      'Actas de pruebas UAT con usuarios reales y plan de monitoreo trimestral',
    ],
    suggestedPrompts: [
      '¿Por qué NIST y la OCDE recomiendan evaluar al menos dos métricas complementarias?',
      '¿Qué problemas detectan las pruebas unitarias y de integración en el sector público?',
      '¿Por qué el UAT con usuarios reales es clave según UNESCO y GDS?',
    ],
    matrixSections: [
      {
        id: 'p8-pruebas',
        title: 'Matriz de validación y testeo en 6 niveles',
        subtitle: 'Cubra dimensiones técnicas, operativas, éticas y de adopción antes de preparar el despliegue masivo.',
        questions: [
          {
            id: 'p8_q1_iniciales',
            code: '8.1',
            label: 'Pruebas iniciales e iterativas',
            prompt: '¿Qué métricas complementarias (mínimo dos) se evaluaron y cómo se documentan cambios, problemas detectados y mejoras en cada ciclo corto?',
            hint: 'El 78% de los sistemas evaluados por NIST muestran diferencias entre métricas; no confíe solo en exactitud.',
            placeholder: 'Ej. Evaluación conjunta de F1-score, Recall y tasa de falsos negativos por región en sprints semanales...',
          },
          {
            id: 'p8_q2_unitarias_int',
            code: '8.2',
            label: 'Pruebas unitarias e integración (sistemas heredados)',
            prompt: '¿Cómo se validan aisladamente preprocesamiento, scripts de inferencia y bases de datos (errores silenciosos), y la interoperabilidad con sistemas legacy/APIs?',
            hint: 'Microsoft Research advierte que ~40% de los modelos fallan por errores silenciosos; OCDE destaca interoperabilidad como cuello de botella.',
            placeholder: 'Ej. Suite automatizada de tests de esquema + pruebas de contrato con API de Registro Civil y sistema legacy...',
          },
          {
            id: 'p8_q3_rendimiento',
            code: '8.3',
            label: 'Pruebas de rendimiento y picos de demanda',
            prompt: '¿Qué tiempos de respuesta, concurrencia y volumen de datos debe soportar el sistema en períodos críticos de demanda pública?',
            hint: 'El Banco Mundial estima que hasta 30% de fallos digitales públicos ocurren por problemas de escalabilidad no probados.',
            placeholder: 'Ej. Soportar 500 solicitudes simultáneas en cierre de postulación con latencia p95 < 1.8 segundos...',
          },
          {
            id: 'p8_q4_uat',
            code: '8.4',
            label: 'Pruebas de aceptación del usuario (UAT)',
            prompt: '¿Cómo se organizarán las pruebas UAT con funcionarios reales y ciudadanía para validar usabilidad, comprensión y encaje en flujos de trabajo reales?',
            hint: 'UNESCO/GDS indican que 70% de los rechazos se deben a adopción, no a fallas técnicas.',
            placeholder: 'Ej. Piloto UAT de 2 semanas con 25 funcionarios de 4 regiones evaluando facilidad de uso y confianza...',
          },
          {
            id: 'p8_q5_cierre_test',
            code: '8.5',
            label: 'Retroalimentación final y preparación de monitoreo',
            prompt: '¿Cómo se consolidará la última evaluación de riesgos (NIST AI RMF), se asegurará reproducibilidad y se planificará monitoreo cada <= 3 meses?',
            hint: 'El Banco Mundial recomienda revisar drift, calidad de datos e impacto en usuarios al menos cada 3 meses en el año 1.',
            placeholder: 'Ej. Comité de salida Go/No-Go revisa informe final de riesgos, trazabilidad y tablero de monitoreo trimestral...',
          },
        ],
      },
    ],
  },
  {
    id: 'paso-9',
    number: 9,
    phaseId: 'desarrollar',
    title: 'Desarrollo de IA hasta operación a gran escala',
    shortTitle: 'Desarrollo a gran escala',
    summary:
      'Secuencia de siete sub-pasos (9.1 a 9.7) para evolucionar desde un modelo de línea base simple hasta una arquitectura robusta, calibrada, monitoreada y con despliegue progresivo y rollback.',
    trl: 'TRL 6',
    sourceRef: 'Diagrama 1 (9.1–9.7) · Págs. 44–47',
    deliverables: [
      'Modelo de línea base (MVP) y estándares formales de validación',
      'Pipeline versionado (data-centric AI) y modelo ajustado/calibrado',
      'Plan de despliegue progresivo (canary/blue-green), rollback y capacitación',
    ],
    suggestedPrompts: [
      '¿Qué recomienda la guía sobre enfoque "data-centric AI" vs cambiar de modelo?',
      '¿Qué estrategias de despliegue seguro (blue/green, canary, rollback) se sugieren en el paso 9.7?',
      '¿Cuándo usar técnicas avanzadas como ensembling o calibración de probabilidades?',
    ],
    matrixSections: [
      {
        id: 'p9-escala',
        title: 'Secuencia de desarrollo robusto hasta gran escala (9.1–9.7)',
        subtitle: 'Consolide el salto técnico y operativo desde el primer modelo funcional hasta la preparación de producción.',
        questions: [
          {
            id: 'p9_q1_baseline',
            code: '9.1–9.2',
            label: 'Modelo de línea base y estándares de validación',
            prompt: '¿Cuál es el modelo de línea base simple ("Start simple") y cuáles son los criterios formales de aceptación (desempeño, velocidad, límites de error y equidad)?',
            hint: 'Evite optimizaciones prematuras; establezca primero una referencia transparente en sandbox.',
            placeholder: 'Ej. Regresión logística / BM25 como línea base; criterios: F1 >= 0.85, latencia < 2s y brecha equidad < 3%...',
          },
          {
            id: 'p9_q2_datacentric',
            code: '9.3',
            label: 'Aumento de datos y mejora de la calidad',
            prompt: '¿Qué acciones de enfoque "data-centric AI" aplicará (clases subrepresentadas, limpieza, ingeniería de características y data versioning)?',
            hint: 'Google/AWS recomiendan mejorar calidad y cobertura de datos antes de complejizar el modelo (ej. DVC, LakeFS).',
            placeholder: 'Ej. Sobremuestreo de comunas rurales subrepresentadas, normalización de direcciones y versionado DVC...',
          },
          {
            id: 'p9_q3_ajuste',
            code: '9.4–9.5',
            label: 'Ajuste, regularización y técnicas avanzadas',
            prompt: '¿Cómo evitará el sobreajuste (cross-validation, regularización) y qué técnicas avanzadas o calibración de probabilidades requiere según el costo computacional?',
            hint: 'Use calibración (Platt/Isotonic) si las probabilidades alimentan decisiones críticas de priorización.',
            placeholder: 'Ej. Validación cruzada estratificada por región, búsqueda bayesiana de hiperparámetros y calibración isotónica...',
          },
          {
            id: 'p9_q4_monitoreo_prep',
            code: '9.6',
            label: 'Mejora y monitoreo continuo preventivo',
            prompt: '¿Qué alertas automáticas por caída de métricas, auditorías mensuales de sesgos y logs de predicción para análisis forense se implementarán?',
            hint: 'Registre entradas, versión del modelo y predicciones respetando privacidad.',
            placeholder: 'Ej. Logs inmutables de inferencia con versión de prompt/modelo, alertas Slack/correo y auditoría mensual...',
          },
          {
            id: 'p9_q5_despliegue',
            code: '9.7',
            label: 'Preparación de despliegue a gran escala y rollback',
            prompt: '¿Cómo se ejecutará el despliegue progresivo (blue/green o canary), la capacitación de equipos operativos, manuales y el plan de rollback si el modelo falla?',
            hint: 'Un plan de reversión instantánea protege la continuidad del servicio público ante incidentes.',
            placeholder: 'Ej. Despliegue canary al 10% -> 50% -> 100% de oficinas; botón de rollback a flujo manual en <5 minutos...',
          },
        ],
      },
    ],
  },
  {
    id: 'paso-10',
    number: 10,
    phaseId: 'entorno-real',
    title: 'Operación del modelo en entorno real',
    shortTitle: 'Operación del modelo',
    summary:
      'Gobernar el sistema en escenarios reales (10.1 a 10.5): detectar Data & Concept Drift, ejecutar reentrenamientos seguros, cuidar modelos combinados, capturar feedback ciudadano y rendir cuentas.',
    trl: 'TRL 7–9',
    sourceRef: 'Diagrama 1 (10.1–10.5) · Págs. 49–50',
    deliverables: [
      'Sistema de detección temprana de Data Drift y Concept Drift',
      'Protocolo de reentrenamiento y armonización de datos/modelos combinados',
      'Canal permanente de feedback ciudadano y registro auditable de operación',
    ],
    suggestedPrompts: [
      '¿Cuál es la diferencia entre Data Drift y Concept Drift en el sector público?',
      '¿Cuándo se debe gatillar el reentrenamiento del modelo en producción?',
      '¿Qué debe quedar documentado para garantizar transparencia y rendición de cuentas?',
    ],
    matrixSections: [
      {
        id: 'p10-operacion',
        title: 'Matriz de operación sostenible y rendición de cuentas (10.1–10.5)',
        subtitle: 'Asegure que la solución mantenga su precisión, equidad y legitimidad pública a lo largo del tiempo.',
        questions: [
          {
            id: 'p10_q1_drift',
            code: '10.1',
            label: 'Monitoreo a cambios conceptuales y patrones de datos',
            prompt: '¿Cómo se monitoreará la aparición de Data Drift (cambios en distribuciones de entrada) y Concept Drift (nuevas normativas o cambios sociales)?',
            hint: 'En el sector público, cambios legales o económicos alteran rápidamente los patrones históricos.',
            placeholder: 'Ej. Revisión quincenal de PSI/KS en variables clave y gatillo manual ante cambios en decretos de elegibilidad...',
          },
          {
            id: 'p10_q2_reentrenamiento',
            code: '10.2',
            label: 'Protocolo de reentrenamiento del modelo',
            prompt: '¿Qué umbrales de degradación o periodicidad gatillan el reentrenamiento y cómo se validan sesgos y desempeño antes de promover la nueva versión?',
            hint: 'Todo reentrenamiento debe pasar nuevamente por validación ética y de equidad.',
            placeholder: 'Ej. Reentrenamiento semestral o si F1 cae bajo 0.83; validación obligatoria en sandbox antes de producción...',
          },
          {
            id: 'p10_q3_calidad_comb',
            code: '10.3',
            label: 'Calidad de datos y modelos combinados',
            prompt: '¿Cómo se garantiza la calidad continua de los datos entrantes y la coherencia cuando este modelo interactúa con otros sistemas o modelos institucionales?',
            hint: 'Verifique contratos de datos con otras reparticiones públicas y consistencia entre salidas.',
            placeholder: 'Ej. Validadores de esquema en ingesta diaria y monitoreo de coherencia entre módulo OCR y clasificador...',
          },
          {
            id: 'p10_q4_feedback',
            code: '10.4',
            label: 'Feedback ciudadano y de operadores',
            prompt: '¿Qué mecanismos formales existen para recoger retroalimentación de funcionarios, operadores y ciudadanía y transformarla en mejoras del servicio?',
            hint: 'El feedback del mundo real permite detectar problemas no previstos durante las pruebas.',
            placeholder: 'Ej. Botón de reporte en interfaz del funcionario + análisis mensual de reclamos OIRS y encuestas post-trámite...',
          },
          {
            id: 'p10_q5_doc_eval',
            code: '10.5',
            label: 'Documentación, evaluación y auditoría pública',
            prompt: '¿Cómo se documentan cambios, reentrenamientos, incidencias y evaluaciones periódicas de impacto, equidad y cumplimiento normativo para rendir cuentas?',
            hint: 'Mantenga registro auditable accesible para órganos de control (Contraloría, auditoría interna) y ciudadanía.',
            placeholder: 'Ej. Registro público de transparencia algorítmica actualizado trimestralmente y reporte anual de impacto...',
          },
        ],
      },
    ],
  },
];

export const SAMPLE_PROJECT_ANSWERS: AnswersMap = {
  p1_q1_reto: {
    text: 'Reducir los tiempos de revisión y subsanación de expedientes en postulaciones a subsidios habitacionales para familias vulnerables, donde hoy existen demoras de hasta 45 días hábiles por verificación manual de certificados heterogéneos y errores frecuentes de digitación.',
    source: 'user',
    updatedAt: '2026-12-08T10:00:00.000Z',
  },
  p1_q2_alcance: {
    text: 'Implementación inicial piloto en 3 regiones (Metropolitana, Valparaíso y Biobío) para el llamado regular del programa habitacional, cubriendo postulaciones ingresadas por plataforma web y oficinas de atención presencial.',
    source: 'user',
    updatedAt: '2026-12-08T10:02:00.000Z',
  },
  p1_q3_actores: {
    text: 'Actores directos: familias postulantes y analistas regionales de vivienda. Actores indirectos: División de Informática, Fiscalía/Jurídica, Unidad de Datos, Contraloría interna y equipos OIRS de atención ciudadana.',
    source: 'user',
    updatedAt: '2026-12-08T10:04:00.000Z',
  },
  p1_q4_validacion: {
    text: 'El 58% de los reclamos ingresados en OIRS durante 2025 corresponde a incertidumbre sobre el estado de documentos adjuntos, y un 22% de las postulaciones requiere al menos una ronda adicional de subsanación por errores detectables tempranamente.',
    source: 'user',
    updatedAt: '2026-12-08T10:06:00.000Z',
  },
  p1_q5_metricas: {
    text: 'Reducir el tiempo medio de pre-validación documental de 18 a menos de 4 días hábiles; disminuir en 35% las devoluciones por errores formales; mantener tasa de falsos rechazos bajo el 1,5% con revisión humana obligatoria.',
    source: 'user',
    updatedAt: '2026-12-08T10:08:00.000Z',
  },
  p1_q6_interfaz: {
    text: 'Asistente integrado en la plataforma interna de los analistas (bandeja de verificación con alertas de consistencia y citas normativas) más guía interactiva para el postulante antes de enviar su carpeta.',
    source: 'user',
    updatedAt: '2026-12-08T10:10:00.000Z',
  },
};

export const RAG_CHUNKS: RagChunk[] = [
  {
    id: 'chunk-intro-1',
    title: 'Propósito de la Guía CEPAL y lecciones internacionales',
    pageRef: 'Introducción · Págs. 5–6',
    keywords: ['introduccion', 'cepal', 'giz', 'ada lovelace', 'valor publico', 'gobernanza', 'transparencia', 'legitimidad'],
    content:
      'La Guía de implementación de proyectos de inteligencia artificial en el sector público (CEPAL, Laboratorio de Transformación Digital y GIZ, 2026) traduce principios éticos y marcos teóricos en decisiones operativas, medibles y auditables. Resuelve tres vacíos habituales: ¿por dónde empezar?, ¿con qué evidencia avanzar? y ¿cómo gestionar riesgos y responsabilidades? Crea un lenguaje común entre política pública, datos, TI, jurídico, compras y comunicación, enfatizando la creación de valor público más allá de la sola eficiencia.',
  },
  {
    id: 'chunk-intro-2',
    title: '¿Para quién es y cómo usar la guía? Checklist rápido de Exploración',
    pageRef: '¿Cómo usar esta guía? · Págs. 6–7',
    keywords: ['donde empiezo', 'checklist', 'multidisciplinario', 'roles', 'directivos', 'go/nogo', 'exploracion'],
    content:
      'Dirigida a organizaciones públicas de todos los niveles (nacional, regional, local) y roles clave: directivos, equipos técnicos, funciones habilitadoras (compras, jurídico, privacidad, ciberseguridad), órganos de control y primera línea. Si estás iniciando, comienza en Fase I (pasos 1–6). Si ya tienes prototipo, verifica el Checklist rápido: problema y valor público definidos, patrocinio directivo y roles claros, métrica primaria y criterios Go/NoGo, inventario de datos con base legal, principios y límites de uso, mapa de riesgos, plan de experimentación y equipo multidisciplinario.',
  },
  {
    id: 'chunk-conceptos-1',
    title: 'Definiciones base: IA estrecha, Machine Learning, Deep Learning y RAG',
    pageRef: 'Definiciones y conceptos · Págs. 8–13',
    keywords: ['ia estrecha', 'machine learning', 'supervisado', 'no supervisado', 'reforzamiento', 'deep learning', 'rag', 'llm', 'fine-tuning', 'embeddings'],
    content:
      'Todos los sistemas actuales en el mundo real corresponden a IA estrecha (tareas definidas dentro de un marco predefinido). Machine Learning incluye aprendizaje supervisado (clasificación y regresión con datasets etiquetados), no supervisado (clustering), asociación, semisupervisado y por reforzamiento. La Generación Aumentada con Recuperación (RAG) combina un LLM con fuentes externas recuperadas (documentos, PDFs, bases de conocimiento) para dar respuestas más precisas y fundamentadas, reduciendo alucinaciones.',
  },
  {
    id: 'chunk-conceptos-2',
    title: 'Retos de ética, precisión y gobierno: Alucinación, Sesgo, Explicabilidad y Alineación',
    pageRef: 'Definiciones y conceptos · Págs. 13–14',
    keywords: ['alucinacion', 'sesgo', 'bias', 'ia responsable', 'alineacion', 'explicabilidad', 'interpretabilidad'],
    content:
      'Alucinación es cuando un sistema de IA produce información fabricada o inexacta presentada con seguridad. Sesgo (Bias) son errores causados por datos de entrenamiento sesgados que derivan en predicciones discriminatorias o engañosas. La Explicabilidad es la propiedad de expresar factores importantes de manera comprensible para humanos, y la Interpretabilidad permite comprender y explicar los procesos internos de decisión.',
  },
  {
    id: 'chunk-trl',
    title: 'Niveles de Madurez Tecnológica (TRL) y las 3 Fases',
    pageRef: 'Fases de implementación · Págs. 14–15',
    keywords: ['trl', 'fases', 'explorar', 'desarrollar', 'entorno real', 'diagrama 1', '10 pasos'],
    content:
      'La guía estructura 10 pasos en 3 fases alineadas con los Niveles de Madurez Tecnológica (TRL, NASA): Fase I Explorar (TRL 1–3) cubre pasos 1 a 6 (entendimiento del problema, mentalidad experimental, madurez basada en datos, principios de IA responsable, mapeo de datos y modelamiento inicial). Fase II Desarrollar (TRL 4–6) cubre pasos 7 a 9 (diseño de prototipo, testeo y desarrollo hasta gran escala). Fase III Entorno real (TRL 7–9) cubre el paso 10 (operación del modelo: monitoreo drift, reentrenamiento, calidad combinada, feedback, documentación y evaluación).',
  },
  {
    id: 'chunk-paso1',
    title: 'Paso 1: Entendimiento del problema y Canvas de 3 dimensiones',
    phaseId: 'explorar',
    stepNumber: 1,
    pageRef: 'Fase I · Paso 1 · Diagrama 2 · Págs. 17–21',
    keywords: ['paso 1', 'entendimiento', 'canvas', 'vision del problema', 'vision del producto', 'potencial impacto', 'idoneidad', 'mit 95%', 'sintomas', 'causas'],
    content:
      'Según el informe MIT 2025 citado en la guía, cerca del 95% de pilotos de IA generativa no generan retorno medible por brechas de alineación estratégica, expectativas poco realistas y falta de gobernanza. El Canvas del Paso 1 organiza 3 dimensiones: 1) Visión del problema (1.1 Reto separando síntomas de causas, 1.2 Alcance, 1.3 Actores clave, 1.4 Validación cuantitativa/cualitativa, 1.5 Métricas), 2) Visión del producto IA (2.1 Interfaz, 2.2 Modelos IA, 2.3 Benchmark, 2.4 Datos, 2.5 Costo y tiempo vs intervención humana), y 3) Potencial impacto (3.1 Idoneidad de la IA y tolerancia al no determinismo, 3.2 Beneficios, 3.3 Limitaciones, 3.4 Factibilidad, 3.5 Alineación de actores clave).',
  },
  {
    id: 'chunk-paso2',
    title: 'Paso 2: Mentalidad experimental con IA (5 criterios)',
    phaseId: 'explorar',
    stepNumber: 2,
    pageRef: 'Fase I · Paso 2 · Diagrama 3 · Págs. 22–24',
    keywords: ['paso 2', 'mentalidad experimental', 'cultura', 'fallas', 'interaccion continua', 'multidisciplinaria', 'valor publico', 'diagrama 3'],
    content:
      'Una organización con mentalidad experimental aprende haciendo y gestiona la incertidumbre con método. Se sustenta en 5 criterios (Diagrama 3): i) Explorar diferentes aproximaciones y metodologías antes de decidir; ii) Aprender de las fallas documentando errores sin penalizarlos; iii) Interacción continua con usuarios y actores clave en iteraciones cíclicas; iv) Colaboración multidisciplinaria integrando técnica, legal, ética, políticas públicas y ciudadanía; v) Orientación a valor público para generar beneficios medibles y mitigar riesgos sociales o legales.',
  },
  {
    id: 'chunk-paso3',
    title: 'Paso 3: Madurez de la organización basada en datos (Matriz 3×3 y Cuadro 1)',
    phaseId: 'explorar',
    stepNumber: 3,
    pageRef: 'Fase I · Paso 3 · Diagrama 4 y Cuadro 1 · Págs. 25–30',
    keywords: ['paso 3', 'madurez', 'inmaduro', 'madurez media', 'maduro', 'exploracion desordenada', 'piloto encauzado', 'piloto orquestado', 'cuadro 1', 'diagrama 4'],
    content:
      'Cruza 3 estados institucionales (Inmaduro, Madurez media, Maduro) con 3 niveles del producto (Exploración, Desarrollo, Entorno real), generando 9 escenarios: Exploración Desordenada, Piloto Encauzado, Piloto Orquestado; Construcción en Aislamiento, Desarrollo Gobernado, Desarrollo Integrado; Operación Riesgosa, Operación Controlada, Valor Público a Escala. Evalúa 9 criterios referenciales: alineación estratégica, calidad de datos, talento, gobernanza, modelamiento, métricas, ética, seguridad y tecnología.',
  },
  {
    id: 'chunk-paso4-gob',
    title: 'Paso 4: Principios de IA responsable — Gobernanza, Rendición de cuentas y Seguridad',
    phaseId: 'explorar',
    stepNumber: 4,
    pageRef: 'Fase I · Paso 4 · Diagrama 5 · Págs. 30–32',
    keywords: ['paso 4', 'ia responsable', 'gobernanza', 'raci', 'rendicion de cuentas', 'dueno del resultado', 'override', 'seguridad', 'red teaming', 'drp', 'diagrama 5'],
    content:
      'El Diagrama 5 cruza 6 principios con las 5 etapas del ciclo de vida. 01 Gobernanza exige política de IA, registro de iniciativas, criterios de riesgo, RACI, criterios Go/No-Go y tarjetas publicadas. 02 Rendición de cuentas exige nombrar un dueño del resultado, revisión humana significativa cuando impacta derechos, bitácoras de inferencia, criterios de override y procedimiento de apelación. 03 Seguridad y robustez exige criticidad mapeada, segregación de ambientes, pruebas adversariales/red teaming, hardening, sanitización de inputs/prompts, monitor de abuso/drift, backups y DRP probado.',
  },
  {
    id: 'chunk-paso4-priv',
    title: 'Paso 4: Principios de IA responsable — Privacidad, Explicabilidad y Equidad',
    phaseId: 'explorar',
    stepNumber: 4,
    pageRef: 'Fase I · Paso 4 · Diagrama 5 · Págs. 30–32',
    keywords: ['privacidad', 'dpia', 'arco', 'explicabilidad', 'shap', 'lime', 'model cards', 'equidad', 'sesgos', 'tpr gap', 'disparate impact'],
    content:
      '04 Privacidad exige base legal por fuente, minimización de datos, Evaluación de Impacto en Protección de Datos (DPIA), retención definida, eliminación de PII antes de entrenar, pruebas de reidentificación y respeto a derechos ARCO. 05 Explicabilidad y transparencia exige adaptar la explicación al actor (ciudadano, operador, auditor), etiquetar contenido generado por IA, usar SHAP/LIME/reglas consistentes y cubrir el 95% de decisiones críticas con explicación accesible. 06 Equidad y detección de sesgos exige identificar grupos sensibles (género, edad, etnia, discapacidad, territorio), fijar métricas (TPR gap, falsos positivos, disparate impact), umbrales aceptables y plan de remediación ejecutable.',
  },
  {
    id: 'chunk-paso5',
    title: 'Paso 5: Mapeo de datos (Plantilla de 6 dimensiones · Diagrama 6)',
    phaseId: 'explorar',
    stepNumber: 5,
    pageRef: 'Fase I · Paso 5 · Diagrama 6 · Págs. 32–33',
    keywords: ['paso 5', 'mapeo de datos', 'catalogo', 'dcat', 'sdmx', 'data cards', 'unidad de observacion', 'base legal', 'diagrama 6'],
    content:
      'Convierte inventarios dispersos en un catálogo listo para IA alineado con SDMX, DCAT y Data Cards. Tiene 6 dimensiones y 16 campos: Identificación (fuente de datos, título del dataset, descripción), Estructura y medición (unidad de observación, variables clave, unidades de medida), Cobertura (geográfica, temporal, frecuencia), Calidad (completitud, exactitud, actualidad, sesgos conocidos), Gobernanza y legal (responsable, base legal, términos de uso, limitaciones) y Acceso y ciclo de vida (punto de acceso URL/API, fecha-versión).',
  },
  {
    id: 'chunk-paso6-enfoque',
    title: 'Paso 6: Modelamiento inicial — Reglas vs ML vs LLM con RAG vs Agentes',
    phaseId: 'explorar',
    stepNumber: 6,
    pageRef: 'Fase I · Paso 6 · Págs. 34–35',
    keywords: ['paso 6', 'modelamiento', 'reglas', 'rpa', 'ml tradicional', 'xgboost', 'llm rag', 'agente', 'hitl', 'human in the loop'],
    content:
      'No todo problema público requiere un agente LLM. Evalúa de menor a mayor complejidad: 1) Reglas/automatización clásica para pasos repetitivos estables (descargas, conciliación, certificados); 2) ML tradicional (clasificación, regresión, árboles, XGBoost) para datos estructurados y etiquetas (priorización de inspecciones, deserción escolar, demanda call center); 3) LLM sencillo con RAG para preguntas frecuentes basadas en documentos oficiales (atención ciudadana, pliegos de compras); 4) Agentes autónomos solo cuando se requiere razonar y ejecutar múltiples pasos eligiendo herramientas, incorporando Human-In-The-Loop (HITL) en decisiones críticas (triaje, compras, emergencias, analytics SQL).',
  },
  {
    id: 'chunk-paso6-subpasos',
    title: 'Paso 6: Sub-pasos 6.1 a 6.7 del Modelamiento Inicial',
    phaseId: 'explorar',
    stepNumber: 6,
    pageRef: 'Fase I · Paso 6 · Págs. 35–38',
    keywords: ['6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', 'objetivos misionales', 'metricas', 'f1-score', 'auc', 'seleccionar modelo'],
    content:
      'Los sub-pasos del modelamiento inicial son: 6.1 Definición de objetivos (analizar evidencia previa y replicabilidad); 6.2 Limitaciones de la experimentación (sesgos administrativos, normas, infraestructura); 6.3 Evaluar disponibilidad y requerimientos de data (volumen, granularidad); 6.4 Métricas de desempeño (exactitud, precisión, recall, F1-score, AUC, impacto diferencial); 6.5 Convertir resultados a objetivos misionales (subsidios, salud pública, movilidad, tributaria, medio ambiente); 6.6 Consideraciones éticas y regulatorias; 6.7 Seleccionar el modelo priorizando generalización, explicabilidad y compatibilidad operativa.',
  },
  {
    id: 'chunk-paso7',
    title: 'Paso 7: Diseño de prototipado y los 9 tipos de prototipos IA',
    phaseId: 'desarrollar',
    stepNumber: 7,
    pageRef: 'Fase II · Paso 7 · Págs. 39–41',
    keywords: ['paso 7', 'prototipo', 'wizard of oz', 'woz', 'data cards', 'model cards', 'prompt chaining', 'hax', 'shadow mode', 'sandbox', 'gov.uk', 'poc perpetuo'],
    content:
      'Prototipar evita el riesgo de "PoC perpetuo" (Gartner estima 30% de abandono tras PoC; McKinsey señala casi dos tercios sin escalar). Tipos de prototipo según objetivo: Wizard-of-Oz (WoZ) para exploración temprana simulando la IA con una persona; Data Cards y Model Cards + Sandbox de evaluación para analizar riesgos, sesgos y datos; LLM prompt chaining para probar instrucciones; Interacción Humano-IA (HAX Toolkit) y Prototipo de servicio (GOV.UK Prototype Kit) para experiencia explicable y human-in-the-loop; Shadow Mode (despliegue en sombra en paralelo sin afectar al ciudadano); y Prototipo de gobernanza y compras (OECD) antes de licitar.',
  },
  {
    id: 'chunk-paso8',
    title: 'Paso 8: Testeo integral en 6 niveles y preparación de monitoreo',
    phaseId: 'desarrollar',
    stepNumber: 8,
    pageRef: 'Fase II · Paso 8 · Págs. 42–44',
    keywords: ['paso 8', 'testeo', 'pruebas iniciales', 'pruebas unitarias', 'integracion', 'legacy', 'rendimiento', 'uat', 'usabilidad', 'cada 3 meses'],
    content:
      'El testeo valida confiabilidad antes de escalar: a) Pruebas iniciales con al menos dos métricas complementarias (NIST halló diferencias significativas en 78% de sistemas); b) Pruebas iterativas en ciclos cortos documentando cambios, problemas y mejoras; c) Pruebas unitarias para detectar errores silenciosos (~40% según Microsoft Research); d) Pruebas de integración ante sistemas heredados (legacy) e interoperabilidad (OCDE); e) Pruebas de rendimiento bajo picos de demanda (Banco Mundial estima 30% de fallos por escalabilidad); f) UAT con usuarios reales (UNESCO/GDS indican 70% de rechazos por adopción, no fallas técnicas); g) Evaluación final de riesgos (NIST) y plan de monitoreo al menos cada 3 meses durante el primer año.',
  },
  {
    id: 'chunk-paso9',
    title: 'Paso 9: Desarrollo de IA hasta operación a gran escala (9.1–9.7)',
    phaseId: 'desarrollar',
    stepNumber: 9,
    pageRef: 'Fase II · Paso 9 · Págs. 44–47',
    keywords: ['paso 9', 'linea base', 'start simple', 'data-centric', 'dvc', 'regularizacion', 'cross-validation', 'ensembling', 'calibracion', 'rollback', 'blue/green', 'canary'],
    content:
      'Secuencia de 7 sub-pasos para gran escala: 9.1 Modelo de línea base ("Start simple", primero hacer que funcione en sandbox); 9.2 Estándares de validación con métricas de desempeño, velocidad, límites de error y equidad; 9.3 Aumento de datos y mejora de calidad ("data-centric AI" antes de cambiar modelo + data versioning con DVC/LakeFS); 9.4 Ajuste y regularización (L1/L2, dropout, cross-validation, búsqueda bayesiana); 9.5 Técnicas avanzadas (ensembling, funciones de pérdida, aprendizaje activo, calibración Platt/Isotonic); 9.6 Mejora y monitoreo continuo (alertas automáticas, auditorías mensuales, logs forenses); 9.7 Preparación de despliegue a gran escala (pruebas de estrés, capacitación, plan de rollback y despliegues progresivos blue/green o canary).',
  },
  {
    id: 'chunk-paso10',
    title: 'Paso 10: Operación del modelo en entorno real (10.1–10.5)',
    phaseId: 'entorno-real',
    stepNumber: 10,
    pageRef: 'Fase III · Paso 10 · Págs. 49–50',
    keywords: ['paso 10', 'entorno real', 'operacion', 'data drift', 'concept drift', 'reentrenamiento', 'modelos combinados', 'feedback', 'documentacion', 'rendicion de cuentas'],
    content:
      'En TRL 7–9 el sistema opera en escenarios reales bajo 5 pilares: 10.1 Monitoreo a cambios conceptuales y patrones de datos (Data Drift en entradas y Concept Drift por nuevas normativas o cambios sociales/económicos); 10.2 Reentrenamiento del modelo cuando se detecta degradación para incorporar datos recientes y corregir sesgos emergentes; 10.3 Calidad de datos y modelos combinados para asegurar armonización entre múltiples fuentes y sistemas institucionales; 10.4 Feedback continuo de usuarios finales, operadores y ciudadanía; 10.5 Documentación y evaluación periódica de impacto, equidad, eficiencia y cumplimiento normativo para garantizar transparencia y trazabilidad auditable.',
  },
];
