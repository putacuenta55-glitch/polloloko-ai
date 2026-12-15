import { Buffer } from "node:buffer";
import { hfErrorMessage } from "./video-trial";
import { WAN_SPACE_HOST, WAN_ENDPOINT, WAN_VIDEO_SETTINGS, extractVideoUrl } from "./gradio";

export async function requestHfVideo(image: File, prompt: string): Promise<Response> {
  const token = process.env["HF_TOKEN"];
  const authHeader: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  const baseUrl = `https://${WAN_SPACE_HOST}/gradio_api`;

  // 1. Subir la imagen al Space gratuito
  const form = new FormData();
  form.append("files", image, image.name || "input.png");
  const uploadRes = await fetch(`${baseUrl}/upload`, {
    method: "POST",
    headers: authHeader,
    body: form,
    signal: AbortSignal.timeout(30_000),
  });
  if (!uploadRes.ok) throw new Error(hfErrorMessage(uploadRes.status));
  const uploaded = await uploadRes.json();
  const filePath = Array.isArray(uploaded) ? uploaded[0] : null;
  if (!filePath) throw new Error("No se pudo subir la imagen al servidor gratuito.");

  // 2. Iniciar la generación del vídeo en la cola de Gradio
  const callRes = await fetch(`${baseUrl}/call${WAN_ENDPOINT}`, {
    method: "POST",
    headers: { ...authHeader, "Content-Type": "application/json" },
    body: JSON.stringify({
      data: [
        { path: filePath, meta: { _type: "gradio.FileData" } },
        { path: filePath, meta: { _type: "gradio.FileData" } },
        prompt,
        WAN_VIDEO_SETTINGS.negative_prompt,
        WAN_VIDEO_SETTINGS.steps,
        WAN_VIDEO_SETTINGS.duration_seconds,
        WAN_VIDEO_SETTINGS.guidance_scale,
        WAN_VIDEO_SETTINGS.guidance_scale_2,
        WAN_VIDEO_SETTINGS.seed,
        WAN_VIDEO_SETTINGS.randomize_seed,
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!callRes.ok) throw new Error(hfErrorMessage(callRes.status));
  const { event_id } = await callRes.json();
  if (!event_id) throw new Error("El servidor gratuito no inició la generación.");

  // 3. Esperar el resultado del vídeo MP4
  const streamRes = await fetch(`${baseUrl}/call${WAN_ENDPOINT}/${event_id}`, {
    headers: authHeader,
    signal: AbortSignal.timeout(120_000),
  });
  if (!streamRes.ok) throw new Error(hfErrorMessage(streamRes.status));
  const text = await streamRes.text();
  const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
  if (!dataLine) throw new Error("El servidor gratuito tardó demasiado o está saturado. Inténtalo en 1 minuto.");

  const parsed = JSON.parse(dataLine.slice(5).trim());
  const videoUrl = extractVideoUrl(parsed);
  if (!videoUrl) throw new Error("No se recibió un vídeo MP4 válido. Tu prueba gratuita sigue disponible.");

  // 4. Descargar y devolver el vídeo MP4
  const videoRes = await fetch(videoUrl, { headers: authHeader, signal: AbortSignal.timeout(60_000) });
  if (!videoRes.ok || !videoRes.body) throw new Error("Error al descargar el vídeo generado.");
  return videoRes;
}
