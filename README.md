<div align="center">

# LABGOB · IA de valor público

### De una idea pública a un proyecto de inteligencia artificial responsable.

**Una guía interactiva para diseñar, revisar y fortalecer proyectos de IA en el sector público, paso a paso.**

[Explorar el repositorio](https://github.com/AngelTroncoso/labgob) · [Reportar un problema](https://github.com/AngelTroncoso/labgob/issues)

</div>

---

> **Tecnología con propósito. Innovación pública con responsabilidad.**
>
> LabGob acompaña a equipos e innovadores públicos desde la primera pregunta hasta una visión más clara de su proyecto: qué problema resuelve, para quién, con qué datos y bajo qué criterios de calidad, ética y gobernanza.

## El proyecto

LabGob es una aplicación web interactiva que transforma una guía de implementación de proyectos de inteligencia artificial en el sector público en un espacio de trabajo práctico. En lugar de enfrentarse a un manual como una lista estática, las personas pueden recorrer sus etapas, responder preguntas, revisar su avance y detectar aspectos que necesitan más atención.

La herramienta está pensada para **explorar y estructurar ideas**. No certifica proyectos, no reemplaza la evaluación institucional ni el criterio de especialistas, y sus recomendaciones deben revisarse antes de tomar decisiones.

## Un recorrido de principio a fin

- **Mapa de 10 pasos:** navega por las etapas de la guía y localiza preguntas pendientes.
- **Matriz de trabajo:** registra respuestas y visualiza el progreso del proyecto.
- **Asistente basado en la guía:** consulta un asistente RAG y, opcionalmente, agrega documentos para contextualizar las respuestas.
- **Sugerencias y recomendaciones:** recibe apoyo para desarrollar respuestas y sintetizar próximos pasos.
- **Revisión de calidad y ética:** consulta criterios de cumplimiento y controles manuales.
- **Exportación de ficha:** descarga las respuestas y el progreso como JSON para continuar el trabajo.
- **Caso de ejemplo:** explora el flujo sin empezar desde cero.
- **Privacidad visible:** la sesión de trabajo se mantiene en memoria y se borra al recargar o cerrar; puedes finalizarla y borrarla desde la interfaz.

## Una brújula para la IA pública

```text
IDEA → PROBLEMA PÚBLICO → DISEÑO → DATOS → EVALUACIÓN → GOBERNANZA → APRENDIZAJE
```

La IA no es el punto de partida: lo es el problema público. El recorrido invita a pensar en el valor para las personas, la viabilidad, los riesgos, la calidad de los datos y la supervisión humana antes de avanzar hacia una solución tecnológica.

## Privacidad y uso responsable

La aplicación mantiene las respuestas de la sesión en memoria del navegador; no las conserva al recargar o cerrar la página. **Sin embargo, cuando utilizas funciones de IA, las respuestas y el contexto documental pertinente se envían al servidor para procesar la solicitud con el servicio de IA configurado.** Revisa las políticas aplicables antes de introducir información personal, confidencial, sensible o institucional. No uses datos reales identificables: trabaja con datos minimizados o anonimizados.

La función de anonimización ayuda a preparar documentos, pero no garantiza eliminar todos los datos personales. Revisa el contenido antes de adjuntarlo. La exportación JSON crea un archivo local que queda bajo tu responsabilidad.

## Primeros pasos

### Requisitos

- [Bun](https://bun.sh/) instalado.
- Una clave de API de Gemini para habilitar las funciones de IA.

### Instalar y ejecutar

```bash
git clone https://github.com/AngelTroncoso/labgob.git
cd labgob
bun install
cp .env.example .env
```

Añade tu clave en `.env`:

```dotenv
GEMINI_API_KEY="tu_clave_de_gemini"
```

Inicia el servidor de desarrollo:

```bash
bun run dev
```

Abre la dirección local que indique la consola. Para compilar y revisar la versión de producción:

```bash
bun run build
bun run start
```

El proyecto también ofrece `bun run lint` para comprobar los tipos de TypeScript. La clave `GEMINI_API_KEY` debe mantenerse en el servidor: **no la publiques ni la configures con el prefijo `VITE_`**. Consulta `.env.example` para las variables disponibles.

## Tecnologías

- **Interfaz:** React 19, TypeScript y Vite.
- **Servidor:** Express y Node.js.
- **IA generativa:** Google Gemini, mediante `@google/genai`.
- **Interacción y diseño:** Tailwind CSS, Motion y Lucide.
- **Documentos:** procesamiento de PDF con `pdfjs-dist`.

## Para quién

- Equipos de innovación, transformación digital y modernización del Estado.
- Personas servidoras públicas que exploran casos de uso de IA.
- Investigadores, estudiantes y organizaciones que colaboran en proyectos públicos.
- Facilitadores que necesitan una estructura para conversar sobre viabilidad, riesgos y valor público.

## Referencia y atribución

La aplicación toma como referencia la **Guía de implementación de proyectos de inteligencia artificial en el sector público**, atribuida a Andrés Clavijo y publicada por la Comisión Económica para América Latina y el Caribe (CEPAL), según la información bibliográfica proporcionada para este proyecto. La guía fue preparada en el marco de una iniciativa de cooperación CEPAL–GIZ/BMZ.

> Clavijo, A. (2026). *Guía de implementación de proyectos de inteligencia artificial en el sector público* (LC/TS.2026/33/-*). Comisión Económica para América Latina y el Caribe (CEPAL).

LabGob es una herramienta independiente de apoyo. La mención de la guía y de las instituciones no implica patrocinio, aprobación ni respaldo oficial de CEPAL, Naciones Unidas, GIZ o BMZ. Consulta la publicación original y sus condiciones de uso para citar o reproducir su contenido.

## Contribuir

¿Tienes una mejora, encontraste un error o quieres proponer una nueva forma de apoyar la innovación pública? Abre un [issue](https://github.com/AngelTroncoso/labgob/issues) con el contexto y la propuesta. Para cambios de código, crea un fork y envía un pull request describiendo qué problema resuelve y cómo probarlo.

## Licencia

No se especifica una licencia de software en este repositorio. Antes de reutilizar, distribuir o modificar el código, consulta con las personas responsables del proyecto y revisa las condiciones aplicables a los materiales de terceros.

---

<div align="center">

**El futuro público no se automatiza a ciegas: se diseña con evidencia, cuidado y propósito.**

</div>
