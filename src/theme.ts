/**
 * BouldR's visual language comes straight from the logo: faceted
 * climbing holds in two tones with a contrasting outline, a black
 * stick figure, the Jaro wordmark and a chalk-grey background.
 */
export const color = {
  chalk: '#F3F3F3',
  card: '#FFFFFF',
  ink: '#1E1E1E',
  inkSoft: '#5C5C5C',
  muted: '#8D8D8D',
  line: '#E3E3E1',
  lime: '#B6F27A',
  limeDeep: '#7ED63A',
  purple: '#7E6BC4',
  purpleDeep: '#5B3FAF',
  orange: '#D9763E',
  teal: '#12A27E',
  danger: '#C8372D',
} as const;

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

export const unknownHold: HoldColors = {
  light: '#E3E3E1',
  dark: '#CFCFCC',
  outline: '#B5B5B1',
};

export function holdColorsFor(number: number | null | undefined): HoldColors {
  return (number != null && holdColors[number]) || unknownHold;
}
