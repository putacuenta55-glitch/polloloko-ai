import { afterEach, describe, expect, it, vi } from "vitest";

const { predict } = vi.hoisted(() => ({ predict: vi.fn() }));

vi.mock("@gradio/client", () => ({
  Client: { connect: vi.fn(async () => ({ predict })) },
  handle_file: (file: File) => file,
}));

import { requestWanVideo } from "@/lib/gradio.server";

const videoUrl = "https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/gradio_api/file=/tmp/video.mp4";
const image = new File(["image"], "avatar.webp", { type: "image/webp" });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("Readable generated video", () => {
  it("returns success only when the generated MP4 is available", async () => {
    predict.mockResolvedValue({ data: [{ url: videoUrl }] });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("video", { status: 200 })));
    await expect(requestWanVideo(image, "Bailando")).resolves.toBe(videoUrl);
  });

  it("rejects a Space output denied by Hugging Face instead of reporting success", async () => {
    predict.mockResolvedValue({ data: [{ video: { url: videoUrl } }] });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("File not allowed", { status: 403 })));
    await expect(requestWanVideo(image, "Bailando")).rejects.toThrow("403");
  });
});