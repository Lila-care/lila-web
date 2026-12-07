import { SUPPORT_EMAIL } from "../storeLinks";

/** Where "Volver", "Volver al inicio" and the TestFlight link lead. */
export const DOWNLOAD_SECTION_HREF = "/#descargar";

export const ANDROID_INVITE_PATH = "/android";

export const ANDROID_NOTE =
  "En Android, Lila está en prueba cerrada. Déjanos tus datos y te enviamos la invitación.";

export const ANDROID_BUTTON = {
  top: "Pruébala en Android",
  bottom: "Pide tu invitación",
  label: "Pruébala en Android, pide tu invitación",
} as const;

export const INVITE_COPY = {
  title: "Pide tu invitación para Android",
  intro:
    "Lila está en prueba cerrada en Google Play. Déjanos tus datos y te enviamos la invitación para instalarla.",
  back: "Volver",
  close: "Cerrar",
  submit: "Pedir mi invitación",
  testFlightLead: "¿Tienes iPhone?",
  testFlightLink: "Instálala con TestFlight",
  privacyLink: "Política de Privacidad",
  consentStart: "Acepto la",
  consentEnd:
    "y que Lila use mis datos para enviarme la invitación y contactarme sobre ella.",
  fields: {
    name: { label: "¿Cómo te llamas?", placeholder: "Tu nombre" },
    email: {
      label: "Correo de tu cuenta de Google",
      placeholder: "tucorreo@gmail.com",
      help: "Usa el mismo correo con el que entras a Google Play. Si es otro, la invitación no te va a funcionar.",
    },
    phone: {
      label: "Celular",
      prefix: "+57",
      placeholder: "300 123 4567",
      help: "Solo lo usamos para contactarte sobre tu invitación.",
    },
  },
  errors: {
    name: "Escribe tu nombre.",
    email: "Revisa tu correo. Debe verse así: nombre@gmail.com",
    phone: "Escribe tu número de 10 dígitos.",
    consent: "Necesitamos tu autorización para enviarte la invitación.",
    network: "No pudimos enviar tus datos. Intenta de nuevo.",
    duplicate: `Ya pediste tu invitación con este correo. Si no te ha llegado, revisa tu carpeta de spam o escríbenos a ${SUPPORT_EMAIL}.`,
  },
} as const;

export const CONFIRMATION_COPY = {
  title: (name: string) => `¡Listo, ${name}!`,
  body: (email: string) =>
    `Te enviaremos la invitación a ${email} en cuanto esté lista.`,
  nextTitle: "Qué sigue",
  steps: [
    "Te llega un correo con el enlace de la prueba.",
    "Ábrelo en tu celular y acepta la invitación con tu cuenta de Google.",
    "Instala Lila desde Google Play.",
  ],
  spam: `Si no te llega, revisa tu carpeta de spam o escríbenos a ${SUPPORT_EMAIL}.`,
  home: "Volver al inicio",
} as const;
