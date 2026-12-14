import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { checkAccessCode } from "./access.server";
import { PROMPT_MAX } from "./fal-models";

const codeSchema = z.string().min(1).max(200);

function isAllowedCode(code: string): boolean {
  return code === "PUBLIC" || code === "PRUEBA-GRATIS" || checkAccessCode(code);
}

export const verifyAccess = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string }) => z.object({ code: codeSchema }).parse(data))
  .handler(async ({ data }) => ({ ok: isAllowedCode(data.code) }));

export type GenerateVideoResult =
  | { ok: true; videoUrl: string }
  | { ok: false; error: string; locked?: true };

export const generateWanVideo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    if (!(data instanceof FormData)) throw new Error("Datos de generación no válidos.");
    return data;
  })
  .handler(async ({ data }): Promise<GenerateVideoResult> => {
    const code = String(data.get("code") ?? "");
    if (!isAllowedCode(code)) {
      return { ok: false, error: "Código de acceso caducado.", locked: true };
    }

    const prompt = String(data.get("prompt") ?? "").trim();
    const inputImage = data.get("input_image");
    if (prompt.length < 3 || prompt.length > PROMPT_MAX) {
      return { ok: false, error: "Escribe una descripción de entre 3 y 1500 caracteres." };
    }
    if (!(inputImage instanceof File) || !inputImage.type.startsWith("image/")) {
      return { ok: false, error: "Necesitas una imagen válida para generar el vídeo." };
    }
    if (inputImage.size > 10 * 1024 * 1024) {
      return { ok: false, error: "La imagen no puede superar los 10 MB." };
    }

    try {
      const { requestWanVideo } = await import("./gradio.server");
      const videoUrl = await requestWanVideo(inputImage, prompt);
      return { ok: true, videoUrl };
    } catch (error) {
      console.error("Error generating video with Hugging Face", error);
      return {
        ok: false,
        error: "El generador está ocupado o no ha podido crear el vídeo. No se ha gastado tu crédito; inténtalo de nuevo en unos minutos.",
      };
    }
  });
