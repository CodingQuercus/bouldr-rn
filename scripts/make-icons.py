#!/usr/bin/env python3
"""
Draws BouldR's app icons and splash image as SVG and renders them with macOS `sips`.

    python3 scripts/make-icons.py

The art is the original logo traced in its 512x512 space, the same numbers as
src/components/Logo.tsx (holds) and src/components/StickFigure.tsx (climber).
Change them together. Writes into assets/.
"""
import os
import subprocess
import tempfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ASSETS = os.path.join(ROOT, 'assets')

INK = '#1E1E1E'
CHALK = '#F3F3F3'
LIME = '#B6F27A'

# Holds from the logo: outline, darker facet, bolt (x, y, rotation), colours.
PURPLE = dict(light='#8E7DD3', dark='#5B3FAF', outline=LIME,
              o=[(359, 154), (406, 145), (434, 197.5), (415, 231), (392, 228), (375, 202), (327, 208)],
              f=[(359, 154), (406, 145), (431, 196)], bolt=(390, 179, 12))
ORANGE = dict(light='#E07A45', dark='#D04F0E', outline='#12A27E',
              o=[(92.5, 237.5), (127.5, 230), (149, 254), (156, 289), (138, 321), (105, 329), (74, 310), (66, 268)],
              f=[(69, 264), (92.5, 237.5), (127.5, 230), (149, 254), (157.5, 290)], bolt=(114, 281, 0))

# The climber's box sits at (199, 94) in the logo.
FIG_X, FIG_Y = 199, 94
HEAD = (72.5, 45.5, 23.5)
LIMBS = [  # points, stroke width
    ('67,68 87,263', 21),           # torso and standing leg
    ('66,152 12,146 10,208', 16.5),  # high step
    ('66,84 26,90 27,50', 14),       # bent arm
    ('70,76 117,73 121,5', 14),      # reaching arm
]


def P(p):
    return ' '.join(f'{x:.2f},{y:.2f}' for x, y in p)


def hold(h, scale=1.0, centre=(0, 0), move=(0, 0), outline=None, fill=None, stroke=7, bolt=True):
    cx, cy = centre
    mx, my = move

    def t(p):
        return [((x - cx) * scale + cx + mx, (y - cy) * scale + cy + my) for x, y in p]

    o, f = t(h['o']), t(h['f'])
    (bx, by), = t([h['bolt'][:2]])
    rot = h['bolt'][2]
    oc = outline or h['outline']
    s = f'<polygon points="{P(o)}" fill="{fill or h["light"]}"/>'
    if not fill:
        s += f'<polygon points="{P(f)}" fill="{h["dark"]}"/>'
    s += f'<polygon points="{P(o)}" fill="none" stroke="{oc}" stroke-width="{stroke * scale:.2f}" stroke-linejoin="miter"/>'
    if bolt:
        s += (f'<g transform="rotate({rot} {bx:.2f} {by:.2f})">'
              f'<ellipse cx="{bx:.2f}" cy="{by:.2f}" rx="{19 * scale:.2f}" ry="{12 * scale:.2f}" fill="#B9B9B9"/>'
              f'<ellipse cx="{bx:.2f}" cy="{by - 0.5 * scale:.2f}" rx="{13.5 * scale:.2f}" ry="{7.5 * scale:.2f}" fill="#F4F4F4"/></g>')
    return s


def figure(ink, limbs=(0, 1, 2, 3), head=True):
    s = f'<g transform="translate({FIG_X},{FIG_Y})"><g fill="none" stroke="{ink}" stroke-linejoin="miter">'
    for i in limbs:
        p, w = LIMBS[i]
        s += f'<polyline points="{p}" stroke-width="{w}"/>'
    s += '</g>'
    if head:
        s += f'<circle cx="{HEAD[0]}" cy="{HEAD[1]}" r="{HEAD[2]}" fill="{ink}"/>'
    return s + '</g>'


def grip(ink, outline=None, fill=None):
    """
    The icon: the climber's hand on the purple hold, his raised foot on the orange one.
    Holds stay the size they are in the logo next to him, so the scale reads right,
    and the reaching arm is drawn over the hold so the hand visibly grips it.
    """
    foot = hold(ORANGE, scale=0.62, centre=(110, 233), move=(209 - 110, 304 - 233), outline=outline, fill=fill, bolt=not fill)
    big = hold(PURPLE, move=(-44, -92), outline=outline, fill=fill, bolt=not fill)
    return foot + figure(ink, limbs=(0, 1, 2)) + big + figure(ink, limbs=(3,), head=False)


GRIP_BOUNDS = (178, 46, 400, 364)


def framed(content, bounds, height, bg=None):
    x0, y0, x1, y1 = bounds
    s = height / (y1 - y0)
    tx = 512 - (x0 + x1) / 2 * s
    ty = 512 - (y0 + y1) / 2 * s
    rect = f'<rect width="1024" height="1024" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{rect}'
            f'<g transform="translate({tx:.1f},{ty:.1f}) scale({s:.4f})">{content}</g></svg>')


def render(name, content, opaque=False, size=None):
    out = os.path.join(ASSETS, name)
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, 'icon.svg')
        with open(src, 'w') as f:
            f.write(content)
        if opaque:
            # The App Store refuses icons with an alpha channel, even a fully opaque one.
            jpg = os.path.join(tmp, 'icon.jpg')
            subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '100', src, '--out', jpg], check=True, capture_output=True)
            src = jpg
        subprocess.run(['sips', '-s', 'format', 'png', src, '--out', out], check=True, capture_output=True)
    if size:
        subprocess.run(['sips', '-Z', str(size), out], check=True, capture_output=True)
    print('wrote', os.path.relpath(out, ROOT))


# iOS and the default icon: ink climber on lime, holds outlined in ink like stickers.
render('icon.png', framed(grip(INK, outline=INK), GRIP_BOUNDS, 780, LIME), opaque=True)
# iOS dark mode: the system draws the dark background, so it stays transparent.
render('icon-dark.png', framed(grip(CHALK), GRIP_BOUNDS, 780))
# Android adaptive icon: launchers crop to a circle or squircle, so keep to the middle.
render('adaptive-icon.png', framed(grip(INK, outline=INK), GRIP_BOUNDS, 580))
# Android 13 themed icons: one colour, the launcher tints it.
render('adaptive-icon-mono.png', framed(grip('#000', outline='#000', fill='#000'), GRIP_BOUNDS, 580))
render('favicon.png', framed(grip(INK, outline=INK), GRIP_BOUNDS, 780, LIME), size=48)

# Splash: just the climber, where he stands in the logo (the 512 box drawn at 2x).
# app.json shows it at the same width as the intro's logo, so he doesn't move.
render('splash.png', f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512">{figure(INK)}</svg>')
