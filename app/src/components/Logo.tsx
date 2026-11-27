import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LOGO_RATIO, LOGO_XML } from './logoSources';
import { colors } from '../theme';

export type LogoVariant = keyof typeof LOGO_XML;

interface LogoProps {
  // icon: gradient P · horizontal: P + name side by side · stacked: P above name
  // wordmark: gradient name · monoLockup / monoSymbol: one flat color, set with `color`
  variant?: LogoVariant;
  // Give one dimension; the other follows the logo's proportions
  height?: number;
  width?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export default function Logo({ variant = 'horizontal', height, width, color = colors.forestDeep, style }: LogoProps) {
  const ratio = LOGO_RATIO[variant];
  const h = height ?? (width ? width / ratio : 32);
  const w = width ?? h * ratio;
  return <SvgXml xml={LOGO_XML[variant]} width={w} height={h} color={color} style={style} />;
}
