#!/usr/bin/env python3
"""
Draws BouldR's app icons and splash image as SVG and renders them with macOS `sips`.

    python3 scripts/make-icons.py

The shapes are the same as in the app: the climber from components/StickFigure.tsx
and the holds from components/Hold.tsx. Writes into assets/.
"""
import os
import subprocess
import tempfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ASSETS = os.path.join(ROOT, 'assets')

INK = '#1E1E1E'
CHALK = '#F3F3F3'
LIME = '#B6F27A'
PURPLE = ('#8E7DD3', '#5B3FAF')
ORANGE = ('#E07A45', '#D04F0E')

# Holds in a 100x100 box (components/Hold.tsx).
BIG = ([(10, 20), (58, 6), (92, 34), (86, 74), (56, 94), (20, 84), (6, 54)],
       [(10, 20), (58, 6), (92, 34), (89, 54), (50, 46), (8, 37)])
FOOT = ([(30, 8), (70, 8), (92, 30), (92, 68), (70, 92), (30, 92), (8, 68), (8, 30)],
        [(30, 8), (70, 8), (92, 30), (92, 52), (48, 40), (8, 44), (8, 30)])


def pts(p, ox, oy, k):
    return ' '.join(f'{ox + x * k:.2f},{oy + y * k:.2f}' for x, y in p)


def hold(shape, ox, oy, k, light, dark, outline, bolt=True):
    o, f = shape
    s = f'<polygon points="{pts(o, ox, oy, k)}" fill="{light}"/>'
    if dark:
        s += f'<polygon points="{pts(f, ox, oy, k)}" fill="{dark}"/>'
    s += f'<polygon points="{pts(o, ox, oy, k)}" fill="none" stroke="{outline}" stroke-width="{7 * k:.2f}" stroke-linejoin="miter"/>'
    if bolt:
        s += (f'<ellipse cx="{ox + 50 * k:.2f}" cy="{oy + 55 * k:.2f}" rx="{17 * k:.2f}" ry="{11 * k:.2f}" fill="#B9B9B9"/>'
              f'<ellipse cx="{ox + 50 * k:.2f}" cy="{oy + 54 * k:.2f}" rx="{12 * k:.2f}" ry="{7 * k:.2f}" fill="#F4F4F4"/>')
    return s


def figure(ink):
    """The climber in his own 120x156 box (components/StickFigure.tsx)."""
    w = 12

    def line(p, sw):
        return f'<polyline points="{p}" stroke-width="{sw}"/>'

    return (f'<g fill="none" stroke="{ink}" stroke-linejoin="miter">'
            + line('56,40 60,100', w)
            + line('58,56 30,58 28,34', w * .75)
            + line('58,56 84,46 92,8', w * .75)
            + line('60,98 26,102 24,138', w * .9)
            + line('60,98 70,152', w * .9)
            + f'</g><circle cx="56" cy="26" r="15" fill="{ink}"/>')


def mark(ink, big, foot, height):
    """
    The icon's picture: the climber's hand on a big hold, his raised foot on a small one.
    Drawn in the climber's units, then scaled so it is `height` px tall, centred in 1024.
    """
    k = 0.42
    content = (hold(FOOT, 24 - 50 * k, 134, k, *foot, bolt=False)
               + figure(ink)
               + hold(BIG, 79, -61, 1, *big))
    x0, y0, x1, y1 = -2, -60, 176, 180
    s = height / (y1 - y0)
    tx = 512 - (x0 + x1) / 2 * s
    ty = 512 - (y0 + y1) / 2 * s
    return f'<g transform="translate({tx:.1f},{ty:.1f}) scale({s:.4f})">{content}</g>'


def svg(body, bg=None):
    rect = f'<rect width="1024" height="1024" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{rect}{body}</svg>'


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


purple_ink = (*PURPLE, INK)
orange_ink = (*ORANGE, INK)
purple_lime = (*PURPLE, LIME)
orange_teal = (*ORANGE, '#12A27E')

# iOS and the default icon: ink climber on lime, holds outlined in ink like stickers.
render('icon.png', svg(mark(INK, purple_ink, orange_ink, 760), LIME), opaque=True)
# iOS dark mode: the system draws the dark background, so it stays transparent.
render('icon-dark.png', svg(mark(CHALK, purple_lime, orange_teal, 760)))
# Android adaptive icon: launchers crop to a circle or squircle, so keep to the middle.
render('adaptive-icon.png', svg(mark(INK, purple_ink, orange_ink, 560)))
# Android 13 themed icons: one colour, the launcher tints it.
render('adaptive-icon-mono.png', svg(mark('#000', ('#000', None, '#000'), ('#000', None, '#000'), 560)))
render('favicon.png', svg(mark(INK, purple_ink, orange_ink, 760), LIME), size=48)

# Splash: just the climber, standing where he stands in components/Logo.tsx
# (LOGO_FIGURE in a 100-unit square). The intro grows the holds and wordmark around him.
FIG_LEFT, FIG_TOP, FIG_WIDTH = 30, 9, 40
u = 1024 / 100
fs = FIG_WIDTH * u / 120
render('splash.png', svg(f'<g transform="translate({FIG_LEFT * u:.2f},{FIG_TOP * u:.2f}) scale({fs:.4f})">{figure(INK)}</g>'))
