import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { reserve, finish, state, identity, provider } = vi.hoisted(() => ({ reserve: vi.fn(), finish: vi.fn(), state: vi.fn(), identity: vi.fn(), provider: vi.fn() }));
vi.mock("@/lib/video-trial.server", () => ({ reserveTrial: reserve, finishTrial: finish, getTrialState: state, trialClientHash: identity }));
vi.mock("@/lib/huggingface.server", () => ({ requestHfVideo: provider }));
import { handleVideoGeneration } from "@/lib/video-generation.server";
import { canGenerateFreeVideo, hfErrorMessage, TRIAL_WAIT_MESSAGE } from "@/lib/video-trial";
function request() {
  const form = new FormData();
  form.set("code", "PUBLIC"); form.set("prompt", "Bailando");
  form.set("input_image", new File(["image"], "image.webp", { type: "image/webp" }));
  return new Request("https://polloloko.test/api/generate", { method: "POST", headers: { Origin: "https://polloloko.test" }, body: form });
}
beforeEach(() => {
  identity.mockResolvedValue("client"); reserve.mockResolvedValue("job"); finish.mockResolvedValue(undefined); state.mockResolvedValue("available");
});
afterEach(() => vi.resetAllMocks());
describe("one free video", () => {
  it("counts only a completely received MP4 and passes image and prompt", async () => {
    provider.mockResolvedValue(new Response(new Uint8Array([0,0,0,12,102,116,121,112,105,115,111,109]), { headers: { "Content-Type": "video/mp4" } }));
    const response = await handleVideoGeneration(request());
    expect(finish).not.toHaveBeenCalledWith("client", "job", true);
    await response.arrayBuffer();
    expect(finish).toHaveBeenCalledWith("client", "job", true);
    expect(provider).toHaveBeenCalledWith(expect.any(File), "Bailando");
  });
  it("blocks a second free video on the server", async () => {
    reserve.mockResolvedValue(null); state.mockResolvedValue("completed");
    const response = await handleVideoGeneration(request());
    expect(response.status).toBe(409); expect((await response.json()).used).toBe(true);
    expect(provider).not.toHaveBeenCalled();
  });
  it("does not submit a duplicate while another generation is pending", async () => {
    reserve.mockResolvedValue(null); state.mockResolvedValue("pending");
    expect((await handleVideoGeneration(request())).status).toBe(409);
    expect(provider).not.toHaveBeenCalled();
  });
  it.each([503,429])("does not consume the trial on provider error %s", async status => {
    provider.mockRejectedValue(new Error(hfErrorMessage(status)));
    const response = await handleVideoGeneration(request());
    expect((await response.json()).error).toBe(TRIAL_WAIT_MESSAGE);
    expect(finish).toHaveBeenCalledWith("client", "job", false);
    expect(finish).not.toHaveBeenCalledWith("client", "job", true);
  });
  it("does not consume a truncated video", async () => {
    provider.mockResolvedValue(new Response(new Uint8Array([0,0,0,12,102,116,121,112,105,115,111,109]), { headers: { "Content-Type": "video/mp4", "Content-Length": "100" } }));
    const response = await handleVideoGeneration(request());
    await expect(response.arrayBuffer()).rejects.toThrow();
    expect(finish).toHaveBeenCalledWith("client", "job", false);
    expect(finish).not.toHaveBeenCalledWith("client", "job", true);
  });
  it("does not consume a non-MP4 payload", async () => {
    provider.mockResolvedValue(new Response("not a valid video", { headers: { "Content-Type": "video/mp4" } }));
    const response = await handleVideoGeneration(request());
    await expect(response.arrayBuffer()).rejects.toThrow();
    expect(finish).toHaveBeenCalledWith("client", "job", false);
  });
  it("rejects cross-origin callers before reserving a trial", async () => {
    const r = request(); r.headers.set("Origin", "https://other.test");
    expect((await handleVideoGeneration(r)).status).toBe(403); expect(reserve).not.toHaveBeenCalled();
  });
  it("disables generation after the free video or while busy", () => {
    expect(canGenerateFreeVideo("completed", false)).toBe(false);
    expect(canGenerateFreeVideo("pending", false)).toBe(false);
    expect(canGenerateFreeVideo("available", true)).toBe(false);
    expect(canGenerateFreeVideo("available", false)).toBe(true);
  });
});
