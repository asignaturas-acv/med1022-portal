// Configuración pública del portal (no contiene datos de estudiantes).
window.PORTAL_CONFIG = {
  iter: 300000,
  salt: "MED1022-2026|",
  // URL de la aplicación web de Google Apps Script que recibe las preguntas.
  // Si queda vacía, el recuadro de preguntas abre un correo dirigido al docente.
  endpoint: "https://script.google.com/macros/s/AKfycbz1a9MRC5ejBcxMdg41UBPxXkyGZIskYO8kC5Vu2dFEqk17Lcr2l_ka_TQ9eYeSX-Ca/exec",
  correo: "alejcuevas@gmail.com",
  // Conocimientos transversales de base: no se sortean.
  transversales: [
    "Validez diagnóstica: sensibilidad, especificidad, VPP y VPN",
    "Razones de verosimilitud (LR+ y LR−)",
    "Análisis crítico de estrategias diagnósticas",
    "Rol del laboratorio en el diagnóstico",
    "Proceso preanalítico: toma, manejo y envío de muestras",
    "Protección radiológica"
  ],
  // Temas disciplinares: entre estos se sortean 5.
  temas: [
    "Hematología y metabolismo del hierro",
    "Inmunohematología y medicina transfusional",
    "Evaluación inmunológica en enfermedades reumatológicas",
    "Equilibrio ácido-base y gases en sangre",
    "Análisis de orina y urocultivo",
    "Diagnóstico de Helicobacter pylori",
    "Metabolismo de la glucosa y función pancreática endocrina",
    "Evaluación tiroidea y estudio de nódulos",
    "Eje suprarrenal",
    "Estudios hormonales del aparato reproductor",
    "Diagnóstico micológico",
    "Introducción a la imagenología y principios generales",
    "Aplicaciones básicas: mamografía, densitometría ósea y estudios con contraste",
    "Tomografía computada",
    "Medicina nuclear",
    "Resonancia magnética",
    "Ultrasonido",
    "Cardiovascular: ECG, test de esfuerzo, ecocardiograma y coronariografía"
  ]
};
