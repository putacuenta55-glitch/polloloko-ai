import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { checkAccessCode } from "./access.server";
import { ASPECT_RATIOS, PROMPT_MAX } from "./fal-models";

const codeSchema = z.string().min(1).max(200);

function isAllowedCode(code: string): boolean {
  return code === "PUBLIC" || code === "PRUEBA-GRATIS" || checkAccessCode(code);
}

export const verifyAccess = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string }) => z.object({ code: codeSchema }).parse(data))
  .handler(async ({ data }) => ({
    ok: isAllowedCode(data.code),
  }));

type Locked = { error: string; locked: true };
const LOCKED: Locked = { error: "Código de acceso caducado.", locked: true };

const HF_BASE = "https://lightricks-ltx-video-distilled.hf.space/gradio_api/call";
export const submitVideo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        code: codeSchema,
        model: z.enum(["wan", "luma", "seedance"]),
        prompt: z.string().trim().min(3).max(PROMPT_MAX),
        aspectRatio: z.enum(ASPECT_RATIOS as [string, ...string[]]),
        imageDataUrl: z.string().optional(),
        audioDataUrl: z.string().optional(),
      })
      .parse(data)
  )
  .handler(async ({ data }) => {
    if (!isAllowedCode(data.code)) return LOCKED;

    try {
      const res = await fetch(`${HF_BASE}/text_to_video`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: [
            data.prompt,
            "worst quality, blurry, jittery, distorted",
            512,
            768,
            97,
            30,
            42,
            true,
          ],
        }),
      });

      if (!res.ok) {
        return { error: "El servidor gratuito está ocupado ahora mismo. Inténtalo en 1 minuto." };
      }

      const json = (await res.json()) as { event_id?: string };
      if (!json.event_id) {
        return { error: "No se recibió respuesta del generador gratuito." };
      }

      return {
        requestId: json.event_id,
        statusUrl: `${HF_BASE}/text_to_video/${json.event_id}`,
        responseUrl: `${HF_BASE}/text_to_video/${json.event_id}`,
      };
    } catch {
      return { error: "Error de conexión con el servidor gratuito." };
    }
  });

export type VideoStatus =

  | { state: "queued"; position: number | null }
  | { state: "running" }
  | { state: "done"; videoUrl: string }
  | { state: "error"; message: string; locked?: true; noBalance?: true };

export const checkVideo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        code: codeSchema,
        statusUrl: z.string().url(),
        responseUrl: z.string().url(),
      })
      .parse(data)
  )
  .handler(async ({ data }): Promise<VideoStatus> => {
    if (!isAllowedCode(data.code)) {
      return { state: "error", message: LOCKED.error, locked: true };
    }

    try {
      const res = await fetch(data.statusUrl);
      if (!res.ok) return { state: "running" };

      const text = await res.text();
      if (text.includes("event: error")) {
        return { state: "error", message: "El servidor gratuito saturó su límite. Prueba de nuevo." };
      }

      const match = text.match(/https:\/\/[^"'\s]+\.mp4/);
      if (match && match[0]) {
        return { state: "done", videoUrl: match[0] };
      }

      return { state: "running" };
    } catch {
      return { state: "running" };
    }
  });
