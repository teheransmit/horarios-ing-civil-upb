# Planificador de Horarios 2027-I · Ingeniería Civil (UPB Montería)

Aplicación web abierta y gratuita para que los estudiantes de **Ingeniería Civil — Universidad Pontificia Bolivariana (Seccional Montería)** puedan armar, comparar y exportar sus horarios académicos del periodo **2027-I** con la oferta real publicada en **SIGAA Banner 9** (`202710` Pregrado + `202750` Formación Continua).

## Características principales

- **Mi Pensum Interactivo (Plan de Estudios Civil 2019 — 9 Semestres):** marca qué materias ya cursaste (con auto-marcado en cascada de prerrequisitos: al marcar *Vías II* se aprueba su cadena anterior). Automáticamente oculta tus materias aprobadas y bloquea en el horario las que aún no cumplen prerrequisitos.
- **Organizado por Semestre (1 a 9) + «Disponibles según mi Pensum»:** todas las materias de Ciencias Básicas, Ingeniería Civil y Ciclo Humanista (CBFH) clasificadas por semestre, con prerrequisitos oficiales y prioridad para grupos asignados a Civil (`TBIC` / `TPIC`).
- **Optativas Civil, Electivas, CBFH y Formación Continua (`202750`):** incluye optativas de Ingeniería Civil (`TOCO`), electivas universitarias, deportes, humanidades, los 12 niveles de Inglés del Centro de Lenguas y cursos libres como Revit Básico, además del buscador global en toda la oferta de UPB Montería.
- **Múltiples Horarios y Comparador:** inicia 100% en blanco; crea, duplica, renombra y compara escenarios lado a lado (créditos, días con clase, viernes/sábado libre, ventanas de gimnasio y cruces).
- **Horarios del Gimnasio UPB Montería (opcionales):** activa cuando quieras las franjas oficiales del gimnasio (L–V `06:00–11:30` / `16:00–19:00`, Sáb `07:00–11:00`) y fija tus ventanas libres de `1.5h` o `2h` con un clic.
- **Mis Actividades (100% flexible):** añade opcionalmente bloques propios (trabajo, monitorías, transporte, deportes) para detectar cruces en vivo.
- **Feedback con Estrellas (1–5) y Comentarios:** sistema integrado conectado a Google Sheets para recibir sugerencias y reportes de los estudiantes.
- **Exportación y Compartir:** copia tu lista de NRCs lista para matricular en SIGAA, descarga tu horario en formato `.ics` (Google Calendar / Apple Calendar) o comparte tu borrador mediante un enlace.
- **Privacidad total:** todos tus horarios y avances del pensum se guardan únicamente en el navegador (`localStorage`). No requiere inicio de sesión ni almacena datos personales.

## Desarrollo local y actualización de oferta SIGAA

```bash
npm install
npm run dev
```

Para actualizar el catálogo directamente desde la API pública de consulta de horarios de Banner 9 (`registro.upb.edu.co`):

```bash
npm run refresh-sigaa
npm run build
```

## Autor y Apoyo Voluntario

- **GitHub:** [@teheransmit](https://github.com/teheransmit)
- **Bre-B (Colombia · Nu, Nequi, Bancolombia, Daviplata, etc.):** Llave **`@STM159`**
- **PayPal:** [Donar con PayPal](https://www.paypal.com/donate/?business=santiagosmitttt%40gmail.com&no_recurring=0&item_name=Apoyo+Planificador+Horarios+Ing.+Civil+UPB&currency_code=USD)
