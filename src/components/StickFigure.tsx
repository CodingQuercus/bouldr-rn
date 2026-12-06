import { useMemo } from 'react';
import { SvgXml } from 'react-native-svg';
import { useTheme } from '@/lib/theme';
import { palettes } from '@/theme';
import { LOGO_CLIMBER, LOGO_DEFS, type LogoPart } from './logoArt';

/** The ink the logo SVG is drawn in. In dark mode it's swapped for a light one. */
export const LOGO_INK = palettes.light.logoInk;

/** One part of the logo as its own drawing, cropped to the part's box. */
export function logoPartXml(part: LogoPart, recolor?: [string, string]) {
  const { x, y, w, h } = part.box;
  let body = part.xml;
  if (recolor) body = body.split(recolor[0]).join(recolor[1]);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${x} ${y} ${w} ${h}" fill="none">${LOGO_DEFS}${body}</svg>`;
}

/** The climber from the logo. `size` is his width; he's a bit over twice as tall. */
export function StickFigure({ size = 120, ink }: { size?: number; ink?: string }) {
  const { c } = useTheme();
  ink ??= c.logoInk;
  const { w, h } = LOGO_CLIMBER.box;
  const xml = useMemo(() => logoPartXml(LOGO_CLIMBER, [LOGO_INK, ink]), [ink]);
  return <SvgXml xml={xml} width={size} height={(size * h) / w} />;
}
