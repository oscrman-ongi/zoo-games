"""Tools for mixing the game's sound effects: sources, instruments, voices, room and master."""
import glob, os, subprocess, tempfile
import numpy as np, librosa, mido
from pedalboard import (Pedalboard, Reverb, HighpassFilter, LowpassFilter, LowShelfFilter,
                        HighShelfFilter, PeakFilter, Compressor, Limiter, Distortion, Gain)

SR = 44100
S = os.environ.get('SND', '/home/user/snd')
G = S + '/game-sound-effects/package/public/sounds/'
F = S + '/_fastmotion_sfx/package/sounds/'
M = S + '/media-cut-workbench-sounds-sfx/package/audio/'
P = '/usr/share/sonic-pi/samples/'
GM = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
rng = np.random.default_rng(7)
_cache = {}


def db(x):
    return 10 ** (x / 20)


def stereo(y):
    return np.vstack([y, y]) if y.ndim == 1 else y


_files = {}
for _root in (P, M, F, G):
    for _p in sorted(glob.glob(_root + '**/*.*', recursive=True)):
        _files[os.path.splitext(os.path.basename(_p))[0]] = _p


def find(name):
    name = name.split('/')[-1]
    hit = _files.get(name) or next((_files[k] for k in sorted(_files) if k.startswith(name)), None)
    assert hit, 'no recording called ' + name
    return hit


def load(name):
    """A recording, cut to its first sound and brought to a common peak."""
    if name in _cache:
        return _cache[name]
    y, _ = librosa.load(find(name), sr=SR, mono=False)
    y = stereo(y).astype(np.float32)
    m = np.abs(y).max(0)
    first = max(0, int(np.argmax(m > m.max() * .04)) - 60)
    y = y[:, first:] / m.max()
    y[:, :40] *= np.linspace(0, 1, 40)
    _cache[name] = y
    return y


def tune(y, semis):
    if not semis:
        return y
    n = int(y.shape[1] / 2 ** (semis / 12))
    at = np.linspace(0, y.shape[1] - 1, n)
    return np.vstack([np.interp(at, np.arange(y.shape[1]), c) for c in y]).astype(np.float32)


def fx(y, *plugins):
    return Pedalboard(list(plugins))(y.astype(np.float32), SR)


class Mix:
    def __init__(self, seconds):
        self.y = np.zeros((2, int(seconds * SR)), np.float32)

    def add(self, src, at=0, gain=0, tuned=0, hp=0, lp=0, pan=0, cut=None, start=0, fade=.03, rise=0, drive=0, decay=0):
        y = load(src) if isinstance(src, str) else stereo(np.asarray(src, np.float32))
        if isinstance(src, str) and 'card-place' in src:   # start on the slap itself, not on the hand before it
            y = y[:, max(0, int(np.argmax(np.abs(y).max(0))) - int(.006 * SR)):]
        y = tune(y[:, int(start * SR):], tuned).copy()
        if cut:
            y = y[:, :int(cut * SR)]
        chain = []
        if hp: chain += [HighpassFilter(hp), HighpassFilter(hp)]
        if lp: chain += [LowpassFilter(lp), LowpassFilter(lp)]
        if drive: chain += [Distortion(drive), Gain(-drive * .6)]
        if chain:
            y = fx(y, *chain)
        if decay: y = y * np.exp(-np.arange(y.shape[1]) / SR / decay).astype(np.float32)
        n = min(int(fade * SR), y.shape[1])
        if n: y[:, -n:] *= np.linspace(1, 0, n) ** 1.5
        n = min(int(rise * SR), y.shape[1])
        if n: y[:, :n] *= np.linspace(0, 1, n) ** 1.5
        y = y * db(gain) * np.array([[min(1, 1 - pan)], [min(1, 1 + pan)]])
        a = int(at * SR)
        n = min(y.shape[1], self.y.shape[1] - a)
        if n > 0:
            self.y[:, a:a + n] += y[:, :n]
        return self

    def room(self, wet=.18, size=.4, damp=.5):
        self.y = fx(self.y, Reverb(room_size=size, damping=damp, wet_level=wet, dry_level=1 - wet * .4, width=1))
        return self

    def apply(self, *plugins):
        self.y = fx(self.y, *plugins)
        return self


def limit(y, top=.93, ahead=.003, release=.06):
    """Looks ahead, so blows keep their front and nothing is ever squared off."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    need = np.minimum(1, top / np.maximum(np.abs(y).max(0), 1e-9)); w = int(ahead * SR) * 2 + 1
    g = minimum_filter1d(need, w); k = np.exp(-1 / (release * SR)); out = np.empty_like(g); now = 1.0
    for i, v in enumerate(g):
        now = v if v < now else 1 - (1 - now) * k if 1 - (1 - now) * k < v else v
        out[i] = now
    return np.clip(y * uniform_filter1d(out, w), -top - .04, top + .04).astype(np.float32)


def thump(f=70, seconds=.35, drop=1.8, drive=14):
    """A low blow with enough overtones to be heard from a telephone's speaker."""
    t = np.arange(int(seconds * SR)) / SR
    pitch = f * (1 + drop * np.exp(-t * 38))
    y = np.sin(2 * np.pi * np.cumsum(pitch) / SR) * np.exp(-t * 5.2 / seconds)
    y = np.tanh(y * db(drive)) / np.tanh(db(drive)) * np.exp(-t * 2.2 / seconds)
    y[:60] *= np.linspace(0, 1, 60)
    return stereo((y * .8).astype(np.float32))


def hiss(seconds, lo, hi, shape):
    n = int(seconds * SR)
    y = rng.standard_normal((2, n)).astype(np.float32) * .3
    y = fx(y, HighpassFilter(lo), HighpassFilter(lo), LowpassFilter(hi), LowpassFilter(hi))
    return y * np.interp(np.linspace(0, 1, n), *zip(*shape)).astype(np.float32)


# ---- a band: notes are (beat-free) seconds, length, pitch, loudness
VOICE = dict(piano=0, celesta=8, glock=9, box=10, vibes=11, marimba=12, xylo=13, bells=14, guitar=27, bass=32,
             fbass=33, pizz=45, harp=46, timpani=47, strings=48, choir=52, hit=55, trumpet=56, trombone=57, tuba=58,
             muted=59, horn=60, brass=61, sax=65, tenor=66, clarinet=71)


def band(parts, seconds, program=None):
    """parts: {instrument: [(at, length, midi note, velocity), ...]}; 'drums' uses the kit."""
    mid = mido.MidiFile(ticks_per_beat=1000)
    channels = iter([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15])
    for name, notes in parts.items():
        tr = mido.MidiTrack(); mid.tracks.append(tr)
        ch = 9 if name == 'drums' else next(channels)
        key = name.split('.')[0]
        ev = [(0, mido.Message('program_change', channel=ch, program=0 if ch == 9 else VOICE[key], time=0))]
        for at, length, n, v in notes:
            ev += [(at, mido.Message('note_on', channel=ch, note=int(n), velocity=int(min(127, v)))), (at + length, mido.Message('note_off', channel=ch, note=int(n)))]
        now = 0
        for at, m in sorted(ev, key=lambda e: e[0]):
            tick = round(at * 2000); tr.append(m.copy(time=tick - now)); now = tick
    with tempfile.TemporaryDirectory() as d:
        mid.save(d + '/a.mid')
        subprocess.run(['fluidsynth', '-niq', '-R0', '-C0', '-g', '.5', '-r', str(SR), '-F', d + '/a.wav', GM, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        y, _ = librosa.load(d + '/a.wav', sr=SR, mono=False)
    y = stereo(y)[:, :int(seconds * SR)]
    return (y / max(1e-6, np.abs(y).max())).astype(np.float32)


def chord(notes, at, length, v=110):
    return [(at + .004 * i, length, n, v) for i, n in enumerate(notes)]


# ---- throats: a buzzing source pushed through vowels, one body or a whole stand
VOWEL = dict(a=[(800, 90, 1), (1250, 110, .55), (2700, 160, .22), (3500, 200, .1)], o=[(480, 80, 1), (880, 90, .42), (2600, 160, .1), (3300, 200, .06)],
             e=[(520, 80, 1), (1850, 120, .45), (2550, 160, .3), (3500, 200, .12)], u=[(330, 70, 1), (780, 90, .25), (2300, 160, .06), (3200, 200, .03)])


def throat(pitch, vowels, breath=.06, size=1.0):
    """pitch: Hz over time; vowels: [(share of the length, vowel)]."""
    n = len(pitch); t = np.arange(n) / SR
    jitter = np.interp(t, np.arange(0, t[-1] + .03, .02), 1 + .012 * rng.standard_normal(len(np.arange(0, t[-1] + .03, .02))))
    ph = np.cumsum(pitch * jitter) / SR
    saw = 2 * (ph % 1) - 1
    src = np.convolve(saw, np.ones(6) / 6, 'same') + breath * rng.standard_normal(n)
    out = np.zeros(n)
    from scipy.signal import lfilter
    step = 512
    marks = np.array([v[0] for v in vowels])
    for k in range(4):
        zi = np.zeros(2); f0 = np.array([VOWEL[v[1]][k] for v in vowels])
        for a in range(0, n, step):
            u = a / n; fr, bw, am = (np.interp(u, marks, f0[:, j]) for j in range(3)); fr *= size
            r = np.exp(-np.pi * bw / SR); th = 2 * np.pi * fr / SR
            y, zi = lfilter([(1 - r * r) * .5], [1, -2 * r * np.cos(th), r * r], src[a:a + step], zi=zi); out[a:a + step] += y * am
    return out / (np.abs(out).max() + 1e-9)


def stand(seconds, people=70, low=170, high=420, bend=1.35, vowels=((0, 'o'), (.4, 'a'), (1, 'a')), attack=.12, spread=.35, tail=.5, whistles=0):
    """A grandstand: many throats, none of them together."""
    out = np.zeros((2, int((seconds + .1) * SR)))
    for _ in range(people):
        a = abs(rng.normal(0, spread * .6)); d = max(.35, min(seconds - a, seconds * rng.uniform(.55, 1)))
        if a > seconds - .4: a = 0
        n = int(d * SR); u = np.linspace(0, 1, n); f = np.exp(rng.uniform(np.log(low), np.log(high)))
        p = f * (1 + (bend * rng.uniform(.8, 1.2) - 1) * np.interp(u, [0, .3, .7, 1], [0, 1, .92, .7])) * (1 + .02 * np.sin(2 * np.pi * rng.uniform(4, 6.5) * u * d + rng.uniform(0, 6)))
        y = throat(p, list(vowels), breath=rng.uniform(.05, .3), size=rng.uniform(.92, 1.22))
        env = np.interp(u, [0, attack / d, 1 - min(.8, tail / d), 1], [0, 1, .8, 0]); q = rng.uniform(-.9, .9); g = rng.uniform(.3, 1) ** 1.6
        i = int(a * SR); y = y * env * g; m = min(n, out.shape[1] - i); out[0, i:i + m] += y[:m] * (1 - max(0, q)); out[1, i:i + m] += y[:m] * (1 + min(0, q))
    for _ in range(whistles):
        a = rng.uniform(.1, max(.15, seconds - .8)); d = rng.uniform(.35, .7); n = int(d * SR); u = np.linspace(0, 1, n); base = rng.uniform(1700, 2500)
        # Fingers in the mouth: up, a dip, and away, never in straight lines, with breath in it.
        p = base * (1 + .28 * np.sin(np.pi * np.clip(u / .46, 0, 1)) ** 2 + .5 * np.clip((u - .46) / .54, 0, 1) ** 1.7) * (1 + .006 * np.sin(2 * np.pi * 23 * u * d))
        y = (np.sin(2 * np.pi * np.cumsum(p) / SR) + .12 * np.sin(4 * np.pi * np.cumsum(p) / SR)) * np.sin(np.pi * u) ** .7 * (1 + .25 * np.convolve(rng.standard_normal(n), np.ones(40) / 6.3, 'same')) * .55; q = rng.uniform(-.8, .8); i = int(a * SR); m = min(n, out.shape[1] - i)
        out[0, i:i + m] += y[:m] * .8 * (1 - max(0, q)); out[1, i:i + m] += y[:m] * .8 * (1 + min(0, q))
    return (out / np.abs(out).max()).astype(np.float32)


COINS = ['103-coin', '104-coin', '105-coin', 'casino-audio/chips-stack-1', 'impactMetal_light_000', 'impactMetal_light_002', 'rpg-audio/handleCoins2', '108-coins-pour', '109-coins-pour']


def coins(seconds, rate):
    """Metal on metal by the hundred: it gushes, slackens, gushes, and the last few drop alone."""
    m = Mix(seconds + .7); t = 0
    while t < seconds:
        u = t / seconds; flow = rate * (.6 + .4 * np.sin(t * 7.3) * np.sin(t * 2.9 + 1)) * (1 if u < .72 else max(.05, (1 - u) / .28) ** 1.6)
        m.add(COINS[rng.integers(len(COINS))], t, rng.uniform(-22, -7), rng.uniform(-3, 6), pan=rng.uniform(-.8, .8), hp=700, cut=.5)
        t += max(.004, rng.exponential(1 / flow))
    for k in range(max(2, int(seconds * 1.6))):
        m.add('rpg-audio/handleCoins', k * seconds / max(2, int(seconds * 1.6)) * .85, -9, rng.uniform(-2, 3), pan=rng.uniform(-.5, .5), hp=500)
    return m
