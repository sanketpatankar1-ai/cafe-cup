#!/bin/zsh
cd "$(dirname "$0")" || exit 1
python3 runtime.py
python3 build.py || exit 1
python3 serve.py &
server=$!
trap 'kill "$server" 2>/dev/null' EXIT
for attempt in {1..30}; do
  if ! kill -0 "$server" 2>/dev/null; then exit 1; fi
  if curl -fsS http://127.0.0.1:5111/menu -o /dev/null 2>/dev/null; then
    open http://127.0.0.1:5111/
    wait "$server"
    exit
  fi
  sleep 0.2
done
