#!/bin/bash
# Local Apple Silicon demo. No provider subscription or paid API key required.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
root=node_modules/.cache/jimfort-ai
mkdir -p "$root"
fetch(){
  local name="$1" digest="$2" url="$3"
  if [ ! -f "$root/$name" ]; then
    curl --fail --location --retry 2 --output "$root/$name.part" "$url"
    echo "$digest  $root/$name.part" | shasum -a 256 -c -
    mv "$root/$name.part" "$root/$name"
  fi
  echo "$digest  $root/$name" | shasum -a 256 -c -
}
fetch runtime.tar.gz 2aabc6be47f7287c30c734c6af2118a765b8e1db17bde84af3a34c134561d84b https://github.com/ggml-org/llama.cpp/releases/download/b13171/llama-b13171-bin-macos-arm64.tar.gz
fetch model.gguf 6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf
tar -xzf "$root/runtime.tar.gz" -C "$root"
node --env-file=.env.local --input-type=module <<'JS'
import {writeFileSync} from "node:fs"
if(process.env.PT_AI_URL!=="http://127.0.0.1:18451/v1/chat/completions"||!process.env.PT_AI_KEY?.startsWith("jimfort-local-"))throw Error("Set the local PT_AI_URL and a dedicated jimfort-local- token first.")
writeFileSync("node_modules/.cache/jimfort-ai/key", process.env.PT_AI_KEY+"\n",{mode:0o600})
JS
exec "$root/llama-b13171/llama-server" --model "$root/model.gguf" --alias jimfort-qwen --host 127.0.0.1 --port 18451 --api-key-file "$root/key" --ctx-size 4096 --parallel 1 --no-webui
