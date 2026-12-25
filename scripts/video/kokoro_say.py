# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "kokoro==0.9.4", "misaki[en]==0.9.4", "torch>=2.6,<2.9", "transformers>=4.50,<5", "soundfile>=0.13", "faster-whisper==1.2.1",
#   "en-core-web-sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl",
# ]
# ///
"""Speaks lines with Kokoro-82M, or listens to them with Whisper. Both run on this computer and need no account.

  uv run scripts/video/kokoro_say.py say     reads [{"voice", "text", "file"}] as JSON from standard input, writes WAV files
  uv run scripts/video/kokoro_say.py listen  reads [{"file"}], prints what it heard in each one
"""
import json
import os
import subprocess
import sys

os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
REPO, REVISION = "hexgrad/Kokoro-82M", "f3ff3571791e39611d31c381e3a41a3af07b4987"


def say(jobs):
    import numpy as np
    import soundfile
    from huggingface_hub import hf_hub_download
    from kokoro import KModel, KPipeline

    get = lambda name: hf_hub_download(REPO, name, revision=REVISION)
    model = KModel(repo_id=REPO, config=get("config.json"), model=get("kokoro-v1_0.pth")).eval()
    pipeline = KPipeline(lang_code="a", repo_id=REPO, model=model)
    for job in jobs:
        parts = list(pipeline(job["text"], voice=get(f"voices/{job['voice']}.pt"), speed=1))
        soundfile.write(job["file"], np.concatenate([part.audio.numpy() for part in parts]), 24000)
        print(json.dumps({"file": job["file"], "phonemes": " ".join(part.phonemes for part in parts)}, ensure_ascii=False))


def listen(jobs):
    import numpy as np
    from faster_whisper import WhisperModel

    whisper = WhisperModel("small.en", device="cpu", compute_type="int8")
    # Whisper likes to write "$2,515". Without digits and signs it must write the words that it hears.
    signs = [i for text, i in whisper.hf_tokenizer.get_vocab().items() if any(c in "0123456789$%" for c in text) and not text.startswith("<|")]
    for job in jobs:
        sound = subprocess.run(["ffmpeg", "-v", "error", "-i", job["file"], "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
        audio = np.frombuffer(sound, dtype=np.float32)
        hear = lambda skip: " ".join(part.text.strip() for part in whisper.transcribe(audio, language="en", beam_size=5, suppress_tokens=skip, condition_on_previous_text=False)[0])
        print(json.dumps({"file": job["file"], "heard": hear([-1, *signs]), "with_digits": hear([-1])}))


{"say": say, "listen": listen}[sys.argv[1]](json.load(sys.stdin))
