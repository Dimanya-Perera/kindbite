import { Text, type TextProps } from 'react-native';
import type { TextRole } from './styles';
import { useTheme } from './ThemeProvider';
import { textStyle } from './theme';

interface Props extends Omit<TextProps, 'style' | 'role'> {
  role?: TextRole;
  tone?: 'default' | 'brand' | 'muted' | 'inverse' | 'danger';
}

export function AppText({ role = 'body', tone = 'default', ...props }: Props) {
  const { colors: palette } = useTheme();
  const tones = {
    default: palette.tealInk,
    brand: palette.primaryText,
    muted: palette.mutedOlive,
    inverse: palette.white,
    danger: palette.danger,
  };

  return <Text {...props} style={[textStyle(role), { color: tones[tone] }]} />;
}
