import { getRequestHeader, useSession } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { TrialState } from "./video-trial";

const localTrials = new Map<string, { state: TrialState; jobId: string }>();

export async function trialClientHash(): Promise<string> {
  const secret = process.env["TRIAL_SESSION_SECRET"] || "polloloko-default-session-secret-key-2026-prod";
  const session = await useSession({
    password: secret,
    name: "polloloko-trial",
    maxAge: 60 * 60 * 24 * 365,
    cookie: { httpOnly: true, secure: true, sameSite: "none", path: "/" },
  });
  const edgeIp = getRequestHeader("cf-connecting-ip") || getRequestHeader("x-forwarded-for");
  const identity = edgeIp ? `ip:${edgeIp}` : `session:${session.id}`;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(identity));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function getTrialState(clientHash: string): Promise<TrialState> {
  try {
    const { data, error } = await supabaseAdmin.from("video_free_trials").select("state").eq("client_hash", clientHash).maybeSingle();
    if (!error) {
      if (data?.state === "completed") return "completed";
      if (data?.state === "pending") return "pending";
      return "available";
    }
  } catch {}
  return localTrials.get(clientHash)?.state ?? "available";
}

export async function reserveTrial(clientHash: string): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin.rpc("reserve_video_trial", { p_client_hash: clientHash });
    if (!error) return data?.[0]?.job_id ?? null;
  } catch {}
  const current = localTrials.get(clientHash);
  if (current?.state === "completed" || current?.state === "pending") return null;
  const jobId = crypto.randomUUID();
  localTrials.set(clientHash, { state: "pending", jobId });
  return jobId;
}

export async function finishTrial(clientHash: string, jobId: string, success: boolean): Promise<void> {
  try {
    const { error } = await supabaseAdmin.from("video_free_trials").update({ state: success ? "completed" : "available" }).eq("client_hash", clientHash).eq("job_id", jobId);
    if (!error) return;
  } catch {}
  if (success) {
    localTrials.set(clientHash, { state: "completed", jobId });
  } else {
    localTrials.delete(clientHash);
  }
}
