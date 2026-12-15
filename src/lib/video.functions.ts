import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { checkAccessCode } from "./access.server";

const codeSchema = z.string().min(1).max(200);

function isAllowedCode(code: string): boolean {
  return code === "PUBLIC" || code === "PRUEBA-GRATIS" || checkAccessCode(code);
}

export const verifyAccess = createServerFn({ method: "POST" })
  .inputValidator((data: { code: string }) => z.object({ code: codeSchema }).parse(data))
  .handler(async ({ data }) => ({ ok: isAllowedCode(data.code) }));

export const getFreeTrialStatus = createServerFn({ method: "POST" })
  .handler(async () => {
    const { trialClientHash, getTrialState } = await import("./video-trial.server");
    const state = await getTrialState(await trialClientHash());
    return { state };
  });
