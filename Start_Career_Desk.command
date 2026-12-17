#!/bin/zsh
set -eu
cd "$(dirname "$0")"
PY=/opt/anaconda3/envs/bootcamp-env/bin/python
if [[ ! -x "$PY" ]]; then
  PY=.venv/bin/python
  if [[ ! -x "$PY" ]]; then
    python3 -m venv .venv
    "$PY" -m pip install -r requirements.txt
  fi
fi
export GRADIO_SERVER_PORT=7863
echo "Career Desk is starting in your browser. Close this window to stop the app."
exec "$PY" app.py --open
