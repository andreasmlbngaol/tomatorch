import ReactMarkdown from "react-markdown";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { buttonClass } from "../../components/ui/classes";
import { Icon } from "../../components/ui/Icon";
import { formatPercent } from "../../lib/format";

interface Prediction {
  class_name: string;
  confidence: number;
}

interface Risk {
  level: "high" | "medium" | "low" | "none";
  label: string;
}

interface PredictResult {
  id: string;
  imageUrl: string;
  predictions: Prediction[];
  inferenceTimeMs: number;
  risk: Risk;
}

interface Section {
  heading: string;
  bullets: string[];
}

const RISK_STYLES: Record<Risk["level"], string> = {
  high: "bg-error-container text-error",
  medium: "bg-warning-container text-on-warning-container",
  low: "bg-surface-high text-on-surface-variant",
  none: "bg-success-container text-success",
};

function isHealthy(className: string) {
  return className.toLowerCase().includes("healthy");
}

function topPrediction(predictions: Prediction[]): Prediction | null {
  if (!predictions || predictions.length === 0) return null;
  return predictions.reduce((a, b) => (a.confidence > b.confidence ? a : b));
}

function parseSections(text: string): Section[] {
  const sections: Section[] = [];
  let current: Section | null = null;

  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("## ")) {
      if (current) sections.push(current);
      current = { heading: trimmed.slice(3), bullets: [] };
    } else if (/^\*\s/.test(trimmed) && current) {
      current.bullets.push(trimmed.slice(2).trim());
    }
  }

  if (current) sections.push(current);
  return sections;
}

function SectionSkeleton() {
  return (
    <div>
      <div className="m3-card grid gap-6 p-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-outline/30 md:p-0">
        {[0, 1, 2].map((index) => (
          <div key={index} className="md:px-6 md:py-6">
            <div className="m3-skeleton h-3.5 w-28 rounded-full" />

            <div className="mt-5 flex flex-col gap-3">
              {[80, 95, 70].map((width) => (
                <div key={width} className="flex items-center gap-2">
                  <span className="h-1 w-1 shrink-0 rounded-full bg-on-surface-variant/40" />
                  <span
                    className="m3-skeleton h-3 rounded-full"
                    style={{ width: `${width}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-on-surface-variant">Menyusun penjelasan...</p>
    </div>
  );
}

function SectionCards({ text, streaming }: { text: string; streaming: boolean }) {
  const sections = parseSections(text);
  const headingColors = ["text-primary", "text-secondary", "text-tertiary"];

  if (sections.length === 0) return <SectionSkeleton />;

  return (
    <div className="m3-card grid gap-6 p-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-outline/30 md:p-0">
      {sections.map((section, index) => (
        <article key={section.heading} className="md:px-6 md:py-6">
          <h3 className={`text-sm font-semibold ${headingColors[index] ?? "text-on-surface"}`}>
            {section.heading}
          </h3>

          <ul className="mt-4 flex flex-col gap-3">
            {section.bullets.map((bullet) => (
              <li key={bullet} className="flex gap-2 text-sm leading-relaxed text-on-surface-variant">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current" />
                <span>
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <span>{children}</span>,
                      strong: ({ children }) => (
                        <strong className="font-semibold text-on-surface">{children}</strong>
                      ),
                      em: ({ children }) => <em className="italic">{children}</em>,
                    }}
                  >
                    {bullet}
                  </ReactMarkdown>
                </span>
              </li>
            ))}

            {streaming && index === sections.length - 1 ? (
              <li className="animate-pulse text-sm text-on-surface-variant">...</li>
            ) : null}
          </ul>
        </article>
      ))}
    </div>
  );
}

function StreamError({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-[1.5rem] bg-error-container px-5 py-4 text-sm text-error">
      <Icon name="error" size={20} />
      <span>{message}</span>
    </div>
  );
}

function useSSEStream() {
  const [text, setText] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const start = async (url: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setText("");
    setDone(false);
    setError(null);
    setStreaming(true);

    try {
      const res = await fetch(url, { signal: controller.signal });

      if (!res.ok || !res.body) {
        setError(`Error ${res.status}: ${res.statusText}`);
        setStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done: streamDone } = await reader.read();
        if (streamDone) break;

        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const dataLines = event
            .split("\n")
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(line.indexOf(":") + 1).replace(/^ /, ""));

          const chunk = dataLines.join("\n");

          if (chunk === "[DONE]") {
            setStreaming(false);
            setDone(true);
            reader.cancel();
            return;
          }

          if (chunk) setText((prev) => prev + chunk + "\n");
        }
      }

      setStreaming(false);
      setDone(true);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError("Koneksi terputus. Coba lagi.");
      setStreaming(false);
    }
  };

  return { text, streaming, done, error, start };
}

function buildSSEUrl(endpoint: string, disease: string, predictionId: string) {
  const base: string = import.meta.env.VITE_API_URL ?? "/api";
  const params = new URLSearchParams({ disease, predictionId });
  return `${base}${endpoint}?${params.toString()}`;
}

export default function DetectionPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const result = location.state as PredictResult | null;

  const describe = useSSEStream();
  const treatment = useSSEStream();

  const [showTreatment, setShowTreatment] = useState(false);
  const hasStartedDescribe = useRef(false);

  const top = result ? topPrediction(result.predictions) : null;
  const healthy = top ? isHealthy(top.class_name) : false;

  const imageUrl = result?.imageUrl
    ? `${import.meta.env.VITE_BASE_URL ?? ""}${result.imageUrl}`
    : null;

  useEffect(() => {
    if (!result || !top || hasStartedDescribe.current || healthy) return;
    hasStartedDescribe.current = true;
    describe.start(buildSSEUrl("/predict/describe", top.class_name, result.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTreatment = () => {
    if (!result || !top) return;
    setShowTreatment(true);
    treatment.start(buildSSEUrl("/predict/treatment", top.class_name, result.id));
  };

  if (!result || !top) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="display-section">Belum ada hasil deteksi</h1>
        <p className="body-lead mt-3 max-w-md">
          Unggah foto daun terlebih dahulu supaya model bisa menganalisisnya.
        </p>
        <button
          type="button"
          onClick={() => navigate("/classification")}
          className={`${buttonClass("primary", "lg")} mt-7`}
        >
          Unggah foto
        </button>
      </div>
    );
  }

  const pct = top.confidence * 100;
  const others = result.predictions.filter((item) => item.class_name !== top.class_name);

  return (
    <div className="pb-24 pt-10 md:pt-14">
      <header className="flex flex-col gap-4 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <h1 className="display-page text-balance">{top.class_name}</h1>

        <span
          className={`inline-flex w-fit items-center rounded-full px-4 py-2 text-sm font-medium ${RISK_STYLES[result.risk.level]}`}
        >
          {result.risk.label}
        </span>
      </header>

      <section className="m3-card overflow-hidden lg:grid lg:grid-cols-[1.05fr_0.95fr]">
        <img
          src={imageUrl ?? ""}
          alt="Daun tomat yang diunggah"
          className="h-64 w-full object-cover sm:h-80 lg:h-[420px]"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://placehold.co/800x600/191c20/aac7ff?text=Gambar+Daun";
          }}
        />

        <div className="flex flex-col bg-primary-container p-6 text-on-primary-container md:p-8">
          <p className="text-sm text-on-primary-container/75">Keyakinan model</p>
          <p className="display-stat mt-1">{formatPercent(top.confidence)}</p>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-on-primary-container/20">
            <div
              className="h-full rounded-full bg-on-primary-container transition-[width] duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>

          <p className="mt-4 text-sm leading-relaxed text-on-primary-container/80">
            Probabilitas kelas tertinggi dari model pada foto ini.
          </p>

          <div className="mt-6">
            <p className="text-sm font-medium">Kemungkinan lain</p>

            {others.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {others.map((item) => (
                  <span
                    key={item.class_name}
                    className="inline-flex h-8 items-center rounded-lg bg-on-primary-container/10 px-3 text-sm font-medium"
                  >
                    {item.class_name} ({formatPercent(item.confidence)})
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm text-on-primary-container/80">
                Model tidak menemukan kelas lain yang cukup meyakinkan.
              </p>
            )}
          </div>

          <div className="mt-auto flex flex-wrap gap-3 pt-6">
            <Link to="/classification" className={buttonClass("inverse", "md")}>
              Unggah lagi
            </Link>

            <Link to="/history" className={buttonClass("onContainer", "md")}>
              Lihat riwayat
            </Link>
          </div>
        </div>
      </section>

      {healthy ? (
        <section className="mt-8 rounded-[2rem] bg-success-container p-7 text-success md:p-9">
          <h2 className="text-xl font-bold tracking-tight">Daun terlihat sehat</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed opacity-80">
            Tidak ada gejala penyakit yang dominan pada gambar ini. Tetap jaga sirkulasi
            udara, kelembapan, dan kebersihan alat agar tanaman tetap sehat.
          </p>
        </section>
      ) : (
        <>
          <section className="pt-14">
            <h2 className="display-section">Penjelasan</h2>

            <div className="mt-6">
              {describe.error ? (
                <StreamError message={describe.error} />
              ) : describe.done && !describe.text ? (
                <StreamError message="Penjelasan tidak tersedia. Layanan AI sedang tidak dapat dihubungi, coba muat ulang halaman." />
              ) : (
                <SectionCards text={describe.text} streaming={describe.streaming} />
              )}
            </div>
          </section>

          <section className="pt-10">
            {!showTreatment ? (
              describe.done ? (
                <div className="flex flex-col items-start justify-between gap-4 border-t border-outline/30 pt-8 md:flex-row md:items-center">
                  <div>
                    <h2 className="text-xl font-semibold">Penanganan</h2>
                    <p className="mt-1 text-sm text-on-surface-variant">
                      Tindakan segera, pengobatan, dan cara mencegah penyebaran.
                    </p>
                  </div>

                  <Button size="lg" onClick={handleTreatment}>
                    Lihat langkah penanganan
                  </Button>
                </div>
              ) : null
            ) : (
              <div>
                <h2 className="display-section">Penanganan</h2>

                <div className="mt-6">
                  {treatment.error ? (
                    <StreamError message={treatment.error} />
                  ) : treatment.done && !treatment.text ? (
                    <StreamError message="Langkah penanganan tidak tersedia. Layanan AI sedang tidak dapat dihubungi, coba muat ulang halaman." />
                  ) : (
                    <SectionCards text={treatment.text} streaming={treatment.streaming} />
                  )}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
