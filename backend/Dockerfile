FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_NO_CACHE=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=ghcr.io/astral-sh/uv:0.12.24 /uv /uvx /bin/

WORKDIR /app

COPY pyproject.toml uv.lock ./

RUN uv venv /app/.venv \
    && uv export --frozen --no-dev --group backend --no-emit-project --no-hashes --format requirements-txt \
       | grep -v -E '^(torch|torchvision|nvidia|triton|polars|pandas|scipy|scikit-learn|matplotlib|seaborn|tqdm|imagehash|pytest|pluggy|iniconfig|pygments)' > /tmp/requirements.txt \
    && uv pip install --python /app/.venv/bin/python -r /tmp/requirements.txt \
    && uv pip install --python /app/.venv/bin/python --index-url https://download.pytorch.org/whl/cpu \
       torch==2.14.0 torchvision==0.29.0 \
    && rm -rf /tmp/requirements.txt /bin/uv /bin/uvx \
    && mkdir -p /app/backend/data \
    && useradd --create-home --uid 1000 appuser \
    && chown -R appuser:appuser /app

COPY --chown=appuser:appuser backend ./backend

USER appuser

ENV PATH="/app/.venv/bin:$PATH"

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/api/health')" || exit 1

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "1", "--threads", "4", "--timeout", "180", "backend.wsgi:app"]
