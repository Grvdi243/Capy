"""Synthèse originale des six bruitages du Bazar. Exécuter avec python tools/farces_sons.py."""
from math import cos, exp, sin, sqrt, tanh, tau
from pathlib import Path
from random import Random
from struct import pack
import wave


RATE = 22050
OUT = Path(__file__).resolve().parents[1] / "public" / "audio" / "sfx"


def ease(t):
    p = max(0, min(1, t))
    return p*p*(3-2*p)


def band():
    """Résonateur à bande passante réglable, avec compensation de niveau du souffle."""
    y = prev = 0

    def filter_sample(x, freq, width):
        nonlocal y, prev
        r = exp(-tau*width/(2*RATE))
        angle = tau*freq/RATE
        excitation = x*sin(angle)*sqrt(6*(1-r*r))
        y, prev = excitation + 2*r*cos(angle)*y - r*r*prev, y
        return y

    return filter_sample


def growl(noise, length):
    chest, throat, snarl, air = band(), band(), band(), band()
    phase = rough = 0
    for i in range(length):
        t = i/RATE
        jaw = sin(2.85*t)**2
        rough = .99*rough+.11*noise()
        f = 75 + 37*jaw - 17*t + 4*sin(44*t) + 2*rough
        phase += tau*f/RATE
        # L'alternance de deux impulsions inégales crée la sous-harmonique.
        glottis = max(0, cos(phase))**9*(1+.51*cos(.5*phase)+.23*rough)
        breath = noise()
        rasp = glottis*(1+.45*breath) + .043*breath
        voice = .42*chest(rasp, 164+79*jaw, 100)
        voice += .27*throat(rasp, 423+148*jaw+15*rough, 114)
        voice += .12*snarl(rasp, 971-210*jaw, 192)
        voice += .25*sin(phase*.5) + .28*sin(phase)
        envelope = ease(t/.18)*ease((1.28-t)/.39)
        yield envelope*(.77+.18*sin(26*t)+.06*rough)*voice + .065*air(breath, 1320, 980)*ease(t/.14)*ease((1.3-t)/.25)


def rattle(noise, length):
    low, rock, wood, chip = band(), band(), band(), band()
    for i in range(length):
        t = i/RATE
        rumble = (.61+.28*sin(13*t)+.12*sin(40*t))*ease(t/.23)*ease((2-t)/.61)
        x = noise()
        sound = (.67*low(x, 58, 46)+.41*rock(x, 147, 104))*rumble
        # Salves de bois fendu suivies de petits chocs plus aigus.
        for start, pitch in ((.22, 319), (.63, 421), (1.14, 267), (1.48, 552)):
            u = t-start
            if 0 <= u < .36:
                crack = exp(-14*u)*(.16+.84*max(0, sin(168*u+260*u*u))**5)
                sound += .82*crack*wood(x, pitch*(1.32-u), 48)
                sound += .35*chip(x, 1430+560*cos(93*u), 741)*max(0, sin(252*u))**12*exp(-6*u)
        yield sound


def thump(noise, length):
    puff, cloth = band(), band()
    for i in range(length):
        t = i/RATE
        x = noise()
        fabric = cloth(x, 1590-990*t, 1290)*(.28+.7*sin(76*t)**6)
        u = max(0, t-.027)
        hit = sin(tau*(78*u+4*(1-exp(-27*u))))
        yield (.98*hit+.59*puff(x, 174, 143))*ease(u/.009)*exp(-17*u) + .23*fabric*ease(t/.02)*exp(-8*t)


def squeak(noise, length):
    breath = band()
    phase = 0
    for i in range(length):
        t = i/RATE
        u, pitch = (t/.174, 1440) if t < .21 else ((t-.21)/.25, 1220)
        if not 0 <= u <= 1:
            yield 0
            continue
        f = pitch*(1+.56*sin(3.77*u)+.033*sin(36*u)+.022*noise())
        phase += tau*f/RATE
        tone = sin(phase) + .24*sin(2*phase+.3) + .08*sin(3*phase)
        yield (tone+.21*breath(noise(), f, 810))*ease(u/.17)*ease((1-u)/.48)*(.85+.15*sin(25*u))


def gust(noise, length):
    body, hiss, whistle = band(), band(), band()
    for i in range(length):
        t = i/RATE
        sweep = ease(t/1.53)*ease((2.8-t)/1.44)
        swirl = sin(7*t+2*sin(2.1*t))
        x = noise()
        wind = .6*body(x, 134+131*sweep, 172)+.14*hiss(x, 950+268*swirl, 800)
        wind += .18*whistle(x, 383+245*sweep+68*swirl, 19)
        yield wind*(.62+.38*sweep+.16*swirl)*ease(t/.89)*ease((2.8-t)/.95)


def vacuum(noise, length):
    air, fan = band(), band()
    motor = []
    for i in range(length):
        t = i/RATE
        phase = tau*196*t+.51*sin(tau*3*t)+.24*sin(tau*7*t)
        hum = .53*sin(phase)+.18*sin(2*phase)+.1*sin(6*phase)
        motor.append(hum+.38*air(noise(), 495, 416)+.24*fan(noise(), 1870, 1520))
    # Boucle Web Audio de 0,15 à 1,15 s. Le souffle rejoint sa copie décalée
    # d'une seconde avant le raccord. Les harmoniques sont déjà périodiques.
    for i,x in enumerate(motor):
        t = i/RATE
        mix = ease((t-1.02)/.11)
        if mix:
            x += mix*(motor[i-RATE]-x)
        yield x*ease(t/.135)*ease((1.3-t)/.14)


def write(synth, seconds, seed):
    rng = Random(seed)
    samples = list(synth(lambda: rng.uniform(-1, 1), round(RATE*seconds)))
    # Compression douce des crêtes, marge pour le mixage et bords sans clic.
    rms = sqrt(sum(x*x for x in samples)/len(samples))
    pcm = [round(28500*tanh(.29*x/rms)*ease(min(i,len(samples)-1-i)/120))
           for i,x in enumerate(samples)]
    with wave.open(str(OUT / (synth.__name__+".wav")), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        wav.writeframes(pack(f"<{len(pcm)}h", *pcm))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for index, (sound, duration) in enumerate(((growl, 1.3), (rattle, 2), (thump, .42),
                                               (squeak, .47), (gust, 2.8), (vacuum, 1.3))):
        write(sound, duration, seed=1591+index)
