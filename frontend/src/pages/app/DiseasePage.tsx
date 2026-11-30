import { useState } from "react";
import { chipClass, type ChipTone } from "../../components/ui/classes";
import { PageHeader } from "../../components/ui/PageHeader";

type RiskLevel = "high" | "medium" | "low" | "none";

type Disease = {
  name: string;
  image: string;
  risk: RiskLevel;
  description: string;
};

const diseases: Disease[] = [
  {
    name: "Bacterial Spot",
    image: "/images/diseases/Bacterial Spot.jpg",
    risk: "high",
    description:
      "Bercak kecil cokelat kehitaman pada daun, batang, dan buah. Daun menguning lalu rontok sehingga pertumbuhan tanaman terganggu.",
  },
  {
    name: "Early Blight",
    image: "/images/diseases/Early Blight.jpg",
    risk: "medium",
    description:
      "Bercak cokelat dengan pola lingkaran konsentris seperti target. Biasanya menyerang daun bagian bawah lebih dulu dan membuat daun mengering.",
  },
  {
    name: "Late Blight",
    image: "/images/diseases/Late Blight.jpg",
    risk: "high",
    description:
      "Bercak cokelat gelap yang menyebar cepat pada kondisi lembap dan dingin. Dapat membuat tanaman membusuk dan mati dalam waktu singkat.",
  },
  {
    name: "Leaf Mold",
    image: "/images/diseases/Leaf Mold.jpg",
    risk: "medium",
    description:
      "Bercak kuning pucat di permukaan atas daun dan lapisan jamur hijau kecokelatan di bagian bawah. Muncul pada lingkungan dengan kelembapan tinggi.",
  },
  {
    name: "Septoria Leaf Spot",
    image: "/images/diseases/Septoria.jpg",
    risk: "high",
    description:
      "Bercak kecil cokelat keabu-abuan dengan tepi gelap. Menyebar dari daun bawah ke seluruh tanaman jika tidak segera ditangani.",
  },
  {
    name: "Spider Mites (Two-spotted)",
    image: "/images/diseases/Spider Mites.jpg",
    risk: "medium",
    description:
      "Hama mikroskopis yang menghisap cairan daun sehingga muncul bintik kuning kecil. Daun menjadi kering, kusam, dan mudah rontok.",
  },
  {
    name: "Target Spot",
    image: "/images/diseases/Target Spot.jpg",
    risk: "low",
    description:
      "Bercak bulat cokelat berpola seperti target pada daun. Serangan berat membuat daun menguning, mengering, lalu rontok.",
  },
  {
    name: "Yellow Leaf Curl Virus",
    image: "/images/diseases/TYLCV.jpg",
    risk: "high",
    description:
      "Daun menggulung ke atas dan menguning. Tanaman tumbuh kerdil, produksi buah menurun drastis, dan penyakit disebarkan oleh kutu kebul.",
  },
  {
    name: "Tomato Mosaic Virus",
    image: "/images/diseases/Virus Mosaik.jpg",
    risk: "high",
    description:
      "Pola mosaik hijau-kuning pada daun. Daun keriput dan menggulung, pertumbuhan terhambat, dan virus menyebar lewat alat, tangan, serta serangga.",
  },
  {
    name: "Healthy",
    image: "/images/diseases/Healthy.jpg",
    risk: "none",
    description:
      "Daun tidak menunjukkan gejala penyakit. Pertahankan sirkulasi udara, kelembapan, dan sanitasi alat agar tanaman tetap sehat.",
  },
];

const riskMeta: Record<RiskLevel, { short: string; tone: ChipTone }> = {
  high: { short: "Tinggi", tone: "error" },
  medium: { short: "Sedang", tone: "warning" },
  low: { short: "Rendah", tone: "tonal" },
  none: { short: "Sehat", tone: "success" },
};

const filters: { key: "all" | RiskLevel; label: string; tone: ChipTone }[] = [
  { key: "all", label: "Semua", tone: "primary" },
  { key: "high", label: "Tinggi", tone: "error" },
  { key: "medium", label: "Sedang", tone: "warning" },
  { key: "low", label: "Rendah", tone: "primary" },
  { key: "none", label: "Sehat", tone: "success" },
];

function DiseasePage() {
  const [filter, setFilter] = useState<"all" | RiskLevel>("all");

  const visible = diseases.filter(
    (disease) => filter === "all" || disease.risk === filter,
  );

  return (
    <div className="pb-24">
      <PageHeader
        title="Panduan penyakit"
        description="Sepuluh kondisi daun yang dikenali model, lengkap dengan ciri singkat dan tingkat risikonya."
      />

      <div className="mb-8 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={chipClass(filter === item.key ? item.tone : "tonal")}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((disease) => {
          const risk = riskMeta[disease.risk];

          return (
            <article key={disease.name} className="m3-card overflow-hidden">
              <div className="aspect-[4/3] overflow-hidden bg-surface-high">
                <img
                  src={disease.image}
                  alt={disease.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="p-5 md:p-6">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold tracking-tight">{disease.name}</h2>
                  <span className={chipClass(risk.tone, "shrink-0")}>{risk.short}</span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">
                  {disease.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[2rem] border border-outline/30 bg-surface px-6 py-16 text-center">
          <p className="text-lg font-semibold">Tidak ada penyakit di kategori ini.</p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`${chipClass("primary")} mt-5`}
          >
            Tampilkan semua
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default DiseasePage;
