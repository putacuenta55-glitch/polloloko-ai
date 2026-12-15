import { Buffer } from "node:buffer";
import { hfErrorMessage } from "./video-trial";

export const HF_VIDEO_ENDPOINT = "https://router.huggingface.co/hf-inference/models/Wan-AI/Wan2.1-I2V-14B-480P";
export async function requestHfVideo(image: File, prompt: string): Promise<Response> {
  const token = process.env["HF_TOKEN"];
  if (!token) throw new Error("El propietario debe configurar HF_TOKEN para activar Hugging Face. Tu prueba no se ha gastado.");
  const response = await fetch(HF_VIDEO_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      inputs: Buffer.from(await image.arrayBuffer()).toString("base64"),
      parameters: { prompt, negative_prompt: "low quality, blurry, static", num_frames: 56, num_inference_steps: 6, guidance_scale: 1 },
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(hfErrorMessage(response.status));
  }
  if (!response.body || !response.headers.get("content-type")?.toLowerCase().startsWith("video/mp4")) {
    await response.body?.cancel();
    throw new Error("Hugging Face no devolvió un MP4 válido. Tu prueba no se ha gastado.");
  }
  return response;
}
