import { Client, handle_file } from "@gradio/client";

import {
  buildWanVideoInput,
  extractVideoUrl,
  isGradioVideoUrl,
  WAN_ENDPOINT,
  WAN_SPACE,
} from "./gradio";

export async function requestWanVideo(inputImage: File, prompt: string): Promise<string> {
  const client = await Client.connect(WAN_SPACE);
  const result = await client.predict<unknown>(WAN_ENDPOINT, {
    ...buildWanVideoInput(inputImage, prompt),
    input_image: handle_file(inputImage),
  });
  const videoUrl = extractVideoUrl(result.data);

  if (!videoUrl || !isGradioVideoUrl(videoUrl)) {
    throw new Error("El Space no devolvió una URL MP4 válida.");
  }

  // A completed prediction can still reference an inaccessible Space output.
  // Do not report success (or consume the visitor's credit) until it is readable.
  const videoResponse = await fetch(videoUrl);
  await videoResponse.body?.cancel();
  if (!videoResponse.ok) {
    throw new Error(`El Space no permite descargar el MP4 generado (${videoResponse.status}).`);
  }
  return videoUrl;
}
