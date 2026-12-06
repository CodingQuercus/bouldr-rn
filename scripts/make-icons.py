#!/usr/bin/env python3
"""
Renders BouldR's app icons and splash image from the logo SVG, with macOS `sips`.

    python3 scripts/make-icons.py

Uses the logo parts from scripts/logo_art.py (which reads assets/bouldr-logo*.svg),
so the icon is drawn from exactly the same shapes as the logo. Writes into assets/.
"""
import os
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import logo_art  # noqa: E402

ROOT = logo_art.ROOT
ASSETS = os.path.join(ROOT, 'assets')
W, H = logo_art.WIDTH, logo_art.HEIGHT
P = logo_art.PARTS

INK = '#282828'
CHALK = '#F3F3F3'
LIME = '#B6F27A'


def recolor(xml, pairs):
    for a, b in pairs:
        xml = xml.replace(a, b)
    return xml


def silhouette(xml, ink):
    """Every colour to one ink; mask fills (white) stay as they are."""
    return re.sub(r'(fill|stroke)="#[0-9A-Fa-f]{6}"', lambda m: f'{m.group(1)}="{ink}"', xml)


def group(xml, move=(0, 0), scale=1.0, centre=(0, 0)):
    mx, my = move
    cx, cy = centre
    return f'<g transform="translate({mx} {my}) translate({cx} {cy}) scale({scale}) translate({-cx} {-cy})">{xml}</g>'


def climber(reach=True, body=True):
    lines = P['climber']['xml'].split('\n')
    # logo_art puts the reaching arm last (two shapes).
    parts = (lines[:-2] if body else []) + (lines[-2:] if reach else [])
    return '\n'.join(parts)


# The icon: the climber's raised hand on the purple hold, his high foot on the orange
# one. The holds keep the size they have next to him in the logo, so the scale reads
# right, and the reaching arm is drawn over the hold so the hand grips it.
def grip(style):
    purple, orange, body, reach = P['purple']['xml'], P['orange']['xml'], climber(reach=False), climber(body=False)
    if style == 'lime':  # outlines in ink, like stickers, so they hold up on lime
        purple = recolor(purple, [('#BBF388', INK)])
        orange = recolor(orange, [('#00A27B', INK)])
    if style == 'dark':
        body, reach = recolor(body, [(INK, CHALK)]), recolor(reach, [(INK, CHALK)])
    if style == 'mono':
        purple, orange, body, reach = (silhouette(x, '#000000') for x in (purple, orange, body, reach))
    hand_x, hand_y = logo_art.HAND
    grip_x, grip_y = 451.7, 212  # where on the purple hold the hand lands
    return (group(orange, move=(126, 94), scale=0.6, centre=(125, 266))
            + body
            + group(purple, move=(hand_x - grip_x, hand_y - grip_y))
            + reach)


GRIP_BOUNDS = (213, 26, 503, 443)
MARK_BOUNDS = (62, 45, 574, 438)


def mark():
    """The logo without the wordmark."""
    return ''.join(P[k]['xml'] for k in ('green', 'purple', 'teal', 'orange', 'climber'))


def framed(content, bounds, fill, bg=None, size=1024):
    """Centre content in a square, scaled so its larger side is `fill` of the square."""
    x0, y0, x1, y1 = bounds
    s = fill * size / max(x1 - x0, y1 - y0)
    tx = size / 2 - (x0 + x1) / 2 * s
    ty = size / 2 - (y0 + y1) / 2 * s
    rect = f'<rect width="{size}" height="{size}" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{size}" height="{size}" viewBox="0 0 {size} {size}" fill="none">'
            f'{rect}<g transform="translate({tx:.1f} {ty:.1f}) scale({s:.4f})">{logo_art.defs}{content}</g></svg>')


def render(name, content, opaque=False, size=None, folder=ASSETS):
    out = os.path.join(folder, name)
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


def main():
    # iOS and the default icon.
    render('icon.png', framed(grip('lime'), GRIP_BOUNDS, 0.76, LIME), opaque=True)
    # iOS dark mode: the system draws the dark background, so it stays transparent.
    render('icon-dark.png', framed(grip('dark'), GRIP_BOUNDS, 0.76))
    # Android adaptive icon: launchers crop to a circle or squircle, so keep to the middle.
    render('adaptive-icon.png', framed(grip('lime'), GRIP_BOUNDS, 0.56))
    # Android 13 themed icons: one colour, the launcher tints it.
    render('adaptive-icon-mono.png', framed(grip('mono'), GRIP_BOUNDS, 0.56))
    render('favicon.png', framed(grip('lime'), GRIP_BOUNDS, 0.76, LIME), size=48)
    # Splash: the climber alone, where he stands in the logo, on a canvas the logo's
    # shape at 2x. app.json shows it as wide as the intro's logo, so he doesn't move.
    render('splash.png',
           f'<svg xmlns="http://www.w3.org/2000/svg" width="{W * 2}" height="{H * 2}" viewBox="0 0 {W} {H}" fill="none">{P["climber"]["xml"]}</svg>')


if __name__ == '__main__':
    main()
