from __future__ import annotations

import math
import random
import wave
from pathlib import Path

sample_rate = 44100
duration = 0.85
count = int(sample_rate * duration)
rng = random.Random(1907)
out = []

for i in range(count):
    t = i / sample_rate
    # Fast transient followed by a low rumble and a short crackle tail.
    attack = min(1.0, t / 0.012)
    decay = math.exp(-4.8 * t)
    low = math.sin(2 * math.pi * (58 - 24 * t) * t) * 0.62
    sub = math.sin(2 * math.pi * 31 * t + 0.4 * math.sin(2 * math.pi * 7 * t)) * 0.28
    noise = (rng.random() * 2 - 1) * math.exp(-18 * t) * 0.42
    crackle = (rng.random() * 2 - 1) * math.exp(-8 * max(0, t - 0.06)) * (1 if t > 0.06 else 0) * 0.12
    sample = attack * (low + sub + noise + crackle) * decay
    # Gentle fade protects against clicks at the tail.
    if t > duration - 0.08:
        sample *= (duration - t) / 0.08
    out.append(max(-1.0, min(1.0, sample)))

path = Path(__file__).resolve().parents[1] / "assets" / "audio" / "explosion.wav"
path.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(path), "wb") as wav:
    wav.setnchannels(1)
    wav.setsampwidth(2)
    wav.setframerate(sample_rate)
    wav.writeframes(b"".join(int(value * 32767).to_bytes(2, "little", signed=True) for value in out))
print(path)
