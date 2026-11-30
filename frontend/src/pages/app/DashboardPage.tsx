import { Link } from "react-router-dom";
import { buttonClass } from "../../components/ui/classes";

const facts = [
  { value: "98%", label: "Akurasi validasi" },
  { value: "10", label: "Kelas penyakit" },
];

const steps = [
  {
    title: "Unggah foto",
    text: "Pilih file dari perangkat atau ambil foto langsung lewat kamera.",
  },
  {
    title: "Model membaca pola",
    text: "Gambar dibandingkan dengan sepuluh kelas kondisi daun tomat.",
  },
  {
    title: "Baca hasil",
    text: "Lihat kelas teratas, tingkat risiko, dan saran penanganannya.",
  },
];

const tips = [
  {
    title: "Cahaya cukup",
    text: "Hindari bayangan berat. Cahaya alami pagi biasanya paling membantu.",
  },
  {
    title: "Fokus pada daun",
    text: "Isi frame dengan daun yang menunjukkan gejala, bukan seluruh tanaman.",
  },
  {
    title: "Satu gejala per foto",
    text: "Ambil beberapa foto bila gejala tersebar di beberapa bagian daun.",
  },
];

function DashboardPage() {
  return (
    <div className="pb-20 pt-8 md:pt-10">
      <section className="rounded-[2rem] bg-primary-container px-6 py-10 text-on-primary-container md:px-10 md:py-12">
        <h1 className="display-page max-w-3xl text-balance">Deteksi penyakit daun tomat</h1>

        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-on-primary-container/85">
          Unggah satu foto daun untuk melihat kemungkinan penyakit, tingkat risiko, dan
          langkah penanganannya.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/classification" className={buttonClass("primary", "lg")}>
            Unggah foto
          </Link>

          <Link to="/history" className={buttonClass("onContainer", "lg")}>
            Lihat riwayat
          </Link>
        </div>

        <dl className="mt-10 grid grid-cols-2 gap-4 border-t border-on-primary-container/20 pt-7">
          {facts.map((fact) => (
            <div key={fact.label} className="flex flex-col-reverse">
              <dt className="mt-1 text-xs text-on-primary-container/70 sm:text-sm">
                {fact.label}
              </dt>
              <dd className="text-2xl font-semibold tracking-tight sm:text-4xl">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-6 rounded-[2rem] bg-surface-low px-6 py-10 md:px-10 md:py-12">
        <div className="grid gap-12 md:grid-cols-2 md:gap-16">
          <div>
            <h2 className="display-section text-primary">Cara kerja</h2>

            <ol className="mt-7 border-t border-outline/30">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-5 border-b border-outline/30 py-5">
                  <span className="w-4 shrink-0 pt-0.5 text-sm tabular-nums text-on-surface-variant">
                    {index + 1}.
                  </span>
                  <div>
                    <h3 className="font-semibold">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant">
                      {step.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h2 className="display-section text-tertiary">Tips foto</h2>

            <ul className="mt-7 border-t border-outline/30">
              {tips.map((tip) => (
                <li key={tip.title} className="flex gap-5 border-b border-outline/30 py-5">
                  <span aria-hidden="true" className="flex w-4 shrink-0 justify-center pt-2">
                    <span className="h-1 w-1 rounded-full bg-on-surface-variant" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{tip.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant">
                      {tip.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

export default DashboardPage;
