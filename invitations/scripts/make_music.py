"""Compose les trois boucles musicales du projet (créations originales, synthèse Karplus-Strong).
Usage : python3 scripts/make_music.py   (numpy et ffmpeg requis)"""
import subprocess, sys
from pathlib import Path
import numpy as np

SR = 32000
OUT = Path(__file__).resolve().parent.parent / "public/music"
rng = np.random.default_rng(7)

def pluck(freq, dur, bright=0.5, gain=1.0):
    """Corde pincée : ligne à retard excitée par un bruit, filtrée à chaque tour."""
    n, period = int(SR * dur), SR / freq
    size = int(period)
    buf = rng.uniform(-1, 1, size)
    for _ in range(int(3 - 2 * bright)):
        buf = 0.5 * (buf + np.roll(buf, 1))
    rounds, damp, line = [], 0.5 ** (1 / (freq * 0.55)), buf
    for _ in range(n // size + 1):
        rounds.append(line)
        line = damp * 0.5 * (line + np.roll(line, 1)) * 0.5 + damp * 0.5 * line
    raw = np.concatenate(rounds)
    # Rééchantillonnage : corrige la justesse perdue par la période entière.
    t = np.arange(n) * size / period
    x = np.interp(t, np.arange(len(raw)), raw)
    env = np.minimum(1, np.arange(n) / 60) * np.minimum(1, (n - np.arange(n)) / (0.05 * SR))
    return gain * x * env

def drum(kind, gain):
    n = int(SR * (0.5 if kind == "dum" else 0.12))
    t = np.arange(n) / SR
    if kind == "dum":
        return gain * np.sin(2 * np.pi * (78 * t + 9 * (1 - np.exp(-t * 28)))) * np.exp(-t * 9)
    noise = np.diff(rng.normal(size=n + 1))
    return gain * 0.35 * noise * np.exp(-t * 55)

def midi(m):
    return 440 * 2 ** ((m - 69) / 12)

def render(name, beat, bars, melody, bass, rhythm, bright):
    beats = 4 * bars
    total = int(SR * beat * beats)
    mix = np.zeros(total)
    def add(x, at):
        i = (int(at * beat * SR) + np.arange(len(x))) % total  # la fin déborde sur le début : boucle sans coupure
        np.add.at(mix, i, x)
    pos = 0.0
    while pos < beats:
        for note, length in melody:
            if pos >= beats: break
            if note is not None:
                add(pluck(midi(note), min(2.6, length * beat + 1.4), bright, 0.5), pos + rng.uniform(-.008, .008))
                if length >= 1.5:  # trémolo discret, geste de l'oud
                    add(pluck(midi(note), 1.0, bright, 0.16), pos + length * 0.66)
            pos += length
    for bar in range(bars):
        for off, idx in ((0, 0), (2, 1)):
            add(pluck(midi(bass[bar % len(bass)] + (0 if idx == 0 else 7)), 2.8, 0.1, 0.42), bar * 4 + off)
        for off, kind, g in rhythm:
            add(drum(kind, g), bar * 4 + off)
    wet = mix.copy()
    for d, g in ((0.031, .28), (0.047, .22), (0.083, .16), (0.131, .11), (0.211, .07)):
        wet += g * np.roll(mix, int(d * SR))
    wet *= 0.82 / np.max(np.abs(wet))
    pcm = (wet * 32767).astype("<i2").tobytes()
    OUT.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-codec:a", "libmp3lame", "-b:a", "80k", "-metadata", f"title={name}", str(OUT / f"{name}.mp3")], input=pcm, check=True)
    print(name, round(total / SR, 1), "s")

# riad : majeur doux sur ré
render("riad", 0.62, 16, [(74,1),(78,1),(81,1.5),(79,.5),(78,1),(76,1),(74,2),(76,1),(78,1),(79,1.5),(78,.5),(76,2),(73,2),
       (74,1),(73,1),(71,1.5),(69,.5),(71,1),(74,1),(76,2),(78,.5),(76,.5),(74,1),(73,1),(76,1),(74,4)],
       [50, 50, 55, 57, 47, 55, 57, 50], [(0, "dum", .22)], 0.4)
# hijaz : ré mib fa# sol la sib do
render("hijaz", 0.72, 14, [(74,1.5),(75,.5),(78,2),(79,1),(78,1),(75,1),(74,1),(75,.5),(74,.5),(72,1),(74,2),
       (81,1.5),(82,.5),(81,1),(79,1),(78,1),(79,.5),(78,.5),(75,2),(78,1),(75,1),(74,4)],
       [50, 50, 43, 50, 51, 48, 50], [(0, "dum", .28)], 0.5)
# fete : mineur, cycle à percussions
render("fete", 0.42, 24, [(69,.5),(72,.5),(74,1),(76,.5),(74,.5),(72,1),(74,.5),(76,.5),(77,1),(76,2),(79,.5),(77,.5),(76,1),(74,.5),(76,.5),(72,1),
       (74,.5),(72,.5),(71,1),(69,2)], [45, 45, 50, 52, 45, 48, 52, 45],
       [(0,"dum",.55),(.5,"tak",.3),(1.5,"tak",.38),(2,"dum",.45),(3,"tak",.42),(3.5,"tak",.2)], 0.6)
