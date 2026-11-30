"""Gemini streaming for disease description and treatment."""

from __future__ import annotations

from google import genai

from . import config

DESCRIBE_PROMPT = """Kamu adalah asisten pertanian ahli. Jelaskan penyakit "{disease}" pada tanaman tomat.

Aturan ketat:
- Langsung mulai dengan penjelasan, TANPA pembuka seperti "Berikut adalah", "Tentu", "Baik", atau sejenisnya
- Gunakan Bahasa Indonesia yang jelas dan mudah dipahami petani
- HANYA bahas: penyebab, gejala, dan dampak
- JANGAN bahas penanganan atau pencegahan di sini
- Format menggunakan markdown dengan heading dan bullet point
- Setiap section maksimal 2-3 bullet point saja, singkat dan padat

Struktur jawaban:
## Penyebab
## Gejala
## Dampak"""

TREATMENT_PROMPT = """Kamu adalah asisten pertanian ahli. Jelaskan langkah penanganan penyakit "{disease}" pada tanaman tomat.

Aturan ketat:
- Langsung mulai dengan penjelasan, TANPA pembuka seperti "Berikut adalah", "Tentu", "Baik", atau sejenisnya
- Gunakan Bahasa Indonesia yang jelas dan mudah dipahami petani
- HANYA bahas: tindakan segera, pengobatan, dan pencegahan penyebaran
- JANGAN mengulang penyebab atau gejala penyakit
- Format menggunakan markdown dengan heading dan bullet point
- Setiap section maksimal 2-3 bullet point saja, singkat dan padat
- Tulis langkah-langkah secara praktis dan actionable

Struktur jawaban:
## Tindakan Segera
## Pengobatan
## Pencegahan Penyebaran"""

_client: genai.Client | None = None


def is_configured() -> bool:
    return bool(config.GEMINI_API_KEY)


def _get_client() -> genai.Client:
    global _client
    if not is_configured():
        raise RuntimeError("GEMINI_API_KEY is not configured")
    if _client is None:
        _client = genai.Client(api_key=config.GEMINI_API_KEY)
    return _client


def stream(prompt: str):
    response = _get_client().models.generate_content_stream(
        model=config.GEMINI_MODEL,
        contents=prompt,
    )
    for chunk in response:
        text = getattr(chunk, "text", None)
        if text:
            yield text


def describe(disease: str):
    return stream(DESCRIBE_PROMPT.format(disease=disease))


def treatment(disease: str):
    return stream(TREATMENT_PROMPT.format(disease=disease))
