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
  return videoUrl;
}
