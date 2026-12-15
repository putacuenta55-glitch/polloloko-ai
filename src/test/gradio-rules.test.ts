import { describe, expect, it } from "vitest";
import { isGradioVideoUrl, WAN_SPACE_HOST } from "@/lib/gradio";
describe("legacy Space download allowlist", () => {
  it("allows MP4 only on the configured HTTPS host", () => {
    expect(isGradioVideoUrl(`https://${WAN_SPACE_HOST}/gradio_api/file=/tmp/video.mp4`)).toBe(true);
    expect(isGradioVideoUrl("https://evil.com/video.mp4")).toBe(false);
    expect(isGradioVideoUrl(`http://${WAN_SPACE_HOST}/video.mp4`)).toBe(false);
    expect(isGradioVideoUrl(`https://${WAN_SPACE_HOST}/file.txt`)).toBe(false);
  });
});
