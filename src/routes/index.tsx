import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Generator } from "@/components/polloloko/Generator";
import { LockScreen } from "@/components/polloloko/LockScreen";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "polloloko — Genera vídeos IA de 3,5 segundos con tu imagen" },
      {
        name: "description",
        content:
          "Convierte una imagen y una descripción en un vídeo con IA de 3,5 segundos y descárgalo en MP4.",
      },
      { property: "og:title", content: "polloloko — Vídeo IA a partir de tu imagen" },
      {
        property: "og:description",
        content: "Crea vídeos con IA de 3,5 segundos usando una imagen y una descripción. Empieza con una prueba gratuita.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [code, setCode] = useState("PUBLIC");
  const [showLock, setShowLock] = useState(false);

  if (showLock) {
    return (
      <LockScreen
        onUnlock={(unlockedCode) => {
          setCode(unlockedCode);
          setShowLock(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#101010] text-white">
      <Generator
  code={code}
  onLock={() => setShowLock(true)}
/>
    
      
      <section className="max-w-2xl mx-auto px-4 py-12 space-y-10 text-sm text-zinc-300">
        

        <div>
          <h2 className="text-xl font-bold text-white mb-4">Cómo crear vídeos con inteligencia artificial en 3 pasos</h2>
          <ol className="space-y-3 list-decimal list-inside">
            <li><strong className="text-white">Escribe tu idea (Texto a Vídeo):</strong> Describe la escena que imaginas en segundos.</li>
            <li><strong className="text-white">Sube una imagen:</strong> Usa tu propia foto o el avatar por defecto de @Carlos_Loko para animarla.</li>
            <li><strong className="text-white">Descarga en MP4:</strong> Obtén tu vídeo de 3,5 segundos listo para TikTok, Instagram Reels o YouTube Shorts.</li>
          </ol>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-4">Preguntas Frecuentes sobre Polloloko AI</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-white">¿Cómo funciona el generador de vídeos con IA?</h3>
              <p>Transforma una fotografía y tu descripción en un clip fluido de 3,5 segundos usando el modelo Wan 2.2 de inteligencia artificial.</p>
            </div>
            <div>
              <h3 className="font-semibold text-white">¿Puedo compartir los vídeos en redes sociales?</h3>
              <p>Sí, todos los vídeos generados se descargan en alta definición sin marca de agua para usarlos libremente en TikTok, Instagram o YouTube.</p>
            </div>
            <div>
              <h3 className="font-semibold text-white">¿Qué formatos de archivo acepta?</h3>
              <p>Puedes subir imágenes JPG, PNG o WEBP de hasta 10 MB. El vídeo se descarga en formato MP4.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

