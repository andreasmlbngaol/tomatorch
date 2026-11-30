"""Class metadata for the ten tomato classes the model was trained on.

Keys must match ``metadata["class_names"]`` inside the checkpoint. Startup
fails if they drift, so a retrained model cannot silently return wrong labels.
"""

from __future__ import annotations

CATALOG: dict[str, dict] = {
    "Tomato___Bacterial_spot": {
        "name": "Bacterial Spot",
        "description": (
            "Penyakit akibat bakteri yang menyebabkan bercak kecil berwarna "
            "cokelat kehitaman pada daun, batang, dan buah tomat. Daun "
            "menguning lalu rontok sehingga pertumbuhan tanaman terganggu."
        ),
        "risk": {"level": "high", "label": "Risiko penyebaran tinggi"},
    },
    "Tomato___Early_blight": {
        "name": "Early Blight",
        "description": (
            "Penyakit jamur yang ditandai bercak cokelat dengan pola lingkaran "
            "konsentris seperti target. Biasanya menyerang daun bagian bawah "
            "lebih dulu dan membuat daun mengering."
        ),
        "risk": {"level": "medium", "label": "Risiko penyebaran sedang"},
    },
    "Tomato___Late_blight": {
        "name": "Late Blight",
        "description": (
            "Penyakit jamur yang berkembang cepat pada kondisi lembap dan "
            "dingin. Bercak cokelat gelap pada daun dan batang dapat membuat "
            "tanaman membusuk dan mati."
        ),
        "risk": {"level": "high", "label": "Risiko penyebaran sangat tinggi"},
    },
    "Tomato___Leaf_Mold": {
        "name": "Leaf Mold",
        "description": (
            "Penyakit jamur dengan bercak kuning pucat di permukaan atas daun "
            "dan lapisan jamur hijau kecokelatan di bagian bawah. Muncul pada "
            "lingkungan dengan kelembapan tinggi."
        ),
        "risk": {"level": "medium", "label": "Risiko penyebaran sedang"},
    },
    "Tomato___Septoria_leaf_spot": {
        "name": "Septoria Leaf Spot",
        "description": (
            "Penyakit jamur dengan bercak kecil cokelat keabu-abuan dan tepi "
            "gelap pada daun. Menyebar dari daun bawah ke seluruh tanaman jika "
            "tidak ditangani."
        ),
        "risk": {"level": "high", "label": "Risiko penyebaran tinggi"},
    },
    "Tomato___Spider_mites Two-spotted_spider_mite": {
        "name": "Spider Mites (Two-spotted)",
        "description": (
            "Hama mikroskopis yang menghisap cairan daun sehingga muncul "
            "bintik kuning kecil. Daun menjadi kering, kusam, dan mudah "
            "rontok, terutama saat cuaca panas dan kering."
        ),
        "risk": {"level": "medium", "label": "Risiko penyebaran sedang"},
    },
    "Tomato___Target_Spot": {
        "name": "Target Spot",
        "description": (
            "Penyakit jamur dengan bercak bulat cokelat berpola seperti target "
            "pada daun. Serangan berat membuat daun menguning, mengering, lalu "
            "rontok."
        ),
        "risk": {"level": "low", "label": "Risiko penyebaran rendah"},
    },
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": {
        "name": "Yellow Leaf Curl Virus",
        "description": (
            "Penyakit virus yang membuat daun menggulung ke atas dan "
            "menguning. Tanaman tumbuh kerdil dan produksi buah menurun "
            "drastis. Penyakit ini disebarkan oleh kutu kebul."
        ),
        "risk": {"level": "high", "label": "Risiko penularan tinggi"},
    },
    "Tomato___Tomato_mosaic_virus": {
        "name": "Tomato Mosaic Virus",
        "description": (
            "Infeksi virus dengan pola mosaik hijau-kuning pada daun. Daun "
            "keriput dan menggulung, pertumbuhan terhambat, dan virus menyebar "
            "lewat alat pertanian, tangan, serta serangga."
        ),
        "risk": {"level": "high", "label": "Risiko penularan tinggi"},
    },
    "Tomato___healthy": {
        "name": "Healthy",
        "description": (
            "Daun tidak menunjukkan gejala penyakit. Pertahankan sirkulasi "
            "udara, kelembapan, dan sanitasi alat agar tanaman tetap sehat."
        ),
        "risk": {"level": "none", "label": "Tanaman sehat"},
    },
}

DEFAULT_RISK = {"level": "medium", "label": "Pantau kondisi tanaman"}


def display_name(class_name_raw: str) -> str:
    entry = CATALOG.get(class_name_raw)
    return entry["name"] if entry else class_name_raw.replace("_", " ").strip()


def risk_for(display: str) -> dict:
    for entry in CATALOG.values():
        if entry["name"] == display:
            return entry["risk"]
    return DEFAULT_RISK
