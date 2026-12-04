import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, CreditCard, ImagePlus, Loader2, Mail, Mic, Music, PlayCircle, RotateCcw, Sparkles, Trash2, UserPlus, X } from "lucide-react";
import mascot from "@/assets/polloloko-mascot.webp";
import { Button } from "@/components/ui/button";
import { ASPECT_RATIOS, PROMPT_MAX, type AspectRatio } from "@/lib/fal-models";
import { cn } from "@/lib/utils";

const TU_EMAIL = "pollitoolot2@gmail.com";

const DEMO_VIDEO_URL = "/VID_20261126_193439.mp4";
const STRIPE_PLANS = [
  {
    id: "single",
    title: "1 vídeo IA en HD",
    price: "1,99 €",
    subtitle: "Pago único · Sin marca de agua",
    url: "https://stripe.com",
  },
  {
    id: "pack_loko",
    title: "Pack Loko (5 vídeos)",
    price: "8,50 €",
    subtitle: "5 vídeos + Avatar IA + 4K",
    url: "https://stripe.com",
    popular: true,
  },
  {
    id: "pro",
    title: "Pase Mensual Pro",
    price: "24,99 €/mes",
    subtitle: "Vídeos ilimitados estándar + 60 HD",
    url: "https://stripe.com",
  },
  {
    id: "full",
    title: "Full Equip Ilimitado",
    price: "49,99 €/mes",
    subtitle: "Acceso total 4K + Avatar + prioridad",
    url: "https://stripe.com",
  },
];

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
type Phase = "idle" | "submitting" | "done" | "error";
const toDataUrl = (f: File): Promise<string> => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("Error")); r.readAsDataURL(f); });

export function Generator() {
  const [prompt, setPrompt] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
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
    } catch {}
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const runFreeDemo = () => {
    setError(null);
    setIsDemo(true);
    setPhase("submitting");
    timerRef.current = window.setTimeout(() => {
      setVideoUrl(DEMO_VIDEO_URL);
      setPhase("done");
    }, 2500);
  };

  const generate = async () => {
    if (!prompt.trim() && !imgUrl && !avatarPhoto) {
      setError("Escribe una descripción, sube una foto o activa tu avatar.");
      return;
    }
    if (!isPro && credits <= 0) {
      setError("Elige uno de los planes de Stripe abajo para activar tu generación en HD (o pulsa 'Probar Demo Gratis').");
      return;
    }
    if (!clientContact.trim()) {
      setError("Escribe tu Email o WhatsApp para enviarte el vídeo terminado.");
      return;
    }

    const usesAvatar = prompt.toLowerCase().includes(avatarName.toLowerCase());
    const fullPrompt = `${usesAvatar ? `Protagonizado por ${avatarTraits}, actitud ${avatarMood.toLowerCase()}. ` : ""}${prompt.trim()}. ${style.suffix}.${chaos ? " Energía explosiva y giro cómico inesperado." : ""}${chickenCameo ? " Con cameo divertido de un pollo loco con gafas de sol." : ""}`.slice(0, PROMPT_MAX);

    setPhase("submitting");
    setError(null);
    setIsDemo(false);

    if (!isPro && credits > 0) {
      const next = credits - 1;
      setCredits(next);
      localStorage.setItem("polloloko:credits", String(next));
    }

    const subject = encodeURIComponent(`Nuevo Pedido Polloloko - ${clientContact}`);
    const body = encodeURIComponent(
      `¡Nuevo pedido de vídeo IA!\n\n` +
      `Cliente (Email/WhatsApp): ${clientContact}\n` +
      `Plan: ${isPro ? "PRO / Ilimitado" : "Crédito Pagado"}\n` +
      `Formato: ${aspectRatio}\n` +
      `Estilo: ${style.label}\n` +
      `Prompt completo:\n${fullPrompt}\n\n` +
      `Archivos adjuntos en web: ${imgName ? `Foto (${imgName})` : "Sin foto"} | ${audName ? `Audio (${audName})` : "Sin audio"}`
    );

    window.location.href = `mailto:${TU_EMAIL}?subject=${subject}&body=${body}`;
    setPhase("done");
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-500/25 bg-zinc-950 px-5 py-4 shadow-xl">
        <div className="flex items-center gap-3">
          <img src={mascot} alt="Polloloko" className="h-11 w-11 rounded-2xl border border-amber-400/40 object-cover" />
          <div>
            <h1 className="text-2xl font-black text-amber-400">polloloko</h1>
            <p className="text-xs text-zinc-400">{isPro ? "✨ Plan Pro Ilimitado Activo" : credits > 0 ? `🎟️ Tienes ${credits} vídeo(s) pagado(s)` : "Texto, foto, voz y tu Avatar IA"}</p>
          </div>
        </div>
        <Button type="button" onClick={runFreeDemo} className="rounded-full bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-zinc-950 shadow-lg hover:bg-amber-300">
          <PlayCircle className="mr-1.5 h-4 w-4" /> Probar Demo Gratis
        </Button>
      </header>

      {phase !== "idle" && phase !== "error" && (
        <section className="rounded-3xl border border-amber-400/30 bg-zinc-950 p-5 shadow-2xl">
          {phase === "submitting" ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-amber-400" />
              <p className="font-bold text-amber-300">{isDemo ? "Cargando vista previa gratuita..." : "Procesando tu pedido..."}</p>
            </div>
          ) : isDemo && videoUrl ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-400"><CheckCircle2 className="h-4 w-4" /> Vista Previa Gratuita</span>
                <Button variant="ghost" size="sm" onClick={() => { setPhase("idle"); setVideoUrl(null); }} className="text-xs text-zinc-400"><RotateCcw className="mr-1 h-3.5 w-3.5" /> Nuevo</Button>
              </div>
              <video src={videoUrl} controls autoPlay loop playsInline className="mx-auto max-h-[400px] w-full rounded-2xl bg-black" />
              <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-center text-xs text-amber-200">
                Demo gratuita. Para generar tu vídeo personalizado en HD sin marca de agua, elige un plan abajo desde <strong>1,99 €</strong>.
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-400" />
              <h2 className="text-lg font-black text-white">¡Pedido de Vídeo Recibido!</h2>
              <p className="max-w-md text-xs text-zinc-300">
                Estamos creando tu vídeo con IA en alta definición. Te lo enviaremos a <strong>{clientContact}</strong> en menos de 2 horas.
                
import { CheckCircle2, ChevronDown, CreditCard, ImagePlus, Loader2, Mail, Mic, Music, PlayCircle, RotateCcw, Sparkles, Trash2, UserPlus, X } from "lucide-react";
import mascot from "@/assets/polloloko-mascot.webp";
import { Button } from "@/components/ui/button";
import { ASPECT_RATIOS, PROMPT_MAX, type AspectRatio } from "@/lib/fal-models";
import { cn } from "@/lib/utils";

// 👇 PON AQUÍ TU CORREO REAL PARA RECIBIR LOS PEDIDOS DE TUS CLIENTES:
const TU_EMAIL = "pollitoolot2@gmail.com";

const DEMO_VIDEO_URL = "/VID_20261126_193439.mp4";
const STRIPE_PLANS = [
  {
    id: "single",
    title: "1 vídeo IA en HD",
    price: "1,99 €",
    subtitle: "Pago único · Sin marca de agua",
    url: "https://stripe.com",
  },
  {
    id: "pack_loko",
    title: "Pack Loko (5 vídeos)",
    price: "8,50 €",
    subtitle: "5 vídeos + Avatar IA + 4K",
    url: "https://stripe.com",
    popular: true,
  },
  {
    id: "pro",
    title: "Pase Mensual Pro",
    price: "24,99 €/mes",
    subtitle: "Vídeos ilimitados estándar + 60 HD",
    url: "https://stripe.com",
  },
  {
    id: "full",
    title: "Full Equip Ilimitado",
    price: "49,99 €/mes",
    subtitle: "Acceso total 4K + Avatar + prioridad",
    url: "https://stripe.com",
  },
];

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
type Phase = "idle" | "submitting" | "done" | "error";
const toDataUrl = (f: File): Promise<string> => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("Error")); r.readAsDataURL(f); });

export function Generator() {
  const [prompt, setPrompt] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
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
    } catch {}
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const runFreeDemo = () => {
    setError(null);
    setIsDemo(true);
    setPhase("submitting");
    timerRef.current = window.setTimeout(() => {
      setVideoUrl(DEMO_VIDEO_URL);
      setPhase("done");
    }, 2500);
  };

  const generate = async () => {
    if (!prompt.trim() && !imgUrl && !avatarPhoto) {
      setError("Escribe una descripción, sube una foto o activa tu avatar.");
      return;
    }
    if (!isPro && credits <= 0) {
      setError("Elige uno de los planes de Stripe abajo para activar tu generación en HD (o pulsa 'Probar Demo Gratis').");
      return;
    }
    if (!clientContact.trim()) {
      setError("Escribe tu Email o WhatsApp para enviarte el vídeo terminado.");
      return;
    }

    const usesAvatar = prompt.toLowerCase().includes(avatarName.toLowerCase());
    const fullPrompt = `${usesAvatar ? `Protagonizado por ${avatarTraits}, actitud ${avatarMood.toLowerCase()}. ` : ""}${prompt.trim()}. ${style.suffix}.${chaos ? " Energía explosiva y giro cómico inesperado." : ""}${chickenCameo ? " Con cameo divertido de un pollo loco con gafas de sol." : ""}`.slice(0, PROMPT_MAX);

    setPhase("submitting");
    setError(null);
    setIsDemo(false);

    if (!isPro && credits > 0) {
      const next = credits - 1;
      setCredits(next);
      localStorage.setItem("polloloko:credits", String(next));
    }

    const subject = encodeURIComponent(`Nuevo Pedido Polloloko - ${clientContact}`);
    const body = encodeURIComponent(
      `¡Nuevo pedido de vídeo IA!\n\n` +
      `Cliente (Email/WhatsApp): ${clientContact}\n` +
      `Plan: ${isPro ? "PRO / Ilimitado" : "Crédito Pagado"}\n` +
      `Formato: ${aspectRatio}\n` +
      `Estilo: ${style.label}\n` +
      `Prompt completo:\n${fullPrompt}\n\n` +
      `Archivos adjuntos en web: ${imgName ? `Foto (${imgName})` : "Sin foto"} | ${audName ? `Audio (${audName})` : "Sin audio"}`
    );

    window.location.href = `mailto:${TU_EMAIL}?subject=${subject}&body=${body}`;
    setPhase("done");
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-500/25 bg-zinc-950 px-5 py-4 shadow-xl">
        <div className="flex items-center gap-3">
          <img src={mascot} alt="Polloloko" className="h-11 w-11 rounded-2xl border border-amber-400/40 object-cover" />
          <div>
            <h1 className="text-2xl font-black text-amber-400">polloloko</h1>
            <p className="text-xs text-zinc-400">{isPro ? "✨ Plan Pro Ilimitado Activo" : credits > 0 ? `🎟️ Tienes ${credits} vídeo(s) pagado(s)` : "Texto, foto, voz y tu Avatar IA"}</p>
          </div>
        </div>
        <Button type="button" onClick={runFreeDemo} className="rounded-full bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-zinc-950 shadow-lg hover:bg-amber-300">
          <PlayCircle className="mr-1.5 h-4 w-4" /> Probar Demo Gratis
        </Button>
      </header>

      {phase !== "idle" && phase !== "error" && (
        <section className="rounded-3xl border border-amber-400/30 bg-zinc-950 p-5 shadow-2xl">
          {phase === "submitting" ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-amber-400" />
              <p className="font-bold text-amber-300">{isDemo ? "Cargando vista previa gratuita..." : "Procesando tu pedido..."}</p>
            </div>
          ) : isDemo && videoUrl ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-400"><CheckCircle2 className="h-4 w-4" /> Vista Previa Gratuita</span>
                <Button variant="ghost" size="sm" onClick={() => { setPhase("idle"); setVideoUrl(null); }} className="text-xs text-zinc-400"><RotateCcw className="mr-1 h-3.5 w-3.5" /> Nuevo</Button>
              </div>
              <video src={videoUrl} controls autoPlay loop playsInline className="mx-auto max-h-[400px] w-full rounded-2xl bg-black" />
              <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-center text-xs text-amber-200">
                Demo gratuita. Para generar tu vídeo personalizado en HD sin marca de agua, elige un plan abajo desde <strong>1,99 €</strong>.
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-400" />
              <h2 className="text-lg font-black text-white">¡Pedido de Vídeo Recibido!</h2>
              <p className="max-w-md text-xs text-zinc-300">
                import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, CreditCard, ImagePlus, Loader2, Mail, Mic, Music, PlayCircle, RotateCcw, Sparkles, Trash2, UserPlus, X } from "lucide-react";
import mascot from "@/assets/polloloko-mascot.webp";
import { Button } from "@/components/ui/button";
import { ASPECT_RATIOS, PROMPT_MAX, type AspectRatio } from "@/lib/fal-models";
import { cn } from "@/lib/utils";

// 👇 PON AQUÍ TU CORREO REAL PARA RECIBIR LOS PEDIDOS DE TUS CLIENTES:
const TU_EMAIL = "tucorreo@gmail.com";

const DEMO_VIDEO_URL = "/VID_20261126_193439.mp4";
const STRIPE_PLANS = [
  {
    id: "single",
    title: "1 vídeo IA en HD",
    price: "1,99 €",
    subtitle: "Pago único · Sin marca de agua",
    url: "https://stripe.com",
  },
  {
    id: "pack_loko",
    title: "Pack Loko (5 vídeos)",
    price: "8,50 €",
    subtitle: "5 vídeos + Avatar IA + 4K",
    url: "https://stripe.com",
    popular: true,
  },
  {
    id: "pro",
    title: "Pase Mensual Pro",
    price: "24,99 €/mes",
    subtitle: "Vídeos ilimitados estándar + 60 HD",
    url: "https://stripe.com",
  },
  {
    id: "full",
    title: "Full Equip Ilimitado",
    price: "49,99 €/mes",
    subtitle: "Acceso total 4K + Avatar + prioridad",
    url: "https://stripe.com",
  },
];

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
type Phase = "idle" | "submitting" | "done" | "error";
const toDataUrl = (f: File): Promise<string> => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error("Error")); r.readAsDataURL(f); });

export function Generator() {
  const [prompt, setPrompt] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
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
    } catch {}
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const runFreeDemo = () => {
    setError(null);
    setIsDemo(true);
    setPhase("submitting");
    timerRef.current = window.setTimeout(() => {
      setVideoUrl(DEMO_VIDEO_URL);
      setPhase("done");
    }, 2500);
  };

  const generate = async () => {
    if (!prompt.trim() && !imgUrl && !avatarPhoto) {
      setError("Escribe una descripción, sube una foto o activa tu avatar.");
      return;
    }
    if (!isPro && credits <= 0) {
      setError("Elige uno de los planes de Stripe abajo para activar tu generación en HD (o pulsa 'Probar Demo Gratis').");
      return;
    }
    if (!clientContact.trim()) {
      setError("Escribe tu Email o WhatsApp para enviarte el vídeo terminado.");
      return;
    }

    const usesAvatar = prompt.toLowerCase().includes(avatarName.toLowerCase());
    const fullPrompt = `${usesAvatar ? `Protagonizado por ${avatarTraits}, actitud ${avatarMood.toLowerCase()}. ` : ""}${prompt.trim()}. ${style.suffix}.${chaos ? " Energía explosiva y giro cómico inesperado." : ""}${chickenCameo ? " Con cameo divertido de un pollo loco con gafas de sol." : ""}`.slice(0, PROMPT_MAX);

    setPhase("submitting");
    setError(null);
    setIsDemo(false);

    if (!isPro && credits > 0) {
      const next = credits - 1;
      setCredits(next);
      localStorage.setItem("polloloko:credits", String(next));
    }

    const subject = encodeURIComponent(`Nuevo Pedido Polloloko - ${clientContact}`);
    const body = encodeURIComponent(
      `¡Nuevo pedido de vídeo IA!\n\n` +
      `Cliente (Email/WhatsApp): ${clientContact}\n` +
      `Plan: ${isPro ? "PRO / Ilimitado" : "Crédito Pagado"}\n` +
      `Formato: ${aspectRatio}\n` +
      `Estilo: ${style.label}\n` +
      `Prompt completo:\n${fullPrompt}\n\n` +
      `Archivos adjuntos en web: ${imgName ? `Foto (${imgName})` : "Sin foto"} | ${audName ? `Audio (${audName})` : "Sin audio"}`
    );

    window.location.href = `mailto:${TU_EMAIL}?subject=${subject}&body=${body}`;
    setPhase("done");
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-500/25 bg-zinc-950 px-5 py-4 shadow-xl">
        <div className="flex items-center gap-3">
          <img src={mascot} alt="Polloloko" className="h-11 w-11 rounded-2xl border border-amber-400/40 object-cover" />
          <div>
            <h1 className="text-2xl font-black text-amber-400">polloloko</h1>
            <p className="text-xs text-zinc-400">{isPro ? "✨ Plan Pro Ilimitado Activo" : credits > 0 ? `🎟️ Tienes ${credits} vídeo(s) pagado(s)` : "Texto, foto, voz y tu Avatar IA"}</p>
          </div>
        </div>
        <Button type="button" onClick={runFreeDemo} className="rounded-full bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-zinc-950 shadow-lg hover:bg-amber-300">
          <PlayCircle className="mr-1.5 h-4 w-4" /> Probar Demo Gratis
        </Button>
      </header>

      {phase !== "idle" && phase !== "error" && (
        <section className="rounded-3xl border border-amber-400/30 bg-zinc-950 p-5 shadow-2xl">
          {phase === "submitting" ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-amber-400" />
              <p className="font-bold text-amber-300">{isDemo ? "Cargando vista previa gratuita..." : "Procesando tu pedido..."}</p>
            </div>
          ) : isDemo && videoUrl ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-400"><CheckCircle2 className="h-4 w-4" /> Vista Previa Gratuita</span>
                <Button variant="ghost" size="sm" onClick={() => { setPhase("idle"); setVideoUrl(null); }} className="text-xs text-zinc-400"><RotateCcw className="mr-1 h-3.5 w-3.5" /> Nuevo</Button>
              </div>
              <video src={videoUrl} controls autoPlay loop playsInline className="mx-auto max-h-[400px] w-full rounded-2xl bg-black" />
              <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-center text-xs text-amber-200">
                Demo gratuita. Para generar tu vídeo personalizado en HD sin marca de agua, elige un plan abajo desde <strong>1,99 €</strong>.
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-400" />
              <h2 className="text-lg font-black text-white">¡Pedido de Vídeo Recibido!</h2>
              <p className="max-w-md text-xs text-zinc-300">
                
import { CheckCircle2, ChevronDown, CreditCard, Download, ImagePlus, Loader2, Mic, Music, PlayCircle, RotateCcw, Sparkles, Trash2, UserPlus, X } from "lucide-react";
import mascot from "@/assets/polloloko-mascot.webp";
import { Button } from "@/components/ui/button";
import { ASPECT_RATIOS, PROMPT_MAX, type AspectRatio, type ModelId } from "@/lib/fal-models";
import { checkVideo, submitVideo } from "@/lib/video.functions";
import { cn } from "@/lib/utils";


const DEMO_VIDEO_URL = "/VID_20261126_193439.mp4";
const STRIPE_PLANS = [
  {
    id: "single",
    title: "1 vídeo IA en HD",
    price: "1,99 €",
    subtitle: "Pago único · Sin marca de agua",
    url: "https://buy.stripe.com/4gM00ibEZff7aql5CceAg05",
  },
  {
    id: "pack_loko",
    title: "Pack Loko (5 vídeos)",
    price: "8,50 €",
    subtitle: "5 vídeos + Avatar IA + 4K",
    url: "https://buy.stripe.com/14A28qbEZ3wpeGB5CceAg09",
  },
  {
    id: "pro",
    title: "Pase Mensual Pro",
    price: "24,99 €/mes",
    subtitle: "Vídeos ilimitados estándar + 60 HD",
    url: "https://buy.stripe.com/5kQ28qeRb7MFbupe8IeAg06",
  },
  {
    id: "full",
    title: "Full Equip Ilimitado",
    price: "49,99 €/mes",
    subtitle: "Acceso total 4K + Avatar + prioridad",
    url: "https://buy.stripe.com/9B6fZg5gB9UN0PL7KkeAg07",
  },
];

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
  const [credits, setCredits] = useState(5);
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
      let c = Number(localStorage.getItem("polloloko:credits") || "5");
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
              {isDemo ? (<div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-center text-xs text-amber-200">Demo gratuita. Para generar tu vídeo personalizado en HD sin marca de agua, elige un plan abajo desde <strong>1,99 €</strong>.</div>) : (<a href={videoUrl} download="polloloko.mp4" className="flex items-center justify-center rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-zinc-950"><Download className="mr-2 h-4 w-4" /> Descargar MP4</a>)}
            </div>
          ) : null}
        </section>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="flex flex-col justify-between gap-3 rounded-3xl border border-amber-500/20 bg-zinc-950 p-5">
          <div className="flex flex-col gap-3">
            <div className="flex justify-between font-mono text-xs font-bold uppercase text-amber-400"><span>1. Describe tu vídeo</span><span className="text-zinc-500">{prompt.length}/{PROMPT_MAX}</span></div>
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={PROMPT_MAX} rows={4} placeholder={`Ej: ${avatarName} bailando bajo luces de neón...`} className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 p-3 text-sm text-white focus:border-amber-400 focus:outline-none" />
            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-500/35 bg-zinc-900 py-2.5 text-xs font-semibold text-zinc-200"><ImagePlus className="h-4 w-4 text-amber-400" /> {imgName ? "Cambiar foto" : "Subir foto"}<input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setImgUrl(await toDataUrl(f)); setImgName(f.name); } }} /></label>
              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-500/35 bg-zinc-900 py-2.5 text-xs font-semibold text-zinc-200"><Mic className="h-4 w-4 text-amber-400" /> {audName ? "Cambiar audio" : "Audio / Voz"}<input type="file" accept="audio/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setAudUrl(await toDataUrl(f)); setAudName(f.name); } }} /></label>
            </div>
            {(imgName || audName) && (<div className="flex flex-wrap gap-2 text-xs text-amber-300">{imgName && <span className="flex items-center gap-1 rounded bg-amber-400/15 px-2 py-1">📷 {imgName.slice(0, 15)} <button onClick={() => { setImgUrl(null); setImgName(null); }}><Trash2 className="h-3 w-3 text-red-400" /></button></span>}{audName && <span className="flex items-center gap-1 rounded bg-amber-400/15 px-2 py-1">🎵 {audName.slice(0, 15)} <button onClick={() => { setAudUrl(null); setAudName(null); }}><Trash2 className="h-3 w-3 text-red-400" /></button></span>}</div>)}
          </div>
          <div className="flex flex-wrap gap-1.5">{TEMPLATES.map((t) => (<button key={t.label} type="button" onClick={() => setPrompt(t.prompt)} className="rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:border-amber-400">{t.label}</button>))}</div>
        </section>
        <section className="flex flex-col justify-between gap-3 rounded-3xl border border-amber-500/20 bg-zinc-950 p-5">
          <div className="flex flex-col gap-3">
            <span className="font-mono text-xs font-bold uppercase text-amber-400">2. Tu Avatar IA y Formato</span>
            <div className="flex items-center justify-between rounded-2xl border border-amber-400/30 bg-zinc-900 p-3">
              <div className="flex items-center gap-2.5">{avatarPhoto ? <img src={avatarPhoto} alt={avatarName} className="h-10 w-10 rounded-full object-cover ring-2 ring-amber-400" /> : <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400/20 font-bold text-amber-400">@</div>}<div><p className="text-sm font-bold text-amber-300">{avatarName}</p><p className="text-[11px] text-zinc-400">{avatarMood}</p></div></div>
              <Button type="button" size="sm" onClick={() => setOpenAvatar(true)} className="rounded-xl bg-amber-400 text-xs font-bold text-zinc-950"><UserPlus className="mr-1 h-3.5 w-3.5" /> Editar</Button>
            </div>
            <button type="button" onClick={() => !prompt.includes(avatarName) && setPrompt(`${avatarName} ${prompt}`.trim())} className="w-full rounded-xl border border-amber-400/30 bg-amber-400/10 py-2 text-xs font-semibold text-amber-300">✨ Usar {avatarName} en el vídeo</button>
          </div>
          <div className="flex flex-col gap-2"><span className="text-xs text-zinc-400">Formato</span><div className="grid grid-cols-3 gap-2">{ASPECT_RATIOS.map((r) => (<button key={r} type="button" onClick={() => setAspectRatio(r)} className={cn("rounded-xl border py-2 text-xs font-bold", aspectRatio === r ? "border-amber-400 bg-amber-400/20 text-amber-300" : "border-zinc-800 bg-zinc-900 text-zinc-400")}>{r}</button>))}</div></div>
        </section>
      </div>
      <section className="rounded-3xl border border-amber-500/20 bg-zinc-950 px-5 py-3.5">
        <button type="button" onClick={() => setShowExtra(!showExtra)} className="flex w-full items-center justify-between font-mono text-xs font-bold uppercase text-amber-400"><span>3. Estilo Visual y Modo Polloloko (Opcional)</span><ChevronDown className={cn("h-4 w-4 transition-transform", showExtra && "rotate-180")} /></button>
        {showExtra && (<div className="mt-3 flex flex-col gap-3 border-t border-zinc-800 pt-3"><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{STYLES.map((s) => (<button key={s.id} type="button" onClick={() => setStyle(s)} className={cn("rounded-xl border py-2 text-xs font-semibold", style.id === s.id ? "border-amber-400 bg-amber-400/20 text-amber-300" : "border-zinc-800 bg-zinc-900 text-zinc-300")}>{s.label}</button>))}</div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setChickenCameo(!chickenCameo)} className={cn("rounded-xl border px-3 py-2 text-xs font-semibold", chickenCameo ? "border-amber-400 bg-amber-400/20 text-amber-300" : "border-zinc-800 bg-zinc-900 text-zinc-300")}>🐔 Cameo del Pollo</button><button type="button" onClick={() => setChaos(!chaos)} className={cn("rounded-xl border px-3 py-2 text-xs font-semibold", chaos ? "border-amber-400 bg-amber-400/20 text-amber-300" : "border-zinc-800 bg-zinc-900 text-zinc-300")}>🔥 Locura: {chaos ? "ALTA" : "Normal"}</button></div></div>)}
      </section>
      <section className="rounded-3xl border border-amber-500/20 bg-zinc-950 p-5">
        <div className="mb-3 flex justify-between"><span className="font-mono text-xs font-bold uppercase text-amber-400">4. Elige tu Plan</span><span className="flex items-center gap-1 text-xs text-zinc-400"><CreditCard className="h-3.5 w-3.5 text-amber-400" /> Stripe</span></div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{STRIPE_PLANS.map((p) => (<a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className={cn("relative rounded-2xl border p-4", p.popular ? "border-2 border-amber-400 bg-amber-400/10" : "border-zinc-800 bg-zinc-900")}>{p.popular && <span className="absolute -top-2.5 right-3 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-zinc-950">POPULAR</span>}<h3 className="text-sm font-bold text-white">{p.title}</h3><p className="my-1 text-2xl font-black text-amber-400">{p.price}</p><p className="text-xs text-zinc-400">{p.subtitle}</p></a>))}</div>
      </section>
      {error && <div className="rounded-2xl border border-red-500/40 bg-red-950/60 p-3 text-center text-xs text-red-200">{error}</div>}
            <Button type="button" onClick={generate} disabled={phase === "submitting" || phase === "polling"} className="w-full rounded-2xl bg-amber-400 py-6 text-base font-black uppercase text-zinc-950 shadow-xl hover:bg-amber-300"><Sparkles className="mr-2 h-5 w-5" />{phase === "submitting" || phase === "polling" ? "Generando..." : isPro || credits > 0 ? "Generar Vídeo IA en HD" : "Probar Demo Gratis (Vista Previa)"}</Button>
      {openAvatar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="flex w-full max-w-md flex-col gap-3 rounded-3xl border border-amber-400/50 bg-zinc-950 p-5">
            <div className="flex items-center justify-between"><h2 className="text-base font-black text-amber-400">Configura tu Avatar IA</h2><button onClick={() => setOpenAvatar(false)}><X className="h-5 w-5 text-zinc-400" /></button></div>
            <input type="text" value={avatarName} onChange={(e) => setAvatarName(e.target.value)} placeholder="@TuNombre" className="rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-sm text-white" />
            <input type="text" value={avatarTraits} onChange={(e) => setAvatarTraits(e.target.value)} placeholder="Tu físico" className="rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-sm text-white" />
            <select value={avatarMood} onChange={(e) => setAvatarMood(e.target.value)} className="rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-sm text-white"><option value="Divertido y enérgico">Carácter: Divertido y enérgico</option><option value="Serio y profesional">Carácter: Serio y profesional</option><option value="Loco y sarcástico">Carácter: Loco y sarcástico</option></select>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-dashed border-amber-400/40 bg-zinc-900 py-2.5 text-zinc-200"><ImagePlus className="h-4 w-4 text-amber-400" /> {avatarPhoto ? "✅ Foto" : "Foto cara"}<input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setAvatarPhoto(await toDataUrl(f)); }} /></label>
              <label className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-dashed border-amber-400/40 bg-zinc-900 py-2.5 text-zinc-200"><Music className="h-4 w-4 text-amber-400" /> {avatarVoice ? "✅ Voz" : "Voz"}<input type="file" accept="audio/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setAvatarVoice(await toDataUrl(f)); }} /></label>
            </div>
            <Button type="button" onClick={() => { localStorage.setItem("polloloko:avatar_data", JSON.stringify({ name: avatarName, mood: avatarMood, traits: avatarTraits, photo: avatarPhoto })); setOpenAvatar(false); }} className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-zinc-950">Guardar Avatar</Button>
          </div>
        </div>
      )}
    </div>
  );
}
