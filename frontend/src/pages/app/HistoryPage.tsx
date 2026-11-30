import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link } from "react-router-dom";
import client from "../../api/client";
import { buttonClass, chipClass } from "../../components/ui/classes";
import { Icon } from "../../components/ui/Icon";
import { PageHeader } from "../../components/ui/PageHeader";
import { formatPercent } from "../../lib/format";

interface RawPrediction {
  class_name: string;
  confidence: number;
}

interface HistoryItem {
  id: string;
  imageUrl: string;
  predictions: RawPrediction[];
  inferenceTimeMs: number;
  description: string | null;
  treatment: string | null;
  createdAt: string;
}

type SortField = "namaPenyakit" | "akurasi" | "tanggal";

interface Section {
  heading: string;
  bullets: string[];
}

const CLASS_NAME_MAP: Record<string, string> = {
  Tomato___Bacterial_spot: "Bacterial Spot",
  Tomato___Early_blight: "Early Blight",
  Tomato___Late_blight: "Late Blight",
  Tomato___Leaf_Mold: "Leaf Mold",
  Tomato___Septoria_leaf_spot: "Septoria Leaf Spot",
  "Tomato___Spider_mites Two-spotted_spider_mite": "Spider Mites (Two-spotted)",
  Tomato___Target_Spot: "Target Spot",
  Tomato___Tomato_Yellow_Leaf_Curl_Virus: "Yellow Leaf Curl Virus",
  Tomato___Tomato_mosaic_virus: "Tomato Mosaic Virus",
  Tomato___healthy: "Healthy",
};

const SORT_OPTIONS: { field: SortField; label: string }[] = [
  { field: "tanggal", label: "Terbaru" },
  { field: "akurasi", label: "Akurasi" },
  { field: "namaPenyakit", label: "Nama" },
];

function normalizeClassName(raw: string): string {
  return CLASS_NAME_MAP[raw] ?? raw.replace(/_/g, " ");
}

function getTopPrediction(predictions: RawPrediction[]): RawPrediction | null {
  if (!predictions || predictions.length === 0) return null;
  return predictions.reduce((a, b) => (a.confidence > b.confidence ? a : b));
}

function isHealthy(className: string) {
  return className.toLowerCase().includes("healthy");
}

function formatTanggal(dateString: string) {
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function parseSections(text: string): Section[] {
  if (!text) return [];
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

function DetailSections({ sections }: { sections: Section[] }) {
  const headingColors = ["text-primary", "text-secondary", "text-tertiary"];

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {sections.map((section, index) => (
        <div key={section.heading}>
          <h4
            className={`text-sm font-semibold ${headingColors[index] ?? "text-on-surface"}`}
          >
            {section.heading}
          </h4>

          <ul className="mt-3 flex flex-col gap-2.5">
            {section.bullets.map((bullet) => (
              <li
                key={bullet}
                className="flex gap-2 text-sm leading-relaxed text-on-surface-variant"
              >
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
          </ul>
        </div>
      ))}
    </div>
  );
}

function DetailContent({ item }: { item: HistoryItem }) {
  const descSections = parseSections(item.description ?? "");
  const treatSections = parseSections(item.treatment ?? "");

  const hasDesc = descSections.length > 0;
  const hasTreat = treatSections.length > 0;

  const [tab, setTab] = useState<"deskripsi" | "penanganan">(
    hasDesc ? "deskripsi" : "penanganan",
  );

  if (!hasDesc && !hasTreat) {
    return (
      <p className="text-sm text-on-surface-variant">
        Penjelasan dan langkah penanganan belum tersedia untuk riwayat ini.
      </p>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        {hasDesc ? (
          <button
            type="button"
            onClick={() => setTab("deskripsi")}
            className={chipClass(tab === "deskripsi" ? "primary" : "tonal")}
          >
            Deskripsi
          </button>
        ) : null}

        {hasTreat ? (
          <button
            type="button"
            onClick={() => setTab("penanganan")}
            className={chipClass(tab === "penanganan" ? "primary" : "tonal")}
          >
            Penanganan
          </button>
        ) : null}
      </div>

      {tab === "deskripsi" && hasDesc ? <DetailSections sections={descSections} /> : null}
      {tab === "penanganan" && hasTreat ? <DetailSections sections={treatSections} /> : null}
    </div>
  );
}

function RiwayatCard({
  item,
  expanded,
  onToggle,
}: {
  item: HistoryItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  const top = getTopPrediction(item.predictions);
  const topName = top ? normalizeClassName(top.class_name) : "-";
  const healthy = isHealthy(topName);
  const accuracy = top ? formatPercent(top.confidence) : "0.00%";
  const imageFullUrl = `${import.meta.env.VITE_BASE_URL ?? ""}${item.imageUrl}`;

  return (
    <article className="m3-card overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="m3-focus flex w-full flex-col gap-4 p-4 text-left transition-colors hover:bg-surface-high/40 sm:flex-row sm:items-center sm:gap-5 sm:p-5"
      >
        <img
          src={imageFullUrl}
          alt=""
          className="h-24 w-full rounded-2xl object-cover sm:h-24 sm:w-24 sm:shrink-0"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-lg font-semibold tracking-tight">{topName}</span>
            <span className={chipClass(healthy ? "success" : "error")}>
              {healthy ? "Sehat" : "Terinfeksi"}
            </span>
          </div>

          <span className="mt-2 block text-sm text-on-surface-variant">
            {accuracy} keyakinan · {formatTanggal(item.createdAt)}
          </span>
        </div>

        <span aria-hidden="true" className="shrink-0 self-end text-on-surface-variant sm:self-auto">
          <Icon
            name="expand_more"
            size={24}
            className={`transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {expanded ? (
        <div className="border-t border-outline/30 p-5 sm:p-6">
          <DetailContent item={item} />
        </div>
      ) : null}
    </article>
  );
}

function HistorySkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {[0, 1, 2].map((item) => (
        <div key={item} className="m3-card flex gap-5 p-5">
          <div className="m3-skeleton h-24 w-24 shrink-0 rounded-2xl" />
          <div className="flex flex-1 flex-col justify-center gap-3">
            <div className="m3-skeleton h-5 w-48 rounded-full" />
            <div className="m3-skeleton h-3.5 w-64 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortField, setSortField] = useState<SortField>("tanggal");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await client.get("/predict/history");
        setHistory(res.data);
      } catch {
        setError("Gagal memuat riwayat. Silakan coba lagi.");
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const sortedHistory = [...history].sort((a, b) => {
    const topA = getTopPrediction(a.predictions);
    const topB = getTopPrediction(b.predictions);

    if (sortField === "namaPenyakit") {
      const nameA = topA ? normalizeClassName(topA.class_name) : "";
      const nameB = topB ? normalizeClassName(topB.class_name) : "";
      return nameA.localeCompare(nameB, "id");
    }

    if (sortField === "akurasi") {
      return (topB?.confidence ?? 0) - (topA?.confidence ?? 0);
    }

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="pb-24">
      <PageHeader
        title="Riwayat deteksi"
        description="Hasil deteksi yang tersimpan. Klik salah satu untuk melihat detailnya."
        actions={
          <Link to="/classification" className={buttonClass("primary", "md")}>
            Deteksi baru
          </Link>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span className="text-sm text-on-surface-variant">Urutkan</span>

        <div className="inline-flex rounded-full border border-outline/40 p-1">
          {SORT_OPTIONS.map((option) => {
            const active = sortField === option.field;
            return (
              <button
                key={option.field}
                type="button"
                onClick={() => setSortField(option.field)}
                className={`m3-focus h-8 rounded-full px-4 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? <HistorySkeleton /> : null}

      {!loading && error ? (
        <div className="flex items-start gap-3 rounded-[1.5rem] bg-error-container px-5 py-4 text-sm text-error">
          <Icon name="error" size={20} />
          <span>{error}</span>
        </div>
      ) : null}

      {!loading && !error && history.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[2rem] border border-outline/30 bg-surface px-6 py-20 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">Belum ada riwayat</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-on-surface-variant">
            Setelah kamu melakukan deteksi, hasilnya akan muncul di sini.
          </p>
          <Link to="/classification" className={`${buttonClass("primary", "md")} mt-6`}>
            Mulai deteksi
          </Link>
        </div>
      ) : null}

      {!loading && !error && history.length > 0 ? (
        <div className="flex flex-col gap-4">
          {sortedHistory.map((item) => (
            <RiwayatCard
              key={item.id}
              item={item}
              expanded={expandedId === item.id}
              onToggle={() => setExpandedId(expandedId === item.id ? null : item.id)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
