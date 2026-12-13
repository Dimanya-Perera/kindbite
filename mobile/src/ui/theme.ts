import type { TextStyle } from 'react-native';
import tokens from '../../../design/tokens.json';
import { resolveText, type TextRole } from './styles';

export { tokens };
export const { palette, layout } = tokens;

export function textStyle(role: TextRole): TextStyle {
  const { family, size, weight } = resolveText(tokens, role);
  return { fontFamily: fontKey(family, weight), fontSize: size };
}

export function fontKey(family: string, weight: number) {
  return family.replaceAll(' ', '') + '_' + weight;
}
