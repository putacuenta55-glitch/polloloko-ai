export const WAN_SPACE = "multimodalart/wan2-1-fast";
export const WAN_ENDPOINT = "/generate_video";
export const WAN_SPACE_HOST = "multimodalart-wan2-1-fast.hf.space";

export const WAN_VIDEO_SETTINGS = {
  height: 512,
  width: 896,
  negative_prompt: "low quality, blurry, static",
  duration_seconds: 3.4,
  guidance_scale: 1,
  steps: 4,
  seed: 42,
  randomize_seed: true,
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

/** Reads both response shapes returned by the Space: data[0].url and data[0].video.url. */
export function extractVideoUrl(data: unknown): string | null {
  if (!Array.isArray(data)) return null;
  const rawUrl = fileUrl(data[0]);
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    return url.protocol === "https:" && url.pathname.toLowerCase().includes(".mp4") ? rawUrl : null;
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
