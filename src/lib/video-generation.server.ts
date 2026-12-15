import { z } from "zod";
import { checkAccessCode } from "./access.server";
import { requestHfVideo } from "./huggingface.server";
import { finishTrial, getTrialState, reserveTrial, trialClientHash } from "./video-trial.server";
import { TRIAL_USED_MESSAGE } from "./video-trial";

const inputSchema = z.object({
  code: z.string().min(1).max(200),
  prompt: z.string().trim().min(3).max(1500),
  image: z.instanceof(File).refine(f => ["image/jpeg", "image/png", "image/webp"].includes(f.type) && f.size > 0 && f.size <= 10 * 1024 * 1024, "Sube una imagen JPG, PNG o WEBP de hasta 10 MB."),
});

export async function handleVideoGeneration(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return Response.json({ error: "Solicitud no permitida." }, { status: 403 });
  let clientHash: string | undefined;
  let jobId: string | null = null;
  try {
    const form = await request.formData();
    const parsed = inputSchema.safeParse({ code: form.get("code"), prompt: form.get("prompt"), image: form.get("input_image") });
    if (!parsed.success) return Response.json({ error: "Escribe una descripción de entre 3 y 1500 caracteres y sube una imagen JPG, PNG o WEBP de hasta 10 MB." }, { status: 400 });
    const { code, prompt, image } = parsed.data;
    if (code !== "PUBLIC" && code !== "PRUEBA-GRATIS" && !checkAccessCode(code)) return Response.json({ error: "Código de acceso caducado.", locked: true }, { status: 403 });
    clientHash = await trialClientHash();
    jobId = await reserveTrial(clientHash);
    if (!jobId) {
      const state = await getTrialState(clientHash);
      return Response.json({ error: state === "completed" ? TRIAL_USED_MESSAGE : "Tu vídeo ya se está generando. Espera a que termine.", used: state === "completed" }, { status: 409 });
    }
    const upstream = await requestHfVideo(image, prompt);
    const reader = upstream.body!.getReader();
    const hash = clientHash;
    const job = jobId;
    let received = 0;
    let header = new Uint8Array(0);
    let validMp4 = false;
    // Pull-through streaming: never buffer a complete video in the server's memory.
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const { done, value } = await reader.read();
          if (done) {
            if (!validMp4 || received < 12) throw new Error("Vídeo incompleto.");
            const expected = Number(upstream.headers.get("content-length") || 0);
            if (expected > 0 && expected !== received) throw new Error("Vídeo incompleto.");
            await finishTrial(hash, job, true);
            controller.close();
            return;
          }
          received += value.byteLength;
          if (received > 50 * 1024 * 1024) throw new Error("El vídeo supera el tamaño permitido.");
          if (!validMp4) {
            const next = new Uint8Array(header.byteLength + value.byteLength);
            next.set(header); next.set(value, header.byteLength);
            header = next;
            if (header.byteLength < 12) return;
            if (new TextDecoder().decode(header.subarray(4, 8)) !== "ftyp") throw new Error("MP4 no válido.");
            validMp4 = true;
            controller.enqueue(header);
            header = new Uint8Array(0);
          } else controller.enqueue(value);
        } catch {
          await reader.cancel().catch(() => undefined);
          await finishTrial(hash, job, false).catch(() => undefined);
          controller.error(new Error("No se pudo recibir el vídeo completo. Tu prueba no se ha gastado."));
        }
      },
      async cancel() {
        await reader.cancel();
        await finishTrial(hash, job, false);
      },
    });
    return new Response(body, { headers: { "Content-Type": "video/mp4", "Content-Disposition": 'attachment; filename="polloloko.mp4"', "Cache-Control": "no-store" } });
  } catch (error) {
    if (clientHash && jobId) await finishTrial(clientHash, jobId, false).catch(() => undefined);
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo generar el vídeo. Espera 1 minuto y vuelve a intentarlo." }, { status: 502 });
  }
}
