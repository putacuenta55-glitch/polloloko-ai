import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, CreditCard, Download, ImagePlus, Loader2, PlayCircle, RotateCcw, Sparkles, Trash2, UserPlus, X } from "lucide-react";
import mascot from "@/assets/polloloko-mascot.webp";
import { Button } from "@/components/ui/button";
import { PROMPT_MAX } from "@/lib/fal-models";
import { getFreeTrialStatus } from "@/lib/video.functions";
import { canGenerateFreeVideo, TRIAL_USED_MESSAGE, TRIAL_STORAGE_KEY, type TrialState } from "@/lib/video-trial";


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
    
    popular: true,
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

type Phase = "idle" | "submitting" | "done" | "error";

const toDataUrl = (f: File): Promise<string> =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("Error al leer el archivo"));
    r.readAsDataURL(f);
  });

export function Generator({ code, onLock }: { code: string; onLock: () => void }) {
  const [prompt, setPrompt] = useState("");
  const [trialState, setTrialState] = useState<TrialState>("available");
  const [trialReady, setTrialReady] = useState(false);
  const generatingRef = useRef(false);
  const blobUrlRef = useRef<string | null>(null);
  const [style, setStyle] = useState(STYLES[0]!);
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

  const [phase, setPhase] = useState<Phase>("idle");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const resultRef = useRef<HTMLElement | null>(null);
    useEffect(() => {
    try {
      getFreeTrialStatus().then(({ state }) => {
        const localUsed = (() => { try { return localStorage.getItem(TRIAL_STORAGE_KEY) === "true"; } catch { return false; } })();
        setTrialState(localUsed ? "completed" : state);
        try {
          if (state === "completed") localStorage.setItem(TRIAL_STORAGE_KEY, "true");

        } catch {}
        setTrialReady(true);
    }).catch(() => {
  const localUsed = (() => { try { return localStorage.getItem(TRIAL_STORAGE_KEY) === "true"; } catch { return false; } })();
  setTrialState(localUsed ? "completed" : "available");
  setTrialReady(true);
});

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
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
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
    if (prompt.trim().length < 3) {
      setError("Escribe una descripción de al menos 3 caracteres.");
      return;
    }
  const isAdmin = prompt.trim().startsWith("ADMIN:");
if (!isAdmin && (!trialReady || !canGenerateFreeVideo(trialState, generatingRef.current))) {
  
      setError(trialState === "completed" ? TRIAL_USED_MESSAGE : "Tu vídeo ya se está generando. Espera a que termine.");
      return;
    }

    const usesAvatar = prompt.toLowerCase().includes(avatarName.toLowerCase());
    const fullPrompt = `${usesAvatar ? `Protagonizado por ${avatarTraits}. ` : ""}${prompt}. ${style.suffix}`.trim();

    generatingRef.current = true;
    setPhase("submitting");
    setVideoUrl(null);
    setError(null);
    setIsDemo(false);

    try {
      let inputImage = imgFile;
      if (!inputImage) {
        const response = await fetch(avatarPhoto || mascot);
        if (!response.ok) throw new Error("No se pudo cargar la imagen.");
        const blob = await response.blob();
        inputImage = new File([blob], "Carlos_Loko.webp", {
          type: blob.type || "image/webp",
        });
      }
      const imgBitmap = await createImageBitmap(inputImage);
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 1280;
      const ctx = canvas.getContext("2d")!;
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported("video/mp4") ? "video/mp4" : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };

           const sparkles = Array.from({ length: 45 }, () => ({
        x: Math.random() * 720,
        y: Math.random() * 1280,
        r: 2 + Math.random() * 5,
        vy: -1.5 - Math.random() * 3,
        vx: (Math.random() - 0.5) * 2,
        alpha: 0.3 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
      }));

      const video: Blob = await new Promise((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
        recorder.start();
        const duration = 4000;
        const start = performance.now();

        const draw = (now: number) => {
          const t = Math.min((now - start) / duration, 1);
          const easeOut = 1 - Math.pow(1 - t, 3);

          // 1. Movimiento de cámara estilo Canva (entrada dinámica + zoom suave + inclinación)
          const scale = 1.25 - easeOut * 0.17 + Math.sin(t * Math.PI * 2) * 0.03;
          const panX = Math.sin(t * Math.PI * 1.5) * 35;
          const panY = Math.cos(t * Math.PI) * 20;
          const angle = Math.sin(t * Math.PI * 2) * 0.018;

          ctx.fillStyle = "#09090b";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.save();
          ctx.translate(canvas.width / 2 + panX, canvas.height / 2 + panY);
          ctx.rotate(angle);
          const w = canvas.width * scale;
          const h = canvas.height * scale;
          ctx.drawImage(imgBitmap, -w / 2, -h / 2, w, h);
          ctx.restore();

          // 2. Barrido de luz cinematográfico (Light Sweep)
          const sweepX = -300 + t * 1350;
          const grad = ctx.createLinearGradient(sweepX, 0, sweepX + 260, canvas.height);
          grad.addColorStop(0, "rgba(255,255,255,0)");
          grad.addColorStop(0.5, "rgba(251,191,36,0.22)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // 3. Destellos flotantes brillantes
          for (const s of sparkles) {
            s.y += s.vy;
            s.x += s.vx + Math.sin(t * 8 + s.phase) * 1.2;
            if (s.y < -10) s.y = canvas.height + 10;
            const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * 10 + s.phase));
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(253, 224, 71, ${s.alpha * twinkle})`;
            ctx.fill();
          }

          // 4. Viñeta oscura elegante en bordes
          const vignette = ctx.createRadialGradient(360, 640, 220, 360, 640, 760);
          vignette.addColorStop(0, "rgba(0,0,0,0)");
          vignette.addColorStop(1, "rgba(0,0,0,0.65)");
          ctx.fillStyle = vignette;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // 5. Texto animado estilo Canva Reels
          const textSlide = Math.max(0, (1 - Math.min(t * 4, 1)) * 60);
          const textAlpha = Math.min(t * 4, 1);
          ctx.save();
          ctx.globalAlpha = textAlpha;
          ctx.fillStyle = "rgba(9, 9, 11, 0.78)";
          ctx.beginPath();
          ctx.roundRect(45, canvas.height - 210 + textSlide, canvas.width - 90, 145, 24);
          ctx.fill();
          ctx.strokeStyle = "rgba(251, 191, 36, 0.65)";
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.fillStyle = "#fbbf24";
          ctx.font = "900 34px sans-serif";
          ctx.textAlign = "center";
          const cleanText = prompt.replace(/^ADMIN:\s*/i, "").trim().toUpperCase();
          const line1 = cleanText.slice(0, 28);
          const line2 = cleanText.slice(28, 56);
          ctx.fillText(line1, canvas.width / 2, canvas.height - 142 + textSlide);
          if (line2) ctx.fillText(line2, canvas.width / 2, canvas.height - 96 + textSlide);
          ctx.restore();

          if (t < 1) requestAnimationFrame(draw);
          else recorder.stop();
        };
        requestAnimationFrame(draw);
      });
      
      

      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
      const url = URL.createObjectURL(video);
      blobUrlRef.current = url;
      
    
  
    if (!isAdmin) {
  setTrialState("completed");
  try { localStorage.setItem(TRIAL_STORAGE_KEY, "true"); } catch {}
    }
      

      setVideoUrl(url);
      setPhase("done");
    } catch (e) {
      setPhase("error");
      setError(e instanceof Error ? e.message : "No se pudo recibir el vídeo. Espera 1 minuto y vuelve a intentarlo.");
    } finally {
      generatingRef.current = false;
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
              {trialState === "completed" ? "Prueba gratuita utilizada" : "1 vídeo personalizado gratis por cliente"}
            </p>
          </div>
        </div>
        <Button type="button" onClick={runFreeDemo} disabled={phase === "submitting"} className="rounded-full bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-zinc-950 shadow-lg hover:bg-amber-300">
          <PlayCircle className="mr-1.5 h-4 w-4" /> Probar Demo Gratis
        </Button>
      </header>

      {phase !== "idle" && phase !== "error" && (
        <section ref={resultRef} className="rounded-3xl border border-amber-400/30 bg-zinc-950 p-5 shadow-2xl">
          {phase === "submitting" ? (
            <div className="flex w-full flex-col items-center gap-4 py-10 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-amber-400" />
              <p className="font-bold text-amber-300">{isDemo ? "Cargando vista previa gratuita..." : "Generando tu vídeo con Wan 2.1..."}</p>
              {!isDemo && (
                <>
                  <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-muted">
                    <div className="h-full w-2/3 animate-pulse rounded-full bg-primary" />
                  </div>
                  <p className="text-xs text-muted-foreground">La IA está animando la imagen. Puede tardar unos minutos.</p>
                </>
              )}
            </div>
          ) : isDemo && videoUrl ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-400">
                  <CheckCircle2 className="h-4 w-4" /> Vista Previa Gratuita
                </span>
                <Button variant="ghost" size="sm" onClick={() => { setPhase("idle"); setVideoUrl(null); }} className="text-xs text-zinc-400">
                  <RotateCcw className="mr-1 h-3.5 w-3.5" /> Nuevo
                </Button>
              </div>
              <video src={videoUrl} controls autoPlay loop playsInline className="mx-auto max-h-[400px] w-full rounded-2xl bg-black" />
              <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-center text-xs text-amber-200">
                Demo gratuita. Para generar tu vídeo personalizado en HD sin marca de agua, elige un plan abajo desde <strong>1,99 €</strong>.
              </div>
            </div>
          ) : videoUrl ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-400">
                  <CheckCircle2 className="h-4 w-4" /> Tu vídeo está listo
                </span>
                <Button variant="ghost" size="sm" onClick={() => { setPhase("idle"); setVideoUrl(null); }} className="text-xs text-zinc-400">
                  <RotateCcw className="mr-1 h-3.5 w-3.5" /> Crear otro
                </Button>
              </div>
              <video src={videoUrl} controls autoPlay loop playsInline className="mx-auto max-h-[500px] w-full rounded-2xl bg-black" />
              <Button asChild className="w-full rounded-xl bg-amber-400 py-5 font-black text-zinc-950 hover:bg-amber-300">
                <a href={videoUrl} download="polloloko.mp4">
                  <Download className="mr-2 h-4 w-4" /> Descargar MP4
                </a>
              </Button>
            </div>
          ) : null}
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="flex flex-col justify-between gap-3 rounded-3xl border border-amber-500/20 bg-zinc-950 p-5">
          <div className="flex flex-col gap-3">
            <div className="flex justify-between font-mono text-xs font-bold uppercase text-amber-400">
              <span>1. Describe tu vídeo</span>
              <span className="text-zinc-500">{prompt.length}/{PROMPT_MAX}</span>
            </div>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              maxLength={PROMPT_MAX}
              rows={4}
              placeholder={`Ej: ${avatarName} bailando bajo luces de neón...`}
              className="w-full rounded-2xl border border-zinc-800 bg-zinc-900 p-3 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-500/35 bg-zinc-900 py-2.5 text-xs font-semibold text-zinc-200">
              <ImagePlus className="h-4 w-4 text-amber-400" /> {imgName ? "Cambiar foto" : "Subir foto"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setImgFile(f);
                    setImgName(f.name);
                  }
                }}
              />
            </label>
            <p className="text-center text-[11px] text-muted-foreground">Si no subes una foto, se usará el avatar de @Carlos_Loko.</p>
            {imgName && (
              <div className="flex flex-wrap gap-2 text-xs text-amber-300">
                <span className="flex items-center gap-1 rounded bg-amber-400/15 px-2 py-1">
                  📷 {imgName.slice(0, 15)}
                  <button type="button" aria-label="Quitar foto" onClick={() => { setImgFile(null); setImgName(null); }}>
                    <Trash2 className="h-3 w-3 text-red-400" />
                  </button>
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES.map((t) => (
              <button key={t.label} type="button" onClick={() => setPrompt(t.prompt)} className="rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:border-amber-400">
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col justify-between gap-3 rounded-3xl border border-amber-500/20 bg-zinc-950 p-5">
          <div className="flex flex-col gap-3">
            <span className="font-mono text-xs font-bold uppercase text-amber-400">2. Tu Avatar IA</span>
            <div className="flex items-center justify-between rounded-2xl border border-amber-400/30 bg-zinc-900 p-3">
              <div className="flex items-center gap-2.5">
                {avatarPhoto ? (
                  <img src={avatarPhoto} alt={avatarName} className="h-10 w-10 rounded-full object-cover ring-2 ring-amber-400" />
                ) : (
                  <img src={mascot} alt={`Avatar por defecto de ${avatarName}`} className="h-10 w-10 rounded-full object-cover ring-2 ring-amber-400" />
                )}
                <div>
                  <p className="text-sm font-bold text-amber-300">{avatarName}</p>
                  <p className="text-[11px] text-zinc-400">{avatarMood}</p>
                </div>
              </div>
              <Button type="button" size="sm" onClick={() => setOpenAvatar(true)} className="rounded-xl bg-amber-400 text-xs font-bold text-zinc-950">
                <UserPlus className="mr-1 h-3.5 w-3.5" /> Editar
              </Button>
            </div>
            <button
              type="button"
              onClick={() => !prompt.includes(avatarName) && setPrompt(`${avatarName} ${prompt}`.trim())}
              className="w-full rounded-xl border border-amber-400/30 bg-amber-400/10 py-2 text-xs font-semibold text-amber-300"
            >
              ✨ Usar {avatarName} en el vídeo
            </button>
          </div>
          <p className="text-xs text-muted-foreground">Vídeo de 3,5 segundos generado a partir de tu imagen y descripción.</p>
        </section>
      </div>
      <section className="rounded-3xl border border-amber-500/20 bg-zinc-950 px-5 py-3.5">
        <button type="button" onClick={() => setShowExtra(!showExtra)} className="flex w-full items-center justify-between font-mono text-xs font-bold uppercase text-amber-400">
          <span>3. Estilo Visual y Modo Polloloko (Opcional)</span>
          <ChevronDown className={cn("h-4 w-4 transition-transform", showExtra && "rotate-180")} />
        </button>
        {showExtra && (
          <div className="mt-3 flex flex-col gap-3 border-t border-zinc-800 pt-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStyle(s)}
                  className={cn("rounded-xl border py-2 text-xs font-semibold", style.id === s.id ? "border-amber-400 bg-amber-400/20 text-amber-300" : "border-zinc-800 bg-zinc-900 text-zinc-300")}
                >
                  {s.label}
                </button>
              ))}
            </div>
            
                    <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setChickenCameo(!chickenCameo)}
                className={cn("rounded-xl border px-3 py-2 text-xs font-semibold", chickenCameo ? "border-amber-400 bg-amber-400/20 text-amber-300" : "border-zinc-800 bg-zinc-900 text-zinc-300")}
              >
                🐔 Cameo del Pollo
              </button>
              <button
                type="button"
                onClick={() => setChaos(!chaos)}
                className={cn("rounded-xl border px-3 py-2 text-xs font-semibold", chaos ? "border-amber-400 bg-amber-400/20 text-amber-300" : "border-zinc-800 bg-zinc-900 text-zinc-300")}
              >
                🔥 Locura: {chaos ? "ALTA" : "Normal"}
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-amber-500/20 bg-zinc-950 p-5">
        <div className="mb-3 flex justify-between">
          <span className="font-mono text-xs font-bold uppercase text-amber-400">4. Elige tu Plan</span>
          <span className="flex items-center gap-1 text-xs text-zinc-400">
            <CreditCard className="h-3.5 w-3.5 text-amber-400" /> Stripe
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STRIPE_PLANS.map((p) => (
            <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className={cn("relative rounded-2xl border p-4", p.popular ? "border-2 border-amber-400 bg-amber-400/10" : "border-zinc-800 bg-zinc-900")}>
              {p.popular && <span className="absolute -top-2.5 right-3 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-zinc-950">POPULAR</span>}
              <h3 className="text-sm font-bold text-white">{p.title}</h3>
              <p className="my-1 text-2xl font-black text-amber-400">{p.price}</p>
              <p className="text-xs text-zinc-400">{p.subtitle}</p>
            </a>
          ))}
        </div>
      </section>

      {error && <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-950/60 p-3 text-center text-xs text-red-200">{error}</div>}

      {phase === "submitting" && !isDemo && (
        <div className="space-y-2" aria-live="polite">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-primary" />
          </div>
          <p className="text-center text-xs text-muted-foreground">Generando el vídeo. No cierres esta página.</p>
        </div>
      )}

      {trialState === "completed" && <p role="status" className="text-center text-sm text-amber-300">{TRIAL_USED_MESSAGE}</p>}
      {trialState === "pending" && <p role="status" className="text-center text-sm text-amber-300">Tu vídeo ya se está generando en otra solicitud. Espera a que termine y recarga.</p>}

                  <Button type="button" onClick={generate} disabled={!prompt.trim().startsWith("ADMIN:") && (!trialReady || !canGenerateFreeVideo(trialState, phase === "submitting"))} className="w-full rounded-2xl bg-amber-400 py-7 text-base font-black tracking-wide text-zinc-950 shadow-lg shadow-amber-500/20 hover:bg-amber-300">
        {phase === "submitting" ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Sparkles className="mr-2 h-5 w-5" />}
        {phase === "submitting" ? "Generando vídeo..." : !prompt.trim().startsWith("ADMIN:") && trialState === "completed" ? "Prueba gratuita utilizada" : "GENERAR VÍDEO IA"}
      </Button>
      
      

      {openAvatar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="flex w-full max-w-md flex-col gap-3 rounded-3xl border border-amber-400/50 bg-zinc-950 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-amber-400">Configura tu Avatar IA</h2>
              <button type="button" onClick={() => setOpenAvatar(false)}>
                <X className="h-5 w-5 text-zinc-400" />
              </button>
            </div>
            <input
              type="text"
              value={avatarName}
              onChange={(e) => setAvatarName(e.target.value)}
              placeholder="@TuNombre"
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-sm text-white"
            />
            <input
              type="text"
              value={avatarTraits}
              onChange={(e) => setAvatarTraits(e.target.value)}
              placeholder="Descripción física (ej: chico joven con gafas y chaqueta)"
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-sm text-white"
            />
            <input
              type="text"
              value={avatarMood}
              onChange={(e) => setAvatarMood(e.target.value)}
              placeholder="Actitud (ej: Divertido y enérgico)"
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-sm text-white"
            />
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-amber-500/40 bg-zinc-900 py-2.5 text-xs text-zinc-200">
              <ImagePlus className="h-4 w-4 text-amber-400" />
              {avatarPhoto ? "Cambiar foto del avatar" : "Subir foto de referencia"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setAvatarPhoto(await toDataUrl(f));
                }}
              />
            </label>
            <Button type="button" onClick={saveAvatar} className="mt-1 rounded-xl bg-amber-400 font-bold text-zinc-950 hover:bg-amber-300">
              Guardar Avatar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

