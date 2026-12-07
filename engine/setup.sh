#!/usr/bin/env bash
# One-time setup on a fresh machine (cloud runner or new session). Safe to re-run.
set -e
cd "$(dirname "$0")"
pip install -q kokoro-onnx soundfile numpy
npm install --silent
mkdir -p models
[ -f models/kokoro-v1.0.onnx ] || curl -sL -o models/kokoro-v1.0.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
[ -f models/voices-v1.0.bin ] || curl -sL -o models/voices-v1.0.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
echo "setup complete"
