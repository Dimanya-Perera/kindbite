import type Design from '../../../design/tokens.json';

type Tokens = typeof Design;
export type ButtonVariant = keyof Tokens['themes']['light'];
export type TextRole = keyof Tokens['typography'];

export function resolveText(tokens: Tokens, role: TextRole) {
  const { font, size, weight } = tokens.typography[role];
  return { family: tokens.fonts[font as keyof Tokens['fonts']], size, weight };
}

export function resolveButton(tokens: Tokens, variant: ButtonVariant) {
  const rule = tokens.themes.light[variant];
  const palette = tokens.palette;
  const color = (key: string | null | undefined) =>
    key ? palette[key as keyof typeof palette] : null;
  const height = rule.height[0];

  return {
    fill: color(rule.fill[0]),
    text: color(rule.text[0]),
    border: color('border' in rule ? rule.border[0] : null),
    borderWidth: rule.borderWidth[0],
    height,
    radius: 'radius' in rule ? rule.radius === 'pill' ? height / 2 : rule.radius[0] : 0,
    touchWidth: tokens.layout.minimumTouchTarget,
    touchHeight: Math.max(height, tokens.layout.minimumTouchTarget),
    label: resolveText(tokens, 'button'),
  };
}
