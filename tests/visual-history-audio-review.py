"""Transcription aid for existing active museum narration, not a listening verdict."""
import json
from pathlib import Path
from faster_whisper import WhisperModel

paths = {
    "glory": "audio-glory.mp3",
    "red-star": "audio-red-star.mp3",
    "rf-hero": "hero-rf-gold-star.mp3",
    "rf-hero-labour": "audio-rf-hero-labour.mp3",
}
out = Path("audit-output")
out.mkdir(exist_ok=True)
model = WhisperModel("base", device="cpu", compute_type="int8")
result = {}
for key, path in paths.items():
    segments, info = model.transcribe(path, language="ru", beam_size=3)
    result[key] = {"duration": info.duration,
                   "segments": [{"start": s.start, "end": s.end, "text": s.text.strip(), "avg_logprob": s.avg_logprob}
                                for s in segments]}
    print("TRANSCRIPTION", key, "segments", len(result[key]["segments"]), flush=True)
    (out / "active-audio-transcripts.json").write_text(json.dumps(result, ensure_ascii=False, indent=2))
# Recognized words and timings are evidence for follow-up, not a verdict on accuracy or pronunciation.
