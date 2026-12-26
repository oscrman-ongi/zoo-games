"""Mixes every sound effect and writes two packs, dist/sound-foley.mp3 (mono) and
dist/sound-show.mp3 (stereo), with dist/sound-map.mjs saying where each cue lies."""
import json, os, subprocess, sys
import soundfile as sf
from kit import *

C, D, E_, F_, G_, A, B = 60, 62, 64, 65, 67, 69, 71
cue = {}   # name -> [(pack, level, samples)]
HALL = dict(wet=.22, size=.72, damp=.45)


def loudness(y):
    n = int(.08 * SR)
    return 10 * np.log10(np.convolve((y ** 2).mean(0), np.ones(n) / n, 'same').max() + 1e-12)


def put(name, mix, level, pack='foley', trim=True, master=True, tail=.3):
    y = mix.y if isinstance(mix, Mix) else stereo(mix)
    if pack == 'foley':
        y = y.mean(0, keepdims=True)
    if master:
        y = fx(y, HighpassFilter(50), LowShelfFilter(130, -3), PeakFilter(2600, 1.5, .8), HighShelfFilter(7000, 1.5), Compressor(-20, 2.5, 4, 90))
    # Level by what a telephone's speaker gives back, but never drown a room that has a woofer.
    g = min(level - loudness(fx(y, HighpassFilter(300), HighpassFilter(300))), level + 5 - loudness(y))
    y = limit(y * db(g))
    if tail:
        k = int(y.shape[1] * tail); y[:, -k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 1.6
    if trim:
        m = np.abs(y).max(0); last = np.where(m > .0025)[0]; end = min(y.shape[1], (last[-1] if len(last) else 0) + 400); y = y[:, :end]
    if tail: k = min(y.shape[1], 500); y[:, -k:] *= np.linspace(1, 0, k)
    cue.setdefault(name, []).append((pack, y))


def m(sec): return Mix(sec)


# ---------------------------------------------------------------- hands, cards and chips
put('tap', m(.3).add('foley-wood-touch', 0, -4).add('click-tap-medium', 0, -9, hp=600).add('casino-audio/chip-lay-3', .004, -14), -27)
put('greet', m(.7).add(band({'marimba': [(0, .3, 72, 90), (.09, .4, 79, 100)], 'celesta': [(.09, .4, 91, 60)]}, .7), 0, -6).room(.12), -26)
put('miss', m(.5).add('impactWood_medium_001', 0, -6, -2).add('impactSoft_medium_001', 0, -9, 4).add('foley-wood-touch', .05, -6, -3).room(.08, .2), -26)
for i, (a, b) in enumerate([('card-slide-1', 'card-place-2'), ('card-slide-3', 'card-place-3'), ('card-slide-5', 'card-place-2'), ('card-slide-4', 'card-place-3')]):
    put('card', m(.55).add('casino-audio/' + a, 0, -4, hp=140).add('casino-audio/' + b, .085, -1, i * .4 - .6, hp=110).add('foley-wood-touch', .08, -16).room(.06, .2), -21)
d = m(.95)
for i in range(5): d.add('casino-audio/card-slide-%d' % (i + 1), i * .1, -3 - i * .3, pan=(i - 2) * .2, hp=140).add('casino-audio/card-place-2', i * .1 + .06, -9, i * .5)
put('deal', d.room(.06, .2), -20)
put('shuffle', m(1.5).add('casino-audio/card-shuffle', 0, 0, start=.42, cut=1.0, fade=.08).add('casino-audio/card-place-3', 1.0, -3).add('casino-audio/card-fan-1', 1.05, -10).room(.06, .2), -21)
for i in (0, 1): put('turn', m(.55).add('casino-audio/card-fan-%d' % (i + 1), 0, -7, 3, cut=.16).add('foley-paper-touch', 0, -10).add('casino-audio/card-place-%d' % (2 + i), .14, 0, hp=100).add('foley-wood-touch', .14, -10, -3).room(.08, .25), -20)
put('lift', m(.55).add('whoosh-medium-medium', 0, -5, 3).add('foley-card-slide', 0, -5).add('shimmer-short-soft', .12, -12).room(.12, .4), -23)
for i in (0, 1): put('slam', m(.7).add('casino-audio/card-place-%d' % (2 + i), 0, 1).add('impactPlank_medium_00%d' % i, 0, -1, 3).add('opengameart/slap-1', 0, -9, -5).add(thump(120, .2, drive=20), 0, -12).add('impactWood_heavy_00%d' % i, .002, -8, 4).room(.13, .35), -15.5)
put('slam-high', m(1.5).add('casino-audio/card-place-2', 0, -2).add('impactPlank_medium_002', 0, -4).add(thump(98, .26), 0, -8).add(band({'vibes': chord([76, 83, 88], .02, .9, 95), 'glock': chord([88, 95], .02, .7, 70)}, 1.2), 0, -8, decay=.3).room(.16, .45), -15.5)
for i, (a, b) in enumerate([('chip-lay-1', 'chips-collide-1'), ('chip-lay-2', 'chips-collide-2'), ('chips-stack-1', 'chip-lay-3'), ('chips-stack-3', 'chip-lay-1')]):
    put('chip', m(.45).add('casino-audio/' + a, 0, -2, -1).add('casino-audio/' + b, .045, -5, i - 2).add('casino-audio/chip-lay-3', 0, -6, -4).add('foley-wood-touch', 0, -14).room(.07, .22), -20)
put('pickup', m(1.2).add('foley-fabric-touch', 0, -6).add('casino-audio/chips-handle-3', .03, -9).add(band({'harp': [(.05 + .05 * i, .6, n, 95) for i, n in enumerate((76, 79, 84, 88))], 'celesta': [(.2, .7, 96, 90)]}, 1.2), 0, -4).room(.18, .5), -20)
put('find', m(1.6).add(band({'harp': [(.045 * i, .8, n, 95) for i, n in enumerate((67, 71, 74, 79, 83, 86))], 'celesta': [(.27, .9, 91, 100), (.36, .9, 98, 90)]}, 1.5), 0, -3).add('shimmer-medium-sparkle', .22, -11).room(.22, .6), -19)
put('sleeve', m(.6).add('rpg-audio/cloth2', 0, -2, hp=160).add('foley-fabric-slide', .02, -4).add('foley-card-touch', .16, -12).room(.05, .2), -23)
put('seat', m(1.0).add('rpg-audio/creak1', .0, -12, 2).add('rpg-audio/cloth1', .12, -3, hp=120).add('impactSoft_medium_000', .2, -4).room(.08, .3), -22)
t_ = m(.9)
for i in range(3): t_.add('footstep_carpet_00%d' % i, .03 + i * .23, -1, hp=120)
put('travel', t_.add('whoosh-medium-soft', 0, -9).room(.1, .5), -23)

# ---------------------------------------------------------------- ball, wheel, thrown things
WOOD = ['casino-audio/dice-throw-2', 'casino-audio/dice-throw-3', 'casino-audio/die-throw-2', 'casino-audio/die-throw-4']
for i in (0, 1): put('drop', m(.6).add('foley-glass-touch', 0, -8, 5).add(WOOD[i], 0, -2, 7).add(WOOD[i + 2], .09, -8, 9).add('foley-wood-touch', .16, -12, 7).room(.1, .3), -21)


def rolling(sec, rate0, rate1, swell):
    n = int(sec * SR); u = np.linspace(0, 1, n); spin = np.cumsum(np.interp(u, [0, 1], [rate0, rate1])) / SR
    y = hiss(sec, 500, 2600, swell) * (.55 + .45 * np.sin(2 * np.pi * spin)) + .5 * hiss(sec, 160, 620, swell) * (.6 + .4 * np.sin(2 * np.pi * spin + 1))
    return y / np.abs(y).max()


put('roll', m(1.0).add('casino-audio/dice-throw-1', 0, -8, 3).add(rolling(.85, 5, 4, [(0, 0), (.12, 1), (.7, .6), (1, 0)]), .02, -5).room(.1, .3), -22)
put('sling', m(.7).add('swish-medium', 0, -3).add('casino-audio/die-throw-4', .02, -9, 6).add(rolling(.5, 7, 5, [(0, 0), (.2, 1), (1, 0)]), .06, -9).room(.1, .3), -21)
put('rail', m(.5).add('casino-audio/die-throw-1', 0, -3, 5).add('impactMetal_light_001', .01, -11).add(WOOD[1], .1, -8, 8).room(.1, .3), -21)
w = m(7.2); t = i = 0
w.add(rolling(6.3, 5.6, 1.5, [(0, 0), (.04, 1), (.6, .55), (1, .12)]), 0, -5)
while t < 6.13:
    w.add('mechanical-switch-light', t, -11 - 4 * (i % 3 > 0), rng.uniform(-1, 1) + 3 - i * .12).add('foley-wood-touch', t, -17, 9); i += 1; t += .047 + .0051 * i
for k, at in enumerate((6.15, 6.33, 6.46, 6.55, 6.62)): w.add(WOOD[k % 4], at, -4 - k * 2.5, 6 + k)
put('wheel', w.room(.1, .35), -22)
put('tick', m(.25).add('mechanical-switch-light', 0, -3, 2).add('foley-wood-touch', 0, -10, 6).add('mechanical-latch-light', .07, -12).room(.05, .2), -26)
put('near', m(.8).add('faller-1s-soft', 0, -5, cut=.6).add('impactSoft_medium_002', .3, -8).room(.12), -24)
put('fret', m(.3).add('mechanical-latch-light', 0, -3).add('foley-wood-touch', .01, -8, 3), -25)
for i in (1, 2): put('throw', m(.75).add('00%d-whoosh-fast' % i, 0, -1, -1).add('whoosh-fast-hard', .02, -4).add('rpg-audio/cloth3', 0, -10).add('swish-hard', .2, -12).room(.08, .3), -19)
put('toss', m(1.1).add('whoosh-slow-medium', 0, -4, 3, cut=.6).add('riser-1s-soft', 0, -10, 4, cut=.7).add('105-coin', .42, -12).room(.16, .5), -22)
for i in (0, 1): put('toss-light', m(.35).add('swish-soft', 0, -4, i).add('foley-fabric-touch', .02, -8).room(.06, .2), -24)
for i in (0, 1): put('glass', m(1.2).add('impactGlass_heavy_00%d' % i, 0, -2).add('03%d-glass-break' % (1 + i), 0, -5).add('impactGlass_light_00%d' % i, .09, -9, 2).add('impactGlass_light_002', .19, -14, 4).add('freesound/porcelain-%d' % (i + 1), .05, -8).room(.14, .4), -17)
put('drink', m(1.5).add('172-cup-clink', 0, -3).add('opengameart/ice-1', .05, -5, start=.36, cut=.5).add('opengameart/pour-1', .16, -5, cut=.95, fade=.35).add(band({'celesta': [(0, .5, 91, 80), (.08, .7, 96, 85)]}, .9), 0, -11).room(.12, .35), -20)
for i in (0, 1, 2): put('punch', m(.6).add('impactPunch_heavy_00%d' % i, 0, 0, 3, drive=8).add('opengameart/slap-1', 0, -5, -3 + i).add('opengameart/whip-1', 0, -14, -4).add(thump(130, .16, drive=20), 0, -9).add('impactPunch_medium_00%d' % i, .012, -7, 2).room(.1, .3), -14.5)
put('steam', m(1.6).add('opengameart/hiss-1', 0, -5).add(hiss(1.3, 1800, 9000, [(0, 0), (.06, 1), (.5, .5), (1, 0)]), 0, -7).add('opengameart/steam_whistle-1', .05, -13, 5, cut=.9, fade=.3).room(.1, .3), -21)
put('react', m(.7).add('pop-medium-in', 0, -4).add(band({'xylo': [(0, .2, 72, 105), (.11, .3, 79, 115)], 'pizz': [(0, .2, 60, 100), (.11, .3, 67, 110)]}, .7), 0, -4).room(.12, .3), -20)
put('ting', m(1.5).add(band({'glock': [(0, 1.1, 98, 105), (.03, 1.1, 103, 80)], 'celesta': [(0, 1.0, 91, 80)]}, 1.4), 0, -2, decay=.4).add('105-coin', 0, -13, 5).room(.2, .55), -22)
b_ = m(.6).add(thump(92, .22, 1.3, 26), 0, -2, lp=1500).add('impactSoft_heavy_000', 0, -5, 3).add(thump(78, .18, 1.1, 24), .13, -7, lp=1300).add('impactSoft_heavy_001', .13, -11, 2)
put('beat', b_, -18)
put('count', m(.6).add(band({'box': [(0, .2, 84, 90)], 'glock': [(0, .4, 96, 80)]}, .6), 0, -4).add('tick_001', 0, -9).room(.1, .3), -23)
put('shutter', m(.9).add('mechanical-shutter-heavy', 0, -2).add('opengameart/camera-2', .01, -4).add(thump(80, .3), .09, -9).room(.18, .6), -17)
put('error', m(.8).add(band({'clarinet': [(0, .13, 59, 110), (.19, .28, 53, 115)], 'muted': [(0, .13, 59, 100), (.19, .28, 53, 110)]}, .8), 0, -5).add('digital-denied', 0, -7).room(.08, .3), -20)
put('warn', m(1.9).add(band({'bells': [(0, 1.2, 74, 105), (.2, 1.3, 67, 110)]}, 1.8), 0, -3, decay=.7).room(.22, .7), -21)

# ---------------------------------------------------------------- tricks
def prop(name, mix, level=-20): put('prop-' + name, mix.room(.12, .35), level)


prop('thread', m(1.0).add('foley-fabric-slide', 0, -4).add('move-spring', .14, -9, 3).add('swish-soft', .3, -7))
prop('prism', m(1.6).add('shimmer-medium-sparkle', 0, -3).add(band({'celesta': [(.065 * i, .6, n, 85) for i, n in enumerate((76, 79, 84, 91))]}, 1.2), 0, -6))
prop('key', m(1.0).add('173-keys', 0, -3).add('rpg-audio/metalLatch', .3, -2).add('mechanical-lock-heavy', .36, -5))
prop('pen', m(.8).add('writing-pen-write', 0, -2, cut=.45).add('tone-ding-mid', .35, -14))
prop('mirror', m(1.5).add('foley-glass-slide', 0, -5).add('shimmer-medium-bright', .06, -4))
prop('swap', m(.8).add('casino-audio/card-slide-3', 0, -4).add('swish-medium', .02, -5).add('casino-audio/card-slide-7', .16, -3).add('casino-audio/card-place-3', .27, -4))
prop('magnet', m(1.0).add('riser-1s-soft', 0, -6, -5, cut=.45).add('impactMetal_medium_001', .38, -4).add('impactMetal_light_002', .42, -8))
prop('remote', m(.8).add('digital-blip-clear', 0, -5).add('digital-blip-clear', .13, -5, 2).add('digital-blip-clear', .26, -5, 5).add('click-button-firm', 0, -8))
prop('screw', m(.9).add('mechanical-ratchet-light', 0, -2).add('mechanical-ratchet-light', .28, -2, 2).add('rpg-audio/metalClick', .5, -7))
prop('fake', m(.9).add('casino-audio/chips-handle-4', 0, -3).add('move-bounce', .15, -10).add('casino-audio/chip-lay-2', .25, -4))
prop('drink', m(1.3).add('172-cup-clink', 0, -8).add('opengameart/drink-1', .08, -2, cut=1.0, fade=.15))
prop('smoke', m(1.4).add('appear-poof', 0, -2).add(hiss(1.0, 500, 5000, [(0, 0), (.08, 1), (.4, .5), (1, 0)]), .02, -8).add('whoosh-slow-soft', .1, -6))

# ---------------------------------------------------------------- the slot machine
put('pull', m(.9).add('opengameart/lever-1', 0, -2, -4).add('mechanical-ratchet-heavy', .02, -5).add('opengameart/spring-1', .24, -13, cut=.4).room(.1, .3), -18)
put('sl-pull', m(1.5).add('opengameart/lever-1', 0, -2, -5).add('mechanical-ratchet-heavy', 0, -3).add('impactMetal_medium_000', .17, -6, -3).add(thump(84, .25), .17, -7).add('mechanical-slider-heavy', .2, -12, 4)
    .add('whoosh-medium-hard', .18, -7, 2).add(band({'vibes': [(.2 + .05 * i, .3, n, 90) for i, n in enumerate((72, 76, 79, 84, 88))]}, 1.3), 0, -12).room(.12, .35), -16.5)
for n in (1, 2, 3):
    put('sl-stop%d' % n, m(1.1).add('mechanical-latch-heavy', 0, -1, -2 + n).add('impactMetal_heavy_00%d' % (n - 1), 0, -9, 2, cut=.3).add('impactPlank_medium_00%d' % n, 0, -5).add(thump(98 - 8 * n, .2), 0, -7 + n)
        .add(band({'vibes': chord([[72, 79], [76, 83], [79, 86, 91]][n - 1], .01, .7, 90), 'glock': chord([[84], [88], [91, 96]][n - 1], .01, .6, 70)}, 1.0), 0, -8 + n, decay=.26).room(.12, .35), -16.5 + n * .5)
for n in (0, 1, 2): put('stop%d' % n, m(.6).add('mechanical-latch-heavy', 0, -1, n).add('impactPlank_medium_00%d' % n, 0, -6).add('impactMetal_light_00%d' % n, 0, -13).room(.08, .3), -19)
for n in (1, 2, 3):
    put('lock%d' % n, m(1.4).add('mechanical-lock-heavy', 0, -2, n - 2).add('impactMetal_heavy_00%d' % (n - 1), 0, -8, cut=.4).add(thump(88, .24), 0, -7).add(band({'vibes': chord([[67, 74], [71, 78], [74, 81, 86]][n - 1], .02, 1.0, 95), 'glock': chord([[79], [83], [86, 91]][n - 1], .02, .8, 75)}, 1.3), 0, -5, decay=.35).room(.16, .45), -17)
put('sl-near', m(1.1).add('faller-1s-strong', 0, -5, cut=.8).add(band({'muted': [(0, .16, 63, 110), (.17, .16, 62, 105), (.34, .5, 61, 115)]}, 1.0), 0, -4).room(.12, .35), -19)
put('sl-small', m(1.1).add(band({'vibes': [(0, .3, 79, 95), (.07, .3, 83, 100), (.14, .7, 88, 110)], 'glock': [(.14, .6, 100, 80)]}, 1.0), 0, -2, decay=.45).add('105-coin', .1, -8).add('casino-audio/chips-stack-1', .02, -9).room(.14, .4), -19)
# Single notes for the tunes the game plays step by step.
for i in range(3): put('n-pluck%d' % i, m(.5).add(band({'marimba': [(0, .35, 67 + 12 * i, 100)], 'guitar': [(0, .25, 67 + 12 * i, 80)]}, .5), 0, -3).room(.06, .2), -23)
for name, notes in (('major', (60, 64, 67, 72)), ('minor', (57, 60, 64, 69))): put('n-' + name, m(.7).add(band({'brass': chord(notes, 0, .22, 120), 'trumpet': chord([n + 12 for n in notes[1:]], 0, .2, 115), 'trombone': chord([notes[0] - 12], 0, .22, 118)}, .7), 0, -2).room(.14, .4), -19)
put('n-bell', m(.8).add(band({'glock': [(0, .6, 88, 100)], 'celesta': [(0, .5, 88, 90)]}, .8), 0, -3).add('105-coin', 0, -12, 4, cut=.3).room(.12, .35), -23)
put('n-bass', m(.45).add(band({'fbass': [(0, .3, 43, 115)], 'bass': [(0, .3, 43, 100)]}, .45), 0, -2, drive=9), -18)
put('n-kick', m(.4).add('bd_haus', 0, -2, drive=8).add(thump(84, .2, 2.2, 16), 0, -6), -15)
put('n-snare', m(.45).add('drum_snare_hard', 0, -2).add('opengameart/clap-1', 0, -8).room(.1, .3), -17)
put('n-hat', m(.2).add('drum_cymbal_closed', 0, 0, cut=.12), -26)
put('n-tom', m(.6).add('drum_tom_lo_hard', 0, -2, 3).add(band({'timpani': [(0, .4, 48, 115)]}, .6), 0, -5).room(.12, .4), -17)

# ---------------------------------------------------------------- feet on the turf
for i in (0, 1, 2):
    h = m(.3)
    for k, at in enumerate((0, .045, .085)): h.add('footstep_grass_00%d' % ((i + k) % 5), at, -3 - k, -2, hp=90, cut=.12).add('impactWood_light_00%d' % ((i + k) % 5), at, -7, -3, cut=.07).add(thump(150 - 10 * k, .08, 1.0, 20), at, -13, cut=.1)
    put('hoof', h.room(.06, .3), -20)

# ---------------------------------------------------------------- single throats
def say(name, sec, pitch, vowels, level, breath=.08, size=1.0):
    n = int(sec * SR); u = np.linspace(0, 1, n); y = throat(np.interp(u, *zip(*pitch)), vowels, breath, size) * np.interp(u, [0, .07, .75, 1], [0, 1, .75, 0])
    put(name, m(sec + .5).add(y, 0, -2, hp=120).room(.12, .3), level)


say('ondas-up', .42, [(0, 118), (.35, 150), (.42, 128), (1, 205)], [(0, 'u'), (.4, 'o'), (.5, 'a'), (1, 'a')], -21, size=.92)
say('ondas-down', .5, [(0, 170), (.3, 150), (1, 92)], [(0, 'a'), (.6, 'o'), (1, 'u')], -21, size=.92)
say('nu', .34, [(0, 270), (.35, 350), (.45, 300), (1, 390)], [(0, 'u'), (.45, 'e'), (1, 'e')], -22, size=1.18)
say('arrow', .4, [(0, 330), (.3, 480), (.5, 390), (1, 430)], [(0, 'a'), (.4, 'e'), (1, 'a')], -21, size=1.15)
say('kumo', .55, [(0, 250), (.5, 310), (1, 270)], [(0, 'o'), (.5, 'u'), (1, 'o')], -23, .12, 1.22)

# ================================================================ the show: stereo
def show(name, mix, level): put(name, mix, level, 'show')


def boom(at, mix, gain=0):
    return mix.add('cinematic-drum-big', at, -8 + gain, drive=16).add(thump(74, .55, 2.0, 18), at, -5 + gain).add('impactPlank_medium_000', at, -9 + gain, -7).add('drum_cymbal_hard', at, -13 + gain, fade=.4, cut=1.6).add('033-explosion', at, -10 + gain, fade=.4)


hats = lambda a, b, step, v=60: [(a + i * step, .05, 42, v + 20 * (i % 2 == 0)) for i in range(int((b - a) / step))]
show('win', m(2.0).add(band({'trumpet': chord([76, 79, 84], 0, .12, 105) + chord([77, 81, 86], .14, .1, 100) + chord([79, 84, 88], .28, .75, 120), 'trombone': chord([48, 55, 64], 0, .12, 105) + chord([60, 64, 67], .28, .75, 115), 'sax': chord([67, 72], .28, .7, 100),
     'bass': [(0, .13, 43, 110), (.28, .5, 48, 115)], 'glock': [(.28, .8, 96, 90), (.36, .8, 100, 85)], 'drums': [(0, .1, 36, 100), (0, .1, 38, 90), (.28, .1, 36, 118), (.28, .8, 49, 100)]}, 1.9), 0, -2)
     .add('102-cash-register', .3, -12).add('casino-audio/chips-stack-3', .42, -13).room(**HALL), -16)
show('push', m(1.0).add(band({'vibes': chord([69, 76], 0, .3, 85) + chord([69, 74], .17, .6, 80), 'bass': [(0, .2, 45, 85)]}, 1.0), 0, -3).room(.14, .4), -22)
show('lose', m(1.4).add(band({'muted': [(0, .2, 62, 95), (.22, .75, 57, 100)], 'trombone': [(0, .2, 50, 85), (.22, .7, 45, 90)], 'pizz': [(0, .2, 50, 100), (.22, .3, 45, 105)], 'bass': [(.22, .6, 33, 100)]}, 1.3), 0, -3).room(.16, .45), -20)
show('jackpot', m(4.0).add(band({'trumpet': sum([chord([n, n + 4, n + 7], .13 * i, .12, 112) for i, n in enumerate((72, 72, 72))], []) + chord([76, 79, 84], .42, .3, 118) + chord([74, 79, 83], .75, .2, 112) + chord([79, 84, 88], 1.0, 1.7, 125),
     'trombone': chord([48, 55, 60], 0, .35, 110) + chord([53, 57, 60], .42, .3, 110) + chord([55, 59, 62], .75, .2, 112) + chord([48, 55, 64], 1.0, 1.7, 120), 'timpani': [(0, .3, 48, 115), (.42, .3, 53, 110), (.75, .2, 55, 112), (1.0, 1, 48, 125)],
     'bells': [(1.0, 1.8, 84, 100)], 'glock': [(1.05 + .06 * i, .6, n, 95) for i, n in enumerate((84, 88, 91, 96, 100, 103))], 'strings': chord([60, 67, 76, 84], 1.0, 1.8, 95), 'drums': [(0, .1, 36, 110), (.42, .1, 36, 110), (.75, .1, 38, 110), (1.0, 1.6, 49, 120), (1.0, .1, 36, 125)]}, 3.8), 0, -2).room(**HALL), -14.5)
show('natural', boom(0, m(3.2), -4).add(band({'trumpet': chord([77, 81, 84], 0, .16, 120) + chord([79, 83, 86], .2, .12, 115) + chord([79, 84, 88, 91], .38, 1.1, 127), 'brass': chord([60, 65, 69], 0, .16, 118) + chord([62, 67, 71], .2, .12, 112) + chord([64, 67, 72], .38, 1.1, 122),
     'tenor': chord([60, 67], .38, 1.0, 110), 'bass': [(0, .16, 41, 118), (.2, .12, 43, 112), (.38, .9, 36, 122)], 'harp': [(.45 + .035 * i, .8, n, 90) for i, n in enumerate((60, 64, 67, 72, 76, 79, 84, 88, 91, 96, 100))], 'drums': [(0, .1, 36, 122), (0, .1, 38, 110), (.2, .1, 38, 105), (.38, 1.4, 49, 122), (.38, .1, 36, 125)]}, 3.0), 0, 0).room(**HALL), -14)
show('slam21', m(1.8).add('casino-audio/card-place-2', 0, -5).add('impactPlank_medium_001', 0, -5).add(thump(88, .3), 0, -7).add(band({'brass': chord([64, 67, 72, 76], .01, .5, 122), 'trumpet': chord([79, 84, 88], .01, .5, 118), 'bass': [(0, .5, 36, 120)], 'glock': [(.03 + .05 * i, .6, n, 90) for i, n in enumerate((88, 91, 96, 100))], 'drums': [(0, 1, 49, 105)]}, 1.7), 0, -3).room(.18, .5), -14.5)
show('bust', m(2.2).add(thump(60, .7, 1.6, 18), 0, -4).add('impactMetal_heavy_001', 0, -10, -5).add('031-glass-break', .01, -11).add(band({'hit': [(0, .5, 44, 120)], 'piano': chord([33, 34, 39, 40, 45], 0, 1.2, 118), 'trombone': [(.12, .22, 53, 115), (.36, .22, 52, 115), (.6, .8, 47, 120)], 'timpani': [(0, .8, 41, 125)]}, 2.1), 0, -2).room(.2, .55), -14.5)
show('caught', m(2.4).add(band({'hit': [(0, .4, 50, 122), (.3, .8, 44, 125)], 'trombone': chord([50, 56, 62], 0, .22, 120) + chord([44, 50, 56], .3, 1.2, 125), 'horn': chord([62, 68], 0, .22, 115) + chord([56, 62], .3, 1.2, 120), 'timpani': [(0, .2, 50, 120)] + [(.3 + .06 * i, .1, 44, 120 - i * 4) for i in range(16)],
     'piano': chord([32, 38, 44], .3, 1.4, 118), 'drums': [(.3, 1.3, 49, 95)]}, 2.3), 0, -2).add(thump(62, .5), .3, -8).room(**HALL), -15.5)
show('fanfare', m(3.0).add(band({'trumpet': chord([72, 76, 79], 0, .14, 110) + chord([72, 76, 79], .18, .1, 105) + chord([74, 79, 83], .32, .2, 115) + chord([79, 84, 88], .58, 1.3, 124), 'trombone': chord([48, 55, 64], 0, .3, 110) + chord([43, 55, 59], .32, .2, 110) + chord([48, 55, 64], .58, 1.3, 118), 'horn': chord([64, 67, 72], .58, 1.3, 110),
     'timpani': [(0, .3, 48, 115), (.32, .2, 43, 110), (.58, .9, 48, 122)], 'glock': [(.6 + .05 * i, .7, n, 85) for i, n in enumerate((84, 88, 91, 96))], 'drums': [(0, .1, 38, 100), (.18, .1, 38, 90), (.32, .1, 38, 100), (.58, 1.4, 49, 112), (.58, .1, 36, 115)]}, 2.8), 0, -2).room(**HALL), -16)
show('cymbal', m(2.2).add('drum_cymbal_open', 0, -4, fade=.6).add('drum_splash_hard', 0, -9).add(band({'glock': [(.02 + .07 * i, .8, n, 80) for i, n in enumerate((79, 86, 91))]}, 1.6), 0, -9).room(.2, .6), -20)
show('resolve', m(2.4).add(band({'harp': [(.045 * i, 1.0, n, 95) for i, n in enumerate((60, 67, 72, 76, 79, 84, 88))], 'vibes': chord([76, 79, 84, 88], .32, 1.4, 85), 'strings': chord([55, 64, 72, 79], .25, 1.5, 75), 'bass': [(.32, 1.0, 36, 90)]}, 2.3), 0, -2).room(.24, .65), -19)
show('open', m(2.2).add('rpg-audio/doorOpen_1', 0, -10).add(band({'harp': [(.06 * i, 1.0, n, 95) for i, n in enumerate((60, 64, 67, 72, 76, 79, 84))], 'strings': chord([60, 67, 72, 76], .1, 1.5, 85), 'horn': chord([48, 55, 64], .35, 1.1, 80), 'celesta': [(.42, 1.0, 88, 85)]}, 2.1), 0, -2).room(.24, .65), -19)
show('gl-boom', boom(0, m(2.4)).add('celebration-popper', .02, -9).add('shimmer-medium-sparkle', .06, -11).room(.2, .6), -13.5)
show('gl-rise', m(1.5).add('riser-1s-strong', 0, -3, cut=1.0, fade=.05).add('drum_cymbal_soft', .0, -14).add(hiss(1.0, 1500, 9000, [(0, 0), (.5, .2), (1, 1)]), 0, -14).add(band({'strings': [(.09 * i, .12, 62 + i * 2, 75 + i * 5) for i in range(11)], 'harp': [(.09 * i, .3, 74 + i * 2, 70 + i * 4) for i in range(11)]}, 1.2), 0, -6).room(.18, .5), -18)

print('stands', flush=True)
there = lambda sec, start: load('opengameart/crowd-1')[:, int(start * SR):int((start + sec) * SR)]   # people, really
joy = stand(2.6, 95, whistles=5); joy2 = stand(2.4, 90, 190, 460, 1.5, whistles=3); wow = stand(1.3, 60, 170, 400, 1.5, ((0, 'o'), (.5, 'o'), (1, 'a')), .08, .12, .5); sad = stand(1.35, 55, 190, 380, .68, ((0, 'a'), (.35, 'o'), (1, 'o')), .1, .15, .8)
gasp = stand(.75, 26, 170, 330, 1.22, ((0, 'o'), (1, 'a')), .1, .08, .4)
clap = lambda sec, start=0: load('085-applause')[:, int(start * SR):int((start + sec) * SR)]
big = lambda sec: load('086-applause')[:, :int(sec * SR)]
for y, s in ((joy, 0), (joy2, 1)): show('crowd', m(3.4).add(y, 0, -3, hp=180, lp=5200, fade=.5).add(big(2.6), .05, -9, fade=.8, rise=.15).add(there(2.8, 2 + 5 * s), 0, -8, fade=.9, rise=.1, hp=250).add(hiss(2.6, 500, 3200, [(0, 0), (.15, 1), (.6, .7), (1, 0)]), 0, -17).room(.34, .82, .4), -17.5)
show('roar', m(1.9).add(wow, 0, -2, hp=170, lp=5000).add(there(1.5, 10), 0, -9, fade=.7, rise=.06, hp=250).add(clap(1.2), .25, -11, fade=.5, rise=.1).room(.3, .75), -18)
show('sigh', m(2.0).add(sad, 0, -2, hp=170, lp=3800).room(.28, .7), -20.5)
h_ = m(1.3).add(gasp, 0, -6, hp=170, lp=3600)
for i in range(9): h_.add('gasp-%d' % (1 + i % 2), .02 + rng.uniform(0, .16), rng.uniform(-13, -6), rng.uniform(-5, 4), pan=rng.uniform(-.8, .8))
show('hush', h_.room(.24, .6), -23)
# The stand between the shouts: a loop whose end has been folded back over its beginning.
hum = m(8).add(there(8, 0), 0, -4, hp=250).add(there(6, 8), 1, -9, -2, hp=250, rise=1, fade=1).add(big(4.5), 0, -21, fade=1).add(big(4.5), 3.4, -21, rise=1, fade=.5)
for i in range(5): hum.add(stand(2.4, 26, 170, 400, rng.uniform(.9, 1.4)), 1.3 * i, -13, hp=200, lp=4500)
hum.room(.3, .8); n = int(SR); k = np.linspace(0, np.pi / 2, n); loop = hum.y[:, :7 * SR].copy(); loop[:, :n] = loop[:, :n] * np.sin(k) + hum.y[:, 7 * SR:8 * SR] * np.cos(k)
put('n-stand', loop, -20, 'show', trim=False, tail=0)
show('gl-fever', m(3.4).add(band({'trumpet': chord([67, 71, 74], 0, .11, 115) + chord([69, 72, 77], .15, .11, 115) + chord([72, 76, 79, 84], .3, .95, 127), 'brass': chord([55, 59, 62], 0, .11, 112) + chord([57, 60, 65], .15, .11, 112) + chord([60, 64, 67], .3, .95, 122), 'bass': [(0, .12, 43, 115), (.15, .12, 45, 115), (.3, .8, 36, 125)],
     'drums': [(0, .1, 36, 115), (0, .1, 38, 105), (.15, .1, 38, 110), (.3, .1, 36, 125), (.3, 1.4, 49, 120)] + [(a, .1, 39, 115) for a in (.75, 1.15, 1.55, 1.95)] + [(a, .1, 36, 110) for a in (.75, 1.15, 1.55, 1.95)]}, 3.2), 0, -2).add(joy, .3, -9, hp=200, lp=5200).add(clap(2.4), .5, -12, fade=.8).room(.24, .7), -14.5)

# ---- slots
show('sl-reach', m(2.0).add('riser-1s-strong', 0, -3, 2, cut=.85).add(thump(62, .6, 1.4, 18), .5, -5).add(band({'strings': chord([57, 63, 69, 75], 0, 1.3, 105), 'horn': chord([51, 57], .5, .8, 118), 'timpani': [(.5, .6, 45, 122)], 'bells': [(.5, 1.0, 81, 95)], 'glock': [(.52 + .055 * i, .5, n, 95) for i, n in enumerate((84, 88, 91))]}, 1.9), 0, -3).room(.2, .55), -16)
show('sl-reach7', boom(.52, m(2.6), -3).add('riser-1s-strong', 0, -2, 4, cut=.85).add(band({'strings': chord([57, 60, 65, 69, 72], 0, 1.7, 115), 'trumpet': [(.17 * i, .15, n, 112) for i, n in enumerate((69, 72, 77))] + chord([77, 81, 84], .52, .9, 125), 'trombone': chord([41, 48, 57], .52, .9, 122), 'glock': [(.55 + .055 * i, .6, n, 100) for i, n in enumerate((84, 89, 93, 96, 101, 105))]}, 2.4), 0, -1).room(.22, .6), -14.5)
show('sl-win', m(2.0).add(thump(86, .3), 0, -8).add(band({'trumpet': chord([72, 76, 79], .0, .1, 112) + chord([72, 76, 79], .12, .1, 108) + chord([76, 79, 84], .26, .8, 122), 'trombone': chord([48, 55, 60], 0, .2, 108) + chord([48, 60, 64], .26, .8, 116), 'glock': [(.05 * i, .5, n, 95) for i, n in enumerate((84, 88, 91, 96, 100, 103))], 'bass': [(0, .2, 43, 112), (.26, .6, 48, 118)], 'drums': [(0, .1, 36, 112), (.12, .1, 38, 100), (.26, 1.0, 49, 108), (.26, .1, 36, 118)]}, 1.9), 0, -1).add('shimmer-short-sparkle', .26, -10).room(.2, .55), -15.5)
show('sl-big', boom(0, m(3.2), -4).add(band({'trumpet': chord([72, 76, 79], .15, .3, 115) + chord([77, 81, 84], .5, .3, 118) + chord([79, 84, 88], .88, 1.3, 127), 'brass': chord([60, 64, 67], .15, .3, 112) + chord([65, 69, 72], .5, .3, 115) + chord([67, 71, 74, 79], .88, 1.3, 122), 'trombone': chord([48, 55], .15, .3, 112) + chord([53, 60], .5, .3, 115) + chord([43, 55], .88, 1.3, 122),
     'glock': [(.05 + .075 * i, .6, n, 95) for i, n in enumerate((84, 88, 91, 96, 91, 96, 100, 103, 108))], 'timpani': [(.15, .3, 48, 112), (.5, .3, 53, 112), (.88, 1, 43, 125)], 'drums': [(.15, .1, 36, 115), (.5, .1, 36, 115), (.7, .08, 38, 90), (.79, .08, 38, 100), (.88, 1.4, 49, 122)]}, 3.0), 0, 0).room(**HALL), -14.5)
bell = [(.1 + .11 * i, .1, 91 if i % 2 else 86, 105) for i in range(26)]
show('sl-jackpot', boom(0, m(6.2), -2).add(band({'bells': [], 'glock': bell + [(3.2 + .06 * i, .6, n, 100) for i, n in enumerate((84, 88, 91, 96, 100, 103, 108))], 'trumpet': chord([72, 76, 79], .3, .32, 115) + chord([77, 81, 84], .8, .32, 118) + chord([79, 83, 86], 1.3, .32, 120) + sum([chord([76, 79, 84], 1.8 + .15 * i, .12, 118) for i in range(3)], []) + chord([79, 84, 88, 91], 2.3, 2.4, 127),
     'brass': chord([60, 64, 67], .3, .32, 115) + chord([65, 69, 72], .8, .32, 116) + chord([67, 71, 74], 1.3, .32, 118) + chord([60, 67, 72, 76], 2.3, 2.4, 124), 'trombone': chord([48, 55], .3, .32, 115) + chord([41, 53], .8, .32, 116) + chord([43, 55], 1.3, .32, 118) + chord([48, 55, 60], 2.3, 2.4, 124), 'strings': chord([72, 79, 84, 88], 2.3, 2.6, 105),
     'timpani': [(.3, .3, 48, 118), (.8, .3, 41, 118), (1.3, .3, 43, 120)] + [(1.8 + .05 * i, .08, 43, 90 + i * 3) for i in range(10)] + [(2.3, 1.5, 48, 127)], 'drums': [(a, .1, 36, 118) for a in (.3, .8, 1.3, 1.8, 2.3)] + [(2.3, 2, 49, 125), (.3, 1, 57, 105)]}, 6.0), 0, 0).add(joy, 2.4, -10, hp=200, lp=5200).room(**HALL), -13.5)
for n, sec, rate, lv in (('coins', 1.5, 34, -18), ('coins-big', 3.9, 44, -16), ('coins-jack', 7.6, 52, -15.5)): put(n, coins(sec, rate).room(.1, .35), lv)
show('sweep', m(1.1).add('whoosh-medium-hard', 0, -2).add('swish-hard', .05, -7).add('shimmer-short-soft', .15, -11).room(.16, .5), -19.5)

# ---- the races
call = [(0, .15, 67), (.17, .13, 67), (.32, .13, 67), (.47, .32, 72), (.82, .15, 76), (.99, .15, 74), (1.16, .15, 76), (1.33, .47, 79), (1.84, .15, 77), (2.0, .15, 79), (2.17, 1.0, 84)]
show('derby', m(4.0).add(band({'trumpet': [(a, l, n, 118) for a, l, n in call], 'horn': [(a, l, n - 8 if n not in (67, 72, 84) else n - 5, 100) for a, l, n in call], 'trombone': [(a, l, 48 if n in (67, 72, 76, 79, 84) else 43, 100) for a, l, n in call],
     'timpani': [(a, .3, n, 115) for a, n in ((0, 43), (.47, 48), (.82, 48), (1.33, 43), (1.84, 43), (2.17, 48))] + [(2.17 + .05 * i, .06, 48, 112 - i * 4) for i in range(14)], 'drums': [(a, .1, 38, 105) for a in (0, .17, .32, .47, .82, .99, 1.16, 1.33, 1.84, 2.0)] + [(2.17, 1.4, 49, 118), (2.17, .1, 36, 120)]}, 3.8), 0, 0).add(joy2, 2.1, -13, hp=200, lp=4800).room(.28, .8), -15.5)
show('derby-turn', m(3.0).add(band({'trumpet': [(0, .1, 72, 115), (.11, .1, 76, 118), (.22, .1, 79, 120)] + chord([76, 79, 84], .33, 1.0, 127), 'trombone': [(0, .1, 60, 110), (.11, .1, 60, 110), (.22, .1, 62, 112)] + chord([48, 55, 64], .33, 1.0, 122), 'timpani': [(.33, .7, 48, 125)], 'drums': [(0, .08, 38, 95), (.11, .08, 38, 105), (.22, .08, 38, 112), (.33, 1.3, 49, 122), (.33, .1, 36, 125)]}, 2.8), 0, 0).add(joy, .3, -7, hp=200, lp=5200, fade=.7).room(.26, .75), -14.5)
show('race-in', m(1.3).add(thump(84, .35, drive=18), 0, -4).add('impactPlank_medium_003', 0, -8, -3).add('whoosh-fast-hard', 0, -8).add(band({'brass': chord([55, 59, 62, 67], .02, .3, 122), 'timpani': [(0, .4, 43, 118)], 'drums': [(0, .8, 49, 85)]}, 1.2), 0, -4).room(.2, .55), -16)
show('race-fire', m(1.7).add('034-explosion', 0, -4, 2).add('thrusterFire_001', 0, -8, fade=.4, cut=1.1).add(hiss(1.2, 400, 5200, [(0, 0), (.05, 1), (.35, .6), (1, 0)]), 0, -8).add(thump(70, .4), 0, -7).room(.16, .6), -16.5)
show('race-pass', m(1.4).add('whoosh-fast-hard', 0, -1, -2).add('swish-hard', .04, -4).add(band({'trumpet': chord([76, 83], .15, .1, 115) + chord([79, 84, 88], .27, .4, 122), 'brass': chord([64, 71], .15, .1, 112) + chord([60, 67, 72], .27, .4, 118), 'timpani': [(.27, .4, 48, 115)]}, 1.3), 0, -4).room(.2, .55), -16.5)
goal = boom(0, m(4.6), 1).add(band({'trumpet': chord([67, 71, 74], .08, .16, 118) + chord([72, 76, 79], .25, .16, 120) + chord([76, 79, 84, 88], .42, 1.6, 127), 'brass': chord([59, 62, 67], .08, .16, 115) + chord([60, 64, 67], .25, .16, 118) + chord([60, 67, 72], .42, 1.6, 124), 'trombone': chord([43, 55], .08, .16, 115) + chord([48, 55], .25, .16, 118) + chord([36, 48, 55], .42, 1.6, 124), 'timpani': [(.08, .1, 43, 115), (.25, .1, 48, 115), (.42, 1.2, 48, 127)], 'drums': [(.42, 1.8, 49, 122), (.42, .1, 36, 125)]}, 3.0), 0, 0)
goal.add(joy, .05, -4, hp=200, lp=5400, fade=.8).add(big(3.4), .3, -9, fade=1).add('185-fireworks', .6, -10, fade=.6)
show('race-goal', goal.room(.28, .8), -13)
show('gate', m(1.6).add(band({'bells': [(.0, .5, 88, 118)] + [(.07 * i, .1, 88, 100) for i in range(1, 9)]}, 1.4), 0, -7, decay=.45).add('mechanical-latch-heavy', 0, -2).add('impactMetal_heavy_003', 0, -4).add('freesound/gate-1', .02, -10, cut=.5).add('impactPlank_medium_004', .05, -4).add(thump(78, .3), .02, -7).room(.18, .55), -15.5)
cue['clock'] = cue['warn']

# ---------------------------------------------------------------- write the packs
out = sys.argv[1] if len(sys.argv) > 1 else '../../dist'
table = {}
for pack in ('foley', 'show'):
    ch = 1 if pack == 'foley' else 2; bits = []; at = 0
    # A pip first: decoders differ in how much silence they put before an mp3.
    lead = np.zeros((ch, int(.3 * SR)), np.float32); lead[:, int(.1 * SR):int(.1 * SR) + 60] = .9 * np.hanning(60); bits.append(lead); at += lead.shape[1]
    for name, takes in cue.items():
        for p, y in takes:
            if p != pack: continue
            table.setdefault(name, []).append([p[0], round(at / SR - .1, 4), round(y.shape[1] / SR, 3)]) if name != 'clock' else None
            if name == 'clock': continue
            bits += [y, np.zeros((ch, int(.06 * SR)), np.float32)]; at += y.shape[1] + int(.06 * SR)
    y = np.concatenate(bits, 1); sf.write('/tmp/' + pack + '.wav', y.T, SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/' + pack + '.wav', '-c:a', 'libmp3lame', '-b:a', '96k' if ch == 1 else '128k', '-map_metadata', '-1', out + '/sound-' + pack + '.mp3'], check=True)
    print(pack, round(y.shape[1] / SR, 1), 's', os.path.getsize(out + '/sound-' + pack + '.mp3'))
table['clock'] = table['warn']
with open(out + '/sound-map.mjs', 'w') as f:
    f.write('// Where each effect lies in the two packs: [pack, start, length] for every take.\n// Written by tools/sound/build.py; do not edit by hand.\nexport const map=' + json.dumps(table, separators=(',', ':')) + ';\n')
if len(sys.argv) > 2:
    os.makedirs(sys.argv[2], exist_ok=True)
    for name, takes in cue.items():
        for i, (p, y) in enumerate(takes): sf.write(f'{sys.argv[2]}/{name}-{i}.wav', y.T, SR)
