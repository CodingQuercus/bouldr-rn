/**
 * BouldR's visual language comes straight from the logo: faceted
 * climbing holds in two tones with a contrasting outline, a black
 * stick figure, the Jaro wordmark and a chalk-grey background.
 */
export type Scheme = 'light' | 'dark';

/**
 * Colours by role, one palette per mode. Screens only ever read these names, never hex
 * values, so a colour is changed here once and every screen follows.
 */
export type Palette = {
  /** Screen background: chalk in light, near-black in dark. */
  bg: string;
  card: string;
  cardPressed: string;
  /** Translucent card, for buttons over a photo. */
  glass: string;
  text: string;
  textSoft: string;
  muted: string;
  line: string;
  /** Dashed borders, like the empty photo slot. */
  dash: string;
  /** The summary cards on Projects and Log. */
  hero: string;
  heroText: string;
  heroSoft: string;
  heroCaption: string;
  heroLine: string;
  heroStep: string;
  /** Pyramid dashes for the darkest holds, which vanish on the hero card. */
  heroGhost: string;
  /** Chosen chips, keys and segments, and the text on them. */
  selected: string;
  onSelected: string;
  /** The accent text on a chosen segment or key. */
  onSelectedAccent: string;
  /** Solid buttons that aren't the lime sticker. */
  inverse: string;
  onInverse: string;
  /** The sticker look: lime body, ink outline and a hard offset shadow. */
  stickerShadow: string;
  /** The same look on a card-coloured button: its outline and shadow. */
  raisedLine: string;
  raisedShadow: string;
  lime: string;
  limeDeep: string;
  /** Always dark: outlines on stickers and holds, and text on lime. */
  ink: string;
  /** Always white: grade labels on holds. */
  white: string;
  danger: string;
  /** The logo's ink: the climber and the wordmark. */
  logoInk: string;
};

const lime = '#B6F27A';
const limeDeep = '#7ED63A';
const ink = '#1E1E1E';
const white = '#FFFFFF';

export const palettes: Record<Scheme, Palette> = {
  light: {
    bg: '#F3F3F3',
    card: white,
    cardPressed: '#FAFAF8',
    glass: 'rgba(255,255,255,0.9)',
    text: ink,
    textSoft: '#5C5C5C',
    muted: '#8D8D8D',
    line: '#E3E3E1',
    dash: '#C9C9C5',
    hero: ink,
    heroText: white,
    heroSoft: '#B4B4B0',
    heroCaption: '#8D8D8A',
    heroLine: '#3A3A3A',
    heroStep: '#2E2E2C',
    heroGhost: '#9A9A96',
    selected: ink,
    onSelected: white,
    onSelectedAccent: lime,
    inverse: ink,
    onInverse: white,
    stickerShadow: ink,
    raisedLine: ink,
    raisedShadow: ink,
    lime,
    limeDeep,
    ink,
    white,
    danger: '#C8372D',
    logoInk: '#282828',
  },
  dark: {
    bg: '#121212',
    card: '#1E1E1D',
    cardPressed: '#262625',
    glass: 'rgba(30,30,29,0.9)',
    text: '#F1F1EE',
    textSoft: '#B4B4AF',
    muted: '#86867F',
    line: '#2E2E2C',
    dash: '#4A4A47',
    hero: '#262625',
    heroText: '#F1F1EE',
    heroSoft: '#B4B4AF',
    heroCaption: '#86867F',
    heroLine: '#3A3A38',
    heroStep: '#343432',
    heroGhost: '#8A8A84',
    selected: lime,
    onSelected: ink,
    onSelectedAccent: ink,
    inverse: '#F1F1EE',
    onInverse: ink,
    // A deep green under the lime: a light shadow looked like a cut-out, and ink vanishes.
    stickerShadow: '#3F7A1E',
    raisedLine: '#5A5A56',
    raisedShadow: '#000000',
    lime,
    limeDeep,
    ink,
    white,
    danger: '#FF6B5E',
    logoInk: '#F1F1EE',
  },
};

export const font = {
  display: 'Jaro_400Regular',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  /** Grade labels: Jaro's C reads as a bracket at small sizes. */
  grade: 'Inter_800ExtraBold',
} as const;

/** One hold colourway per grade number, like taped colours at a gym. */
export type HoldColors = { light: string; dark: string; outline: string };

export const holdColors: Record<number, HoldColors> = {
  3: { light: '#B6F27A', dark: '#7ED63A', outline: '#7E6BC4' },
  4: { light: '#16AE87', dark: '#24855A', outline: '#D9763E' },
  5: { light: '#FFD54F', dark: '#F2B51E', outline: '#7E6BC4' },
  6: { light: '#E07A45', dark: '#D04F0E', outline: '#12A27E' },
  7: { light: '#8E7DD3', dark: '#5B3FAF', outline: '#B6F27A' },
  8: { light: '#3D3D3D', dark: '#1E1E1E', outline: '#E07A45' },
};

/** The full-screen photo is black in both modes, like any photo viewer. */
export const photoViewer = { backdrop: '#000000', button: 'rgba(0,0,0,0.55)', icon: '#F1F1EE' };

/** The bolt hole drawn on a hold: its rim and its shine. */
export const holdBolt = { rim: '#B9B9B9', shine: '#F4F4F4' };

export const unknownHold: HoldColors = {
  light: '#E3E3E1',
  dark: '#CFCFCC',
  outline: '#B5B5B1',
};

export function holdColorsFor(number: number | null | undefined): HoldColors {
  return (number != null && holdColors[number]) || unknownHold;
}
