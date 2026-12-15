import { getRequestHeader, useSession } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { TrialState } from "./video-trial";

/** Server-issued session; when the edge supplies an IP, clearing cookies cannot reset the trial. */
export async function trialClientHash(): Promise<string> {
  const secret = process.env["TRIAL_SESSION_SECRET"];
  if (!secret) throw new Error("No se pudo verificar la prueba gratuita.");
  const session = await useSession({
    password: secret,
    name: "polloloko-trial",
    maxAge: 60 * 60 * 24 * 365,
    cookie: { httpOnly: true, secure: true, sameSite: "none", path: "/" },
  });
  const edgeIp = getRequestHeader("cf-connecting-ip");
  const identity = edgeIp ? `ip:${edgeIp}` : `session:${session.id}`;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(identity));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function getTrialState(clientHash: string): Promise<TrialState> {
  const { data, error } = await supabaseAdmin.from("video_free_trials").select("state").eq("client_hash", clientHash).maybeSingle();
  if (error) throw new Error("No se pudo comprobar tu prueba gratuita.");
  if (data?.state === "completed") return "completed";
  if (data?.state === "pending") return "pending";
  return "available";
}
export async function reserveTrial(clientHash: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.rpc("reserve_video_trial", { p_client_hash: clientHash });
  if (error) throw new Error("No se pudo reservar la prueba gratuita.");
  return data?.[0]?.job_id ?? null;
}
export async function finishTrial(clientHash: string, jobId: string, success: boolean): Promise<void> {
  const { error } = await supabaseAdmin.from("video_free_trials").update({ state: success ? "completed" : "failed" }).eq("client_hash", clientHash).eq("job_id", jobId).eq("state", "pending");
  if (error) throw new Error("No se pudo guardar el estado de la prueba gratuita.");
}
