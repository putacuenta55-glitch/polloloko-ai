import { describe, expect, it } from "vitest";

import { buildWanVideoInput, extractVideoUrl, isGradioVideoUrl, WAN_VIDEO_SETTINGS } from "@/lib/gradio";

const image = new File(["image"], "avatar.webp", { type: "image/webp" });

describe("Wan /generate_video settings", () => {
  it("uses 6 inference steps", () => {
    expect(buildWanVideoInput(image, "Bailando").steps).toBe(6);
  });
  it("uses the requested negative prompt", () => {
    expect(buildWanVideoInput(image, "Bailando").negative_prompt).toBe("low quality, blurry, static");
  });
  it("generates 3.5 seconds", () => {
    expect(buildWanVideoInput(image, "Bailando").duration_seconds).toBe(3.5);
  });
  it("uses guidance scale 1", () => {
    expect(buildWanVideoInput(image, "Bailando").guidance_scale).toBe(1);
  });
  it("uses second guidance scale 1", () => {
    expect(buildWanVideoInput(image, "Bailando").guidance_scale_2).toBe(1);
  });
  it("uses seed 42", () => {
    expect(buildWanVideoInput(image, "Bailando").seed).toBe(42);
  });
  it("randomizes the seed", () => {
    expect(buildWanVideoInput(image, "Bailando").randomize_seed).toBe(true);
  });
  it("passes the uploaded image and prompt", () => {
    const input = buildWanVideoInput(image, "Bailando");
    expect(input.input_image).toBe(image);
    expect(input.prompt).toBe("Bailando");
    expect(Object.keys(input)).toHaveLength(Object.keys(WAN_VIDEO_SETTINGS).length + 2);
  });
});

describe("Gradio MP4 result", () => {
  it("extracts result.data[0].url", () => {
    const url = "https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/gradio_api/file=/tmp/video.mp4";
    expect(extractVideoUrl([{ url }])).toBe(url);
  });
  it("extracts result.data[0].video.url", () => {
    const url = "https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/gradio_api/file=/tmp/video.mp4";
    expect(extractVideoUrl([{ video: { url } }])).toBe(url);
  });
  it("rejects a response without an MP4 URL", () => {
    expect(extractVideoUrl([{ url: "https://example.com/not-video.txt" }])).toBeNull();
  });
  it("only proxies MP4 files from the requested Space", () => {
    expect(isGradioVideoUrl("https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/gradio_api/file=/tmp/video.mp4")).toBe(true);
    expect(isGradioVideoUrl("https://evil.com/video.mp4")).toBe(false);
    expect(isGradioVideoUrl("http://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/video.mp4")).toBe(false);
  });
});
