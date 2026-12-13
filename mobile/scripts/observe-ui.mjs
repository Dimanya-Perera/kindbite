import { readFileSync, writeFileSync } from 'node:fs';
import { resolveButton, resolveText } from '../src/ui/styles.ts';

const tokens = JSON.parse(readFileSync(new URL('../../design/tokens.json', import.meta.url), 'utf-8'));
const observations = {
  theme: 'light',
  buttons: Object.keys(tokens.themes.light).map((variant) => ({
    name: 'Button / ' + variant,
    variant,
    ...resolveButton(tokens, variant),
  })),
  text: Object.keys(tokens.typography).map((role) => ({
    name: 'AppText / ' + role,
    role,
    ...resolveText(tokens, role),
  })),
};

writeFileSync(new URL('../ui-observations.json', import.meta.url), JSON.stringify(observations, null, 2));
