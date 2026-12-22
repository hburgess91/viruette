"""Read every public recording once and write what the visualizers move to: /viz/<file>.json beside the audio.

  d    duration (s)            bpm   tempo
  b    beat times (s)          bar   index of the first beat of the first full bar (beats come in fours)
  s    sections [start, end, kind, energy 0-99]; kind: intro, verse, chorus, bridge, peak, outro
  e    loudness, ten readings a second, 0-99
  h    hits: the strongest attacks (s)
Choruses are found the plain way: the song is cut where its sound changes, and the louder parts that come back
(that sound like another part of the same song) are the choruses. Run: python3 tools/analyse_songs.py site/static/media/{audio,demos}
"""
import sys, os, json, glob, warnings, subprocess
import numpy as np, librosa
warnings.filterwarnings('ignore')
OUT = os.path.join(os.path.dirname(__file__), '..', 'site', 'static', 'viz')

def analyse(path):
    sr = 22050
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32).copy()
    d = len(y) / sr
    hop = 512
    tempo, beats = librosa.beat.beat_track(y=y, sr=sr, hop_length=hop, units='frames')
    tempo = float(np.atleast_1d(tempo)[0])
    bt = librosa.frames_to_time(beats, sr=sr, hop_length=hop)
    rms = librosa.feature.rms(y=y, hop_length=hop)[0]
    times = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
    lo, hi = np.percentile(rms, 5), np.percentile(rms, 98)
    norm = np.clip((rms - lo) / max(hi - lo, 1e-9), 0, 1)
    grid = np.arange(0, d, 0.1)
    env = np.interp(grid, times, norm)
    env = np.convolve(env, np.ones(3) / 3, 'same')
    onset = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
    pk = librosa.util.peak_pick(onset, pre_max=10, post_max=10, pre_avg=40, post_avg=40, delta=np.percentile(onset, 97) * 0.5, wait=20)
    hits = librosa.frames_to_time(pk, sr=sr, hop_length=hop)
    # which beat starts the bars: the one of each four where attacks are strongest on average
    ons_b = onset[np.clip(beats, 0, len(onset) - 1)] if len(beats) else np.array([])
    bar = int(np.argmax([ons_b[i::4].mean() if len(ons_b[i::4]) else 0 for i in range(4)])) if len(ons_b) >= 8 else 0
    # sections
    secs = []
    if len(beats) > 16:
        chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop)
        mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13, hop_length=hop)
        feat = np.vstack([librosa.util.normalize(chroma, axis=0), mfcc / (np.abs(mfcc).max() + 1e-9), norm[None, :chroma.shape[1]] * 2])
        bs = librosa.util.sync(feat, beats, aggregate=np.median)
        k = int(np.clip(round(d / 22), 3, 12))
        bounds = librosa.segment.agglomerative(bs, k)
        bounds = sorted(set([0] + [int(b) for b in bounds] + [bs.shape[1]]))
        # snap to bar lines, drop slivers under two bars
        snap = sorted(set(min(len(bt) - 1, max(0, bar + 4 * round((b - bar) / 4))) for b in bounds[1:-1]))
        edges = [0.0] + [float(bt[b]) for b in snap] + [d]
        edges = [e for i, e in enumerate(edges) if i == 0 or e - edges[i - 1] > max(6.0, 8 * 60 / max(tempo, 60))] 
        if edges[-1] != d: edges[-1] = d
        segs = list(zip(edges[:-1], edges[1:]))
        fr = lambda t: int(t * sr / hop)
        vec = []; en = []
        for a, b in segs:
            sl = slice(fr(a), max(fr(a) + 1, fr(b)))
            vec.append(np.concatenate([chroma[:, sl].mean(1), mfcc[1:, sl].mean(1) / 50]))
            en.append(float(norm[sl].mean()))
        vec = np.array(vec); en = np.array(en)
        V = vec / (np.linalg.norm(vec, axis=1, keepdims=True) + 1e-9)
        sim = V @ V.T
        n = len(segs)
        rep = np.array([max([sim[i, j] for j in range(n) if abs(i - j) > 1] or [0]) for i in range(n)])
        loud = en >= np.percentile(en, 55)
        chorus = loud & (rep >= np.percentile(rep, 40))
        if not chorus.any() and n > 2: chorus[int(np.argmax(en[1:-1])) + 1] = True
        for i, (a, b) in enumerate(segs):
            kind = 'chorus' if chorus[i] else 'verse'
            if i == 0 and en[i] < np.median(en) and n > 2: kind = 'intro'
            elif i == n - 1 and en[i] < np.median(en) and n > 2: kind = 'outro'
            elif kind == 'verse' and rep[i] < np.percentile(rep, 30) and 0 < i < n - 1: kind = 'bridge'
            secs.append([round(a, 2), round(b, 2), kind, int(en[i] * 99)])
        top = max(range(n), key=lambda i: en[i])
        if secs[top][2] in ('chorus', 'verse', 'bridge') and en[top] > 0.75 and top > n // 2: secs[top][2] = 'peak' if secs[top][2] != 'chorus' else 'chorus'
    else:
        secs = [[0, round(d, 2), 'verse', int(env.mean() * 99)]]
    return {'v': 1, 'd': round(d, 2), 'bpm': round(tempo, 1), 'bar': bar, 'b': [round(float(t), 2) for t in bt],
            's': secs, 'e': [int(x * 99) for x in env], 'h': [round(float(t), 2) for t in hits]}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    files = [f for d in sys.argv[1:] for f in sorted(glob.glob(os.path.join(d, '*.m4a')) + glob.glob(os.path.join(d, '*.mp3')))]
    for f in files:
        name = os.path.splitext(os.path.basename(f))[0]
        out = os.path.join(OUT, name + '.json')
        if os.path.exists(out) and '--again' not in sys.argv: continue
        try:
            r = analyse(f)
            json.dump(r, open(out, 'w'), separators=(',', ':'))
            print(name, r['bpm'], ' '.join(f"{k[0]}{int(a)}" for a, b, k, e in r['s']), flush=True)
        except Exception as e:
            print(name, 'FAILED', e, flush=True)
