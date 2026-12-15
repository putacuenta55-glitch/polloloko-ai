import { afterEach, describe, expect, it, vi } from "vitest";
import { requestHfVideo, HF_VIDEO_ENDPOINT } from "@/lib/huggingface.server";
const image = new File(["image"], "image.webp", { type: "image/webp" });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
describe("Hugging Face binary video", () => {
  it("sends base64 image with prompt and accepts binary MP4", async () => {
    vi.stubEnv("HF_TOKEN", "test-credential");
    const fetcher = vi.fn(async () => new Response("mp4", { headers: { "Content-Type": "video/mp4" } })); vi.stubGlobal("fetch", fetcher);
    const response = await requestHfVideo(image, "Bailando");
    const args = fetcher.mock.calls as unknown as [string, RequestInit][];
    expect(args[0]?.[0]).toBe(HF_VIDEO_ENDPOINT);
    const payload = JSON.parse(String(args[0]?.[1].body));
    expect(payload.inputs).toBe("aW1hZ2U="); expect(payload.parameters.prompt).toBe("Bailando");
    expect(payload.parameters.num_frames).toBe(56);
    expect(response.headers.get("content-type")).toBe("video/mp4");
  });
  it.each([503,429])("asks to wait one minute on %s", async status => {
    vi.stubEnv("HF_TOKEN", "test-credential"); vi.stubGlobal("fetch", vi.fn(async () => new Response("error", { status })));
    await expect(requestHfVideo(image, "Bailando")).rejects.toThrow("Espera 1 minuto");
  });
  it("rejects a success response that is not video", async () => {
    vi.stubEnv("HF_TOKEN", "test-credential"); vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "loading" })));
    await expect(requestHfVideo(image, "Bailando")).rejects.toThrow("MP4 válido");
  });
});
