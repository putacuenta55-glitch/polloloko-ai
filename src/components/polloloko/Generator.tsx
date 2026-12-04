import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, CreditCard, ImagePlus, Loader2, Mail, Mic, PlayCircle, RotateCcw, Sparkles, Trash2, UserPlus, X } from "lucide-react";
import mascot from "@/assets/polloloko-mascot.webp";
import { Button } from "@/components/ui/button";
import { ASPECT_RATIOS, PROMPT_MAX, type AspectRatio } from "@/lib/fal-models";
import { cn } from "@/lib/utils";

const FORMSPREE_ENDPOINT = "https://formspree.io";

const DEMO_VIDEO_URL = "/VID_20261126_193439.mp4";

// Reemplaza cada URL con los Payment Links reales creados en tu panel de Stripe
// Recuerda configurar en Stripe la redirección tras el pago:
// - 1 vídeo: https://tuweb.com
// - Pack 5: https://tuweb.com
// - Pro / Full: https://tuweb.com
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

const toDataUrl = (f: File): Promise<string> =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("Error al leer el archivo"));
    r.readAsDataURL(f);
  });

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
  const [openAvatar, setOpenAvatar] = useState(false);

  const [imgFile, setImgFile] = useState<File | null>(null);
  const [imgName, setImgName] = useState<string | null>(null);
  const [audFile, setAudFile] = useState<File | null>(null);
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
        if (params.get("pro") === "true") {
          p = true;
          localStorage.setItem("polloloko:pro", "true");
        } else if (params.get("pack") === "true") {
          c += 5;
          localStorage.setItem("polloloko:credits", String(c));
        } else {
          c += 1;
          localStorage.setItem("polloloko:credits", String(c));
        }
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      setCredits(c);
      setIsPro(p);

      const saved = localStorage.getItem("polloloko:avatar_data");
      if (saved) {
        const d = JSON.parse(saved);
        if (d.name) setAvatarName(d.name);
        if (d.mood) setAvatarMood(d.mood);
        if (d.traits) setAvatarTraits(d.traits);
        if (d.photo) setAvatarPhoto(d.photo);
      }
    } catch {}

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const saveAvatar = () => {
    try {
      localStorage.setItem(
        "polloloko:avatar_data",
        JSON.stringify({
          name: avatarName,
          mood: avatarMood,
          traits: avatarTraits,
          photo: avatarPhoto,
        })
      );
    } catch {}
    setOpenAvatar(false);
  };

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
    if (!prompt.trim() && !imgFile && !avatarPhoto) {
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

    try {
      const formData = new FormData();
      formData.append("cliente_contacto", clientContact);
      formData.append("plan", isPro ? "PRO / Ilimitado" : "Crédito Pagado");
      formData.append("formato", aspectRatio);
      formData.append("estilo", style.label);
      formData.append("prompt_completo", fullPrompt);

      if (imgFile) formData.append("foto_adjunta", imgFile);
      if (audFile) formData.append("audio_adjunto", audFile);

      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        body: formData,
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("No se pudo enviar el pedido");
      }

      if (!isPro && credits > 0) {
        const next = credits - 1;
        setCredits(next);
        localStorage.setItem("polloloko:credits", String(next));
      }

      setPhase("done");
    } catch {
      setPhase("error");
      setError("Hubo un problema al enviar tu pedido. No se ha gastado tu crédito, inténtalo de nuevo.");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-500/25 bg-zinc-950 px-5 py-4 shadow-xl">
        <div className="flex items-center gap-3">
          <img src={mascot} alt="Polloloko" className="h-11 w-11 rounded-2xl border border-amber-400/40 object-cover" />
          <div>
            <h1 className="text-2xl font-black text-amber-400">polloloko</h1>
            <p className="text-xs text-zinc-400">
              {isPro ? "✨ Plan Pro Ilimitado Activo" : credits > 0 ? `🎟️ Tienes ${credits} vídeo(s) pagado(s)` : "Texto, foto, voz y tu Avatar IA"}
            </p>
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
              <p className="font-bold text-amber-300">{isDemo ? "Cargando vista previa gratuita..." : "Enviando tu pedido al estudio IA..."}</p>
            </div>
          ) : isDemo && videoUrl ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-400">
                  <CheckCircle2 className="h-4 w-4" /> Vista Previa Gratuita
                </span>
      
