"""Generate candidates only; never replace the published MP3 files in CI."""
import hashlib
import json
from pathlib import Path
import subprocess
import wave
from huggingface_hub import hf_hub_download
from faster_whisper import WhisperModel
try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:
    from piper import PiperVoice, SynthesisConfig

folder = "ru/ru_RU/dmitri/medium/"
base = "ru_RU-dmitri-medium.onnx"
repo = "diffusionstudio/piper-voices"
model = hf_hub_download(repo_id=repo, filename=folder + base)
config = hf_hub_download(repo_id=repo, filename=folder + base + ".json")
for name, path, expected in [(base, model, "589ccc91745a1e2353508ff62c5941b7"), (base+".json", config, "4eaf0d090190ecb8d958d40c76fd85e8")]:
    assert hashlib.md5(Path(path).read_bytes()).hexdigest() == expected, f"Voice file changed: {name}"
voice = PiperVoice.load(model, config_path=config)
scripts = {
    "glory": "Орден Славы. Его учредили восьмого ноября тысяча девятьсот сорок третьего года. Орден имел три степени. Награждение начиналось с третьей степени, затем присваивались вторая и первая. Знак представляет собой пятиконечную звезду. В центре изображена Спасская башня, а лента состоит из оранжевых и чёрных полос. Такая гамма напоминает дореволюционные Георгиевские награды, но у ордена Славы был собственный статут. Дополнительные сведения и источники доступны в карточке музея.",
    "red-star": "Орден Красной Звезды. Его учредили шестого апреля тысяча девятьсот тридцатого года, одновременно с орденом Ленина. Орденом отмечали заслуги в обороне страны и обеспечении её безопасности как в военное, так и в мирное время. Знак представляет собой красную пятиконечную звезду. В центре расположен серебряный рельеф. Знак крепился непосредственно к одежде. Материалы и источники приведены в карточке экспоната.",
    "rf-hero": "Медаль «Золотая Звезда» Героя Российской Федерации. Двадцатого марта тысяча девятьсот девяносто второго года законом Российской Федерации были учреждены звание Героя Российской Федерации и медаль как знак особого отличия. Золотая пятиконечная звезда соединена с прямоугольной колодкой. Лента колодки имеет цвета российского флага. Ознакомиться с официальным описанием медали можно в разделе источников.",
    "rf-hero-labour": "Медаль Героя Труда Российской Федерации. Звание установлено двадцать девятого марта две тысячи тринадцатого года. Оно отмечает особые трудовые заслуги и выдающиеся достижения в государственной, общественной и хозяйственной деятельности. Золотая звезда украшена изображением государственного герба Российской Федерации. Первое вручение состоялось первого мая две тысячи тринадцатого года. Описание и документы доступны в карточке экспоната."
}
out = Path("narration-candidates")
out.mkdir(exist_ok=True)
asr = WhisperModel("small", device="cpu", compute_type="int8")
report = {}
for key, text in scripts.items():
    wav = out / (key + ".wav")
    mp3 = out / (key + ".mp3")
    with wave.open(str(wav), "wb") as file:
        voice.synthesize_wav(text, file, syn_config=SynthesisConfig(length_scale=1.28, noise_scale=0.5, noise_w_scale=0.333))
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-codec:a","libmp3lame","-b:a","64k",str(mp3)],check=True)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(mp3),"-f","null","-"],check=True)
    wav.unlink()
    segments, info = asr.transcribe(str(mp3), language="ru", beam_size=3)
    report[key] = {"expected":text,"duration":info.duration,"asr":" ".join(s.text.strip() for s in segments),"sha256":hashlib.sha256(mp3.read_bytes()).hexdigest()}
    print("CANDIDATE",key,"duration",info.duration,flush=True)
(out / "candidate-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
