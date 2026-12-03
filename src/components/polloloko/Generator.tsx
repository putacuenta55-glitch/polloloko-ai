import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, CreditCard, Download, ImagePlus, Loader2, Mic, Music, PlayCircle, RotateCcw, Sparkles, Trash2, UserPlus, X } from "lucide-react";
import mascot from "@/assets/polloloko-mascot.webp";
import { Button } from "@/components/ui/button";
import { ASPECT_RATIOS, PROMPT_MAX, type AspectRatio, type ModelId } from "@/lib/fal-models";
import { checkVideo, submitVideo } from "@/lib/video.functions";
import { cn } from "@/lib/utils";

const STRIPE_PLANS = [
  { id: "single", title: "1 vídeo IA en HD", price: "1,99 €", subtitle: "Pago único · Sin marca de agua", url: "https://stripe.com", popular: false },
  { id: "pack_loko", title: "Pack Loko (5 vídeos)", price: "8,50 €", subtitle: "5 vídeos + Avatar IA + 4K", url: "https://stripe.com", popular: true },
  { id: "pro", title: "Pase Mensual Pro", price: "24,99 €/mes", subtitle: "Vídeos ilimitados estándar + 60 HD", url: "https://stripe.com", popular: false },
  { id: "full", title: "Full Equip Ilimitado", price: "49,99 €/mes", subtitle: "Acceso total 4K + Avatar + prioridad", url: "https://stripe.com", popular: false },
];
const DEMO_VIDEO_URL = "/VID_20261126_193439.mp4";
const TEMPLATES = [
  { label: "🕺 Baile viral", prompt: "Bailando reggaetón con gafas de sol bajo luces de neón, cámara fluida" },
  { label: "🐔 Mascota ejecutiva", prompt: "Vestido con traje de ejecutivo dando una charla motivacional en oficina moderna" },
  { label: "🏄 Surf extremo", prompt: "Surfeando una ola gigante al atardecer con un tiburón con gafas de sol" },
  { label: "🎉 Felicitación loka", prompt: "Fiesta épica con confeti dorado, fuegos artificiales y música celebrando" },
];
const STYLES = [
  { id: "Realista", label: "🎬 Realista", suffix: "estilo cinematográfico ultrarrealista 4K" },
  { id: "Pixar 3D", label: "🧸 3D Pixar", suffix: "estilo animación 3D Pixar, colores vibrantes" },
  { id: "Anime", label: "🌸 Anime", suffix: "estilo anime japonés moderno, iluminación dramática" },
  { id: "Neón", label: "⚡ Neón", suffix: "estética cyberpunk con luces de neón doradas" },
];
type Phase = "idle" | "submitting" | "polling" | "done" | "error";
const toDataUrl = (f: File): Promise<string> => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("Error")); r.readAsDataURL(f); });

export function Generator() {
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
  const [model] = useState<ModelId>("wan");
  const [credits, setCredits] = useState(0);
  const [isPro, setIsPro] = useState(false);
  const [style, setStyle] = useState(STYLES[0]);
  const [showExtra, setShowExtra] = useState(false);
  const [chickenCameo, setChickenCameo] = useState(false);
  const [chaos, setChaos] = useState(false);
  const [avatarName, setAvatarName] = useState("@Carlos_Loko");
  const [avatarMood, setAvatarMood] = useState("Divertido y enérgico");
  const [avatarTraits, setAvatarTraits] = useState("persona carismática con estilo moderno");
  const [avatarPhoto, setAvatarPhoto] = useState<string | null>(null);
  const [avatarVoice, setAvatarVoice] = useState<string | null>(null);
  const [openAvatar, setOpenAvatar] = useState(false);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [imgName, setImgName] = useState<string | null>(null);
  const [audUrl, setAudUrl] = useState<string | null>(null);
  const [audName, setAudName] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      let c = Number(localStorage.getItem("polloloko:credits") || "0");
      let p = localStorage.getItem("polloloko:pro") === "true";
      const params = new URLSearchParams(window.location.search);
      if (params.get("pagado") === "true") {
        if (params.get("pro") === "true") { p = true; localStorage.setItem("polloloko:pro", "true"); }
        else if (params.get("pack") === "true") { c += 5; localStorage.setItem("polloloko:credits", String(c)); }
        else { c += 1; localStorage.setItem("polloloko:credits", String(c)); }
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      setCredits(c); setIsPro(p);
      const saved = localStorage.getItem("polloloko:avatar_data");
      if (saved) { const d = JSON.parse(saved); if (d.name) setAvatarName(d.name); if (d.mood) setAvatarMood(d.mood); if (d.traits) setAvatarTraits(d.traits); if (d.photo) setAvatarPhoto(d.photo); }
      const last = localStorage.getItem("polloloko:last_video");
      if (last) { setVideoUrl(last); setPhase("done"); }
    } catch {}
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const runFreeDemo = () => { setError(null); setIsDemo(true); setPhase("submitting"); timerRef.current = window.setTimeout(() => { setVideoUrl(DEMO_VIDEO_URL); setPhase("done"); }, 3500); };

  const generate = async () => {
    if (!prompt.trim() && !imgUrl && !avatarPhoto) { setError("Escribe una descripción, sube una foto o activa tu avatar."); return; }
    if (!isPro && credits <= 0) { runFreeDemo(); return; }
    const usesAvatar = prompt.toLowerCase().includes(avatarName.toLowerCase());
    const fullPrompt = `${usesAvatar ? `Protagonizado por ${avatarTraits}, actitud ${avatarMood.toLowerCase()}. ` : ""}${prompt.trim()}. ${style.suffix}.${chaos ? " Energía explosiva y giro cómico inesperado." : ""}${chickenCameo ? " Con cameo divertido de un pollo loco con gafas de sol." : ""}`.slice(0, PROMPT_MAX);
    setPhase("submitting"); setError(null); setIsDemo(false);
    try {
      const res: any = await submitVideo({ data: { prompt: fullPrompt, aspectRatio, model, code: isPro ? "PRO" : "PAGADO", imageUrl: (imgUrl || (usesAvatar ? avatarPhoto : null)) ?? undefined, audioUrl: (audUrl || (usesAvatar ? avatarVoice : null)) ?? undefined } });
      const direct = res?.videoUrl ?? res?.url;
      const reqId = res?.requestId ?? res?.id;
      const consumeCredit = () => { if (!isPro && credits > 0) { const next = credits - 1; setCredits(next); localStorage.setItem("polloloko:credits", String(next)); } };
      if (direct) { consumeCredit(); setVideoUrl(direct); setPhase("done"); localStorage.setItem("polloloko:last_video", direct); return; }
      if (!reqId) throw new Error("No se recibió ID de vídeo. Revisa la variable FAL_KEY en Vercel.");
      setPhase("polling");
      const start = Date.now();
      const poll = async () => {
        if (Date.now() - start > 180_000) { setPhase("error"); setError("Tiempo agotado. Inténtalo de nuevo."); return; }
        const st: any = await checkVideo({ data: { requestId: reqId, model } });
        const ready = st?.videoUrl ?? st?.url;
        if (ready || st?.status === "COMPLETED") { consumeCredit(); if (ready) { setVideoUrl(ready); localStorage.setItem("polloloko:last_video", ready); } setPhase("done"); return; }
        if (st?.status === "FAILED" || st?.status === "ERROR") { setPhase("error"); setError("Error al generar el vídeo."); return; }
        timerRef.current = window.setTimeout(poll, 2500);
      };
      poll();
    } catch (e: any) { setPhase("error"); setError(e?.message || "Error al conectar con la IA."); }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-500/25 bg-zinc-950 px-5 py-4 shadow-xl">
        <div className="flex items-center gap-3">
          <img src={mascot} alt="Polloloko" className="h-11 w-11 rounded-2xl border border-amber-400/40 object-cover" />
          <div><h1 className="text-2xl font-black text-amber-400">polloloko</h1><p className="text-xs text-zinc-400">{isPro ? "✨ Plan Pro Ilimitado Activo" : credits > 0 ? `🎟️ Tienes ${credits} vídeo(s)` : "Texto, foto, voz y tu Avatar IA"}</p></div>
        </div>
        <Button type="button" onClick={runFreeDemo} className="rounded-full bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-zinc-950 shadow-lg hover:bg-amber-300"><PlayCircle className="mr-1.5 h-4 w-4" /> Probar Demo Gratis</Button>
      </header>
      {phase !== "idle" && phase !== "error" && (
        <section className="rounded-3xl border border-amber-400/30 bg-zinc-950 p-5 shadow-2xl">
          {phase === "submitting" || phase === "polling" ? (<div className="flex flex-col items-center gap-3 py-10 text-center"><Loader2 className="h-9 w-9 animate-spin text-amber-400" /><p className="font-bold text-amber-300">{isDemo ? "Cargando vista previa gratuita..." : "Creando tu vídeo en HD..."}</p></div>) : videoUrl ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-400"><CheckCircle2 className="h-4 w-4" /> {isDemo ? "Vista Previa Gratuita" : "¡Vídeo Listo!"}</span><Button variant="ghost" size="sm" onClick={() => { setPhase("idle"); setVideoUrl(null); }} className="text-xs text-zinc-400"><RotateCcw className="mr-1 h-3.5 w-3.5" /> Nuevo</Button></div>
              <video src={videoUrl} controls autoPlay loop playsInline className="mx-auto max-h-[400px] w-full rounded-2xl bg-black" />
              
