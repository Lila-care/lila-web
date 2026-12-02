/** Kept free of asset imports so Playwright specs can import it. */
/** Store links for the download section. */
export const STORE_LINKS = {
  // Temporal (KAN-174): cuando Lila esté en el App Store, cambiar por la URL de la ficha.
  testFlight: "https://testflight.apple.com/join/ypA9Shey",
  // Temporal: link de prueba interna de Play. Solo instala quien esté en la lista de testers;
  // cuando Lila salga en producción, cambiar por la ficha pública de Google Play.
  playStore: "https://play.google.com/apps/internaltest/4701737190006534139",
} as const;

export const SUPPORT_EMAIL = "contacto@lilacareapp.com";

/** Android access request: opens an email so we can add the person to the tester list. */
export const ANDROID_ACCESS_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
  "Quiero probar Lila en Android",
)}&body=${encodeURIComponent(
  "Hola, quiero ser parte de la prueba de Lila en Android.\n\nMi correo de Google Play es: ",
)}`;
