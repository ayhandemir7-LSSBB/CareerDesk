FROM python:3.11-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends fonts-liberation2 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py jobs.py discovery.py schedule.py mailer.py documents.py engine.js desk.js style.css ./
ENV DESK_CLOUD=1 PYTHONUNBUFFERED=1
CMD ["python", "app.py"]
