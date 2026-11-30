import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as React from "react";
import client from "../../api/client";
import { Button } from "../../components/ui/Button";
import { buttonClass } from "../../components/ui/classes";
import { Icon } from "../../components/ui/Icon";
import { PageHeader } from "../../components/ui/PageHeader";

const photoTips = [
  {
    title: "Cahaya cukup",
    text: "Ambil foto di tempat terang, tanpa bayangan berat.",
  },
  {
    title: "Fokus ke daun",
    text: "Isi frame dengan daun yang menunjukkan gejala.",
  },
  {
    title: "Jangan terpotong",
    text: "Pastikan seluruh bagian daun yang bermasalah terlihat.",
  },
];

export default function ClassificationPage() {
  const navigate = useNavigate();

  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const handleFile = (f: File | undefined) => {
    if (!f) return;
    setFile(f);
    setError(null);
    setPreview(URL.createObjectURL(f));
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }, []);

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const onDragLeave = () => setDragging(false);

  const handleDetect = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const res = await client.post("/predict", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      navigate("/detection", { state: res.data });
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response: { data: { error: string } } };
        setError(axiosErr.response?.data?.error ?? "Terjadi kesalahan");
      } else {
        setError("Gagal menghubungi server. Silakan coba lagi nanti.");
      }
    } finally {
      setLoading(false);
    }
  };

  const openCamera = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setCameraError(null);
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setCameraError("Kamera tidak dapat diakses. Periksa izin browser.");
    }
  };

  const closeCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setShowCamera(false);
    setCameraError(null);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const f = new File([blob], `foto_${Date.now()}.jpg`, { type: "image/jpeg" });
      handleFile(f);
      closeCamera();
    }, "image/jpeg");
  };

  return (
    <div>
      <PageHeader
        title="Unggah foto daun"
        description="Satu foto yang jelas cukup. Format JPG, PNG, atau WEBP, maksimal 5 MB."
      />

      <div className="grid gap-6 pb-24 lg:grid-cols-[1.45fr_0.55fr]">
        <section className="flex flex-col">
          {error ? (
            <div className="mb-4 flex items-start gap-3 rounded-2xl bg-error-container px-4 py-3 text-sm text-error">
              <Icon name="error" size={20} />
              <span>{error}</span>
            </div>
          ) : null}

          <div
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            className={`relative flex min-h-[420px] flex-1 flex-col items-center justify-center overflow-hidden rounded-[1.5rem] border border-dashed px-5 py-10 text-center transition-colors ${
              dragging
                ? "border-primary bg-primary-container/30"
                : "border-primary/40 bg-surface-low"
            } ${loading ? "pointer-events-none opacity-70" : ""}`}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />

            {preview ? (
              <div className="flex w-full max-w-md flex-col items-center gap-5">
                <img
                  src={preview}
                  alt="Pratinjau daun"
                  className="max-h-64 w-auto rounded-2xl border border-outline/40 object-contain"
                />

                <p className="max-w-full truncate text-sm font-medium text-on-surface-variant">
                  {file?.name}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setPreview(null);
                      setError(null);
                    }}
                    className={`${buttonClass("text", "sm")} text-on-surface-variant`}
                  >
                    <Icon name="delete" size={18} />
                    Hapus gambar
                  </button>

                  <Button
                    size="md"
                    onClick={handleDetect}
                    disabled={loading}
                    icon={loading ? "progress_activity" : "biotech"}
                    className={loading ? "[&_.m3-icon]:animate-spin" : ""}
                  >
                    {loading ? "Mendeteksi..." : "Deteksi sekarang"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <span
                  className={`m3-shape-morph flex h-20 w-20 items-center justify-center ${
                    dragging
                      ? "rounded-[2.5rem] bg-primary text-on-primary"
                      : "rounded-t-[2.5rem] rounded-b-[1.25rem] bg-primary-container text-on-primary-container"
                  }`}
                >
                  <Icon name="upload" size={34} />
                </span>

                <h2 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
                  Tarik gambar ke sini
                </h2>

                <p className="mt-3 max-w-sm text-sm leading-relaxed text-on-surface-variant sm:text-base">
                  atau pilih file dari perangkat. Format JPG, PNG, atau WEBP dengan ukuran
                  maksimal 5 MB.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Button
                    size="lg"
                    icon="folder_open"
                    onClick={(e) => {
                      e.stopPropagation();
                      inputRef.current?.click();
                    }}
                  >
                    Pilih file
                  </Button>

                  <Button
                    size="lg"
                    variant="tonal"
                    icon="photo_camera"
                    onClick={openCamera}
                  >
                    Buka kamera
                  </Button>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <div className="rounded-[1.5rem] bg-surface-container p-6">
            <h2 className="text-lg font-semibold text-tertiary">Tips foto</h2>

            <ul className="mt-3 divide-y divide-outline/30">
              {photoTips.map((tip) => (
                <li key={tip.title} className="py-4 first:pt-1 last:pb-0">
                  <p className="text-sm font-medium">{tip.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-on-surface-variant">
                    {tip.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[1.5rem] bg-secondary-container p-6 text-on-secondary-container">
            <p className="text-sm leading-relaxed">
              Hasil model adalah alat bantu, bukan diagnosis akhir. Untuk serangan berat,
              tetap konsultasikan dengan penyuluh pertanian setempat.
            </p>
          </div>
        </aside>
      </div>

      {showCamera ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4"
          onClick={closeCamera}
        >
          <div
            className="flex w-full max-w-lg flex-col overflow-hidden rounded-[2rem] border border-outline/40 bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline/30 px-5 py-4">
              <span className="text-sm font-semibold">Ambil foto daun</span>
              <button
                type="button"
                onClick={closeCamera}
                aria-label="Tutup kamera"
                className="m3-focus m3-icon-morph flex h-9 w-9 items-center justify-center rounded-[1.125rem] text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
              >
                <Icon name="close" size={22} />
              </button>
            </div>

            <div className="relative min-h-[280px] bg-black">
              {cameraError ? (
                <div className="flex min-h-[280px] items-center justify-center px-6 text-center text-sm text-error">
                  {cameraError}
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="max-h-[360px] w-full object-cover"
                />
              )}
            </div>

            {!cameraError ? (
              <div className="flex justify-center bg-surface py-5">
                <button
                  type="button"
                  onClick={capturePhoto}
                  aria-label="Ambil foto"
                  className="m3-focus flex h-16 w-16 items-center justify-center rounded-full border-4 border-primary bg-surface"
                >
                  <span className="h-11 w-11 rounded-full bg-primary" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
