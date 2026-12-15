export const TRIAL_USED_MESSAGE = "Ya has usado tu vídeo gratuito. La prueba está limitada a 1 vídeo por cliente.";
export const TRIAL_WAIT_MESSAGE = "Hugging Face está cargando el modelo o ha alcanzado su límite. Espera 1 minuto y vuelve a pulsar. Tu prueba no se ha gastado.";
export const TRIAL_STORAGE_KEY = "polloloko:free-video-used";
export type TrialState = "available" | "pending" | "completed";
export function canGenerateFreeVideo(state: TrialState, busy: boolean): boolean {
  return state === "available" && !busy;
}
export function hfErrorMessage(status: number): string {
  if (status === 503 || status === 429) return TRIAL_WAIT_MESSAGE;
  if (status === 401 || status === 403) return "Hugging Face ha rechazado el acceso. El propietario debe revisar HF_TOKEN y sus permisos de inferencia. Tu prueba no se ha gastado.";
  if (status === 400 || status === 404 || status === 422) return "El endpoint hf-inference no admite este modelo o estos parámetros. El propietario debe configurar un endpoint compatible. Tu prueba no se ha gastado.";
  return "No se pudo recibir el vídeo de Hugging Face. Espera 1 minuto y vuelve a intentarlo. Tu prueba no se ha gastado.";
}
