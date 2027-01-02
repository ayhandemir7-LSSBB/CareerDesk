FROM python:3.11-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends fonts-liberation2 tesseract-ocr tesseract-ocr-deu && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py site_icons.py ./
COPY backend/ ./backend/
COPY frontend/ ./frontend/
# Load the packaged UI before Render replaces the running service.
RUN python -B -c "from app import make_app, ROOT, portfolio_covers, portfolio_images, PACKAGED_ALBUMS; assert set(portfolio_covers()) == {*PACKAGED_ALBUMS, 'plus'}; assert all(len(portfolio_images(key)) == 3 for key in PACKAGED_ALBUMS); (ROOT / 'frontend/style.css').read_text(); make_app()"
# Two memory pools instead of up to eight per CPU core. The search threads then leave less unused memory behind.
ENV DESK_CLOUD=1 PYTHONUNBUFFERED=1 MALLOC_ARENA_MAX=2
CMD ["python", "app.py"]
