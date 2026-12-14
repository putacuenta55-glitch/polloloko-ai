export const WAN_SPACE = "hf-Asdqqq/wan2-2-i2v-v3";
export const WAN_ENDPOINT = "/generate_video";
export const WAN_SPACE_HOST = "hf-asdqqq-wan2-2-i2v-v3.hf.space";

export const WAN_VIDEO_SETTINGS = {
  last_image: null,
  steps: 6,
  negative_prompt: "low quality, blurry, static, distorted",
  duration_seconds: 3.5,
  guidance_scale: 1,
  guidance_scale_2: 1,
  seed: 42,
  randomize_seed: true,
  quality: 6,
  scheduler: "UniPCMultistep",
  flow_shift: 3,
  frame_multiplier: "16",
  safe_mode: true,
  lora_groups: [],
  video_component: true,
} as const;

export function buildWanVideoInput(inputImage: File, prompt: string) {
  return {
    input_image: inputImage,
    prompt,
    ...WAN_VIDEO_SETTINGS,
  };
}

function fileUrl(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as { url?: unknown; video?: unknown };
  if (typeof candidate.url === "string") return candidate.url;
  if (candidate.video && typeof candidate.video === "object") {
    const nestedUrl = (candidate.video as { url?: unknown }).url;
    if (typeof nestedUrl === "string") return nestedUrl;
  }
  return null;
}

export function extractVideoUrl(data: unknown): string | null {
  if (!Array.isArray(data)) return null;
  const rawUrl = fileUrl(data[1]) ?? fileUrl(data[0]);
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    return url.protocol === "https:" && url.pathname.toLowerCase().includes(".mp4")
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function isGradioVideoUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return (
      url.protocol === "https:" &&
      url.hostname === WAN_SPACE_HOST &&
      url.pathname.toLowerCase().includes(".mp4")
    );
  } catch {
    return false;
  }
}
