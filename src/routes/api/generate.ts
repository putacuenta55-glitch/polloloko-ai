import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/generate")({
  server: { handlers: { POST: async ({ request }) => {
    const { handleVideoGeneration } = await import("@/lib/video-generation.server");
    return handleVideoGeneration(request);
  } } },
});
