<div align="center">

# Tomatorch

**A tomato leaf checkup that runs on your own machine.**

[![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.14-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)](https://pytorch.org/)
[![EfficientNetV2](https://img.shields.io/badge/EfficientNetV2-M-2E7D32?style=for-the-badge)](https://arxiv.org/abs/2104.00298)
[![Flask](https://img.shields.io/badge/Flask-3.1-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Bun](https://img.shields.io/badge/Bun-1.4-FBF0DF?style=for-the-badge&logo=bun&logoColor=black)](https://bun.sh/)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](./LICENSE)

<img src="docs/images/hero.png" alt="Tomatorch dashboard" width="900">

</div>

Tomatorch looks at one photo of a tomato leaf and tells you what is probably wrong with it. Ten conditions, three guesses, a risk level, and a short write-up you can read in a minute. The prediction runs locally on CPU. No account, no photo sent to somebody else's server.

It started life as a notebook project and grew a face: a PyTorch model, a small Flask API, and a React app that hides all of that behind a drop zone.

## What it does

- **One photo, ten answers.** Bacterial spot, early blight, late blight, leaf mold, septoria, spider mites, target spot, yellow leaf curl, mosaic virus, and healthy.
- **Three guesses, not one.** The top class comes with a confidence bar, and the next two show up when the model is not sure.
- **A risk level.** High, medium, low, or none, so you know whether to act today or just keep an eye on the plant.
- **A readable explanation.** Causes, symptoms, and impact, split into three columns instead of one wall of text.
- **Treatment steps.** What to do now, what to apply, and how to keep it from spreading.
- **History.** Every prediction is saved with its photo. Click a row to reopen the whole result.
- **A field guide.** All ten conditions with photos, short descriptions, and risk badges you can filter.
- **Light and dark.** Follows your system by default, and the switch grows a circle out of the corner.

## How you use it

| You do | What happens |
|---|---|
| Open the app | Dashboard with the two numbers that matter: 98% accuracy, 10 classes |
| Drop a leaf photo | Preview shows up, then you hit **Deteksi sekarang** |
| Wait a moment | Class, confidence bar, risk chip, and the other two guesses |
| Scroll down | Causes, symptoms, and impact |
| Ask for treatment | Steps stream in below the explanation |
| Check history | Every result, newest first, opens in place |

<img src="docs/images/upload.png" alt="Upload page" width="900">

## The result page

<img src="docs/images/result.png" alt="Result page with a 93% prediction" width="900">

The left side keeps the photo you sent. The right side is the part you came for: the class, how sure the model is, and a risk badge. Under that, the write-up is split into three columns so you can read the part you need and skip the rest.

The text comes from Gemini and streams in as it is generated, so the page never sits on a spinner. No API key? The prediction still works, and the page tells you the write-up is unavailable.

## The model

EfficientNetV2-M, fine-tuned on the tomato half of PlantVillage.

| Metric | Score |
|---|---|
| Test accuracy | 98.3% |
| Balanced accuracy | 97.9% |
| Macro F1 | 97.9% |
| Test images | 1,811 |

Training ran in two phases. Phase one froze the backbone and trained the head. Phase two unfroze the last 20% of the backbone and dropped the learning rate to 1e-5. Both used bfloat16 mixed precision, early stopping on validation macro F1, and an RTX 3050 with 6 GB of VRAM. The checkpoint in `notebooks/artifacts/models/` is the phase two winner at epoch 65.

The dataset holds 18,146 images split into 14,520 train, 1,815 validation, and 1,811 test. Splits are stratified, and duplicates were checked before training.

### Get the checkpoint

The weights are 204 MB, so they do not live in this repo. Download the file from
[Google Drive](https://drive.google.com/file/d/1pr0n12ooX4mRnbMhRXsbEdA3UjBZLGs2/view?usp=sharing)
and save it as:

```
notebooks/artifacts/models/efficientnet_v2_m_best.pth
```

With `gdown`:

```bash
gdown --id 1pr0n12ooX4mRnbMhRXsbEdA3UjBZLGs2 -O notebooks/artifacts/models/efficientnet_v2_m_best.pth
```

Running `notebooks/04_training.ipynb` yourself writes the same file.

The dataset is not in the repo either. The notebooks expect PlantVillage at
`data/PlantVillage-Dataset/raw/color`, from the
[official PlantVillage repository](https://github.com/spMohanty/PlantVillage-Dataset).

## Stack

| Layer | What is in it |
|---|---|
| Model | PyTorch 2.14, torchvision 0.29, EfficientNetV2-M at 224 px |
| API | Flask 3.1, gunicorn, SQLite, Pillow |
| Text | Gemini 3.5 Flash Lite, streamed over SSE |
| Web | React 19, Vite 8, Tailwind 4, React Router 7, Material 3 Expressive |
| Tooling | Bun 1.4 |
| Box | Docker Compose, nginx, CPU only |

## Run it

```bash
docker compose up --build
```

Open `http://localhost:5173`. The frontend container serves the built app and proxies `/api` to Flask, so there is only one port to remember. The API also listens on `http://localhost:5000` if you want to poke it directly.

### Settings

Copy `backend/.env.example` to `backend/.env` and fill in what you need.

| Variable | Default | What it does |
|---|---|---|
| `GEMINI_API_KEY` | empty | Turns on the written explanation and treatment |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Which Gemini model writes the text |
| `DEVICE` | `auto` | Picks CUDA when available, CPU otherwise |
| `TOP_K` | `3` | How many guesses come back |
| `MIN_CONFIDENCE` | `0.05` | Drops guesses below this |
| `MAX_UPLOAD_MB` | `5` | Upload limit |
| `CORS_ORIGINS` | `http://localhost:5173` | Who may call the API |

### Without Docker

You need Python 3.12, `uv`, and Bun 1.4 or newer.

```bash
uv sync --group backend
uv run python -m backend.wsgi
```

In another terminal:

```bash
cd frontend
bun install
bun run dev
```

Vite proxies `/api` to port 5000, so the app behaves the same as it does in Docker.

## API

| Method | Path | What it returns |
|---|---|---|
| `POST` | `/api/predict` | Top three classes, inference time, risk, image URL |
| `GET` | `/api/predict/history` | Every saved prediction |
| `GET` | `/api/predict/history/<id>` | One prediction |
| `GET` | `/api/uploads/<id>` | The stored image |
| `GET` | `/api/predict/describe` | SSE stream with causes, symptoms, impact |
| `GET` | `/api/predict/treatment` | SSE stream with treatment steps |
| `GET` | `/api/diseases` | The ten-class catalog |
| `GET` | `/api/health` | Model name, class count, device |

`/api/predict` takes a multipart form with one field, `image`.

## Project layout

```
backend/      Flask app, inference, SQLite history, Gemini streaming
frontend/     React app, Vite, Tailwind
notebooks/    data wrangling, EDA, training, evaluation, inference
data/         PlantVillage subset, splits, dataset reports
docs/images/  screenshots used here
docker-compose.yml
```

## More screens

| History | Field guide |
|---|---|
| <img src="docs/images/history.png" alt="History page with an expanded result" width="420"> | <img src="docs/images/diseases.png" alt="Disease guide" width="420"> |

## Notes

- PlantVillage photos are clean and evenly lit. A phone photo in the field is messier, and the confidence will show it.
- The model says "probably". It is a second opinion, not a lab test.
- The explanation is generated text. Check anything you plan to spray.
- The interface is in Indonesian.
- History lives in a SQLite file inside the `history-data` volume, so `docker compose down -v` wipes it.
- Serving runs on CPU. Training needed the GPU, inference does not.

## Credits

- PlantVillage dataset by David Hughes and Marcel Salathé.
- Google Sans Flex, under the SIL Open Font License 1.1.
- Material Symbols Rounded icons, Apache 2.0.
- Gemini for the write-ups.

## License

MIT. See [LICENSE](./LICENSE).
