/** Glossy buttons and small coloured labels. */
import { ReactNode, forwardRef } from 'react';
import { Box, ButtonBase, ButtonBaseProps, SvgIconProps } from '@mui/material';
import type { ComponentType } from 'react';
import { CANDY, CandyName, ROSE, alpha } from './colors';
import { useMetrics } from './metrics';

export type Icon = ComponentType<SvgIconProps>;

/** Gradient, highlight, white rim, and a lip that a press pushes in. Lengths are in pixels. */
export function candySx(name: CandyName, radius: number, depth: number) {
  const c = CANDY[name];
  const rim = Math.max(1.5, depth * 0.55);
  const body = (lip: number) =>
    `inset 0 0 0 ${rim}px rgba(255,255,255,.92), 0 ${lip}px 0 ${c.lip}, 0 ${lip * 2}px ${depth * 1.4}px ${alpha(c.lip, 0.35)}`;
  return {
    position: 'relative',
    fontFamily: 'inherit',
    fontWeight: 800,
    color: c.text,
    borderRadius: `${radius}px`,
    background: `linear-gradient(${c.top}, ${c.bottom})`,
    boxShadow: body(depth),
    marginBottom: `${depth}px`,
    textShadow: name === 'milk' ? 'none' : `0 1px 0 ${alpha(c.lip, 0.7)}`,
    transition: 'transform .12s cubic-bezier(.3,1.6,.6,1), box-shadow .12s, filter .15s, opacity .15s',
    // the highlight, under the label
    '&::before': {
      content: '""',
      position: 'absolute',
      top: depth * 0.9,
      left: depth * 1.3,
      right: depth * 1.3,
      height: '42%',
      borderRadius: `${radius * 0.72}px`,
      background: 'linear-gradient(rgba(255,255,255,.62), rgba(255,255,255,.08))',
      pointerEvents: 'none',
    },
    '& > *': { position: 'relative' },
    '@media (hover: hover)': { '&:hover': { filter: 'brightness(1.05)' } },
    '&:active': { transform: `translateY(${depth * 0.8}px) scale(.97)`, boxShadow: body(depth * 0.2) },
    '&.Mui-focusVisible': { outline: `${rim + 1}px solid ${ROSE}`, outlineOffset: 2 },
    '&.Mui-disabled': { filter: 'saturate(.25)', opacity: 0.6 },
  } as const;
}

export type CandySurfaceProps = Omit<ButtonBaseProps, 'color'> & { candy: CandyName; radius: number; depth: number };

/** A glossy button with any content. */
export const CandySurface = forwardRef<HTMLButtonElement, CandySurfaceProps>(function CandySurface({ candy, radius, depth, sx, ...rest }, ref) {
  return <ButtonBase ref={ref} disableRipple {...rest} sx={[candySx(candy, radius, depth), ...(Array.isArray(sx) ? sx : [sx])]} />;
});

export interface CandyButtonProps {
  children: ReactNode;
  icon?: Icon;
  /** the icon comes after the text, for buttons that lead on */
  iconLast?: boolean;
  candy?: CandyName;
  size?: number;
  /** take all the width there is */
  wide?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: 'button' | 'submit';
  autoFocus?: boolean;
  'data-testid'?: string;
  'aria-label'?: string;
}

/** A glossy button with a text and, if wanted, an icon. */
export function CandyButton({ children, icon: Icon, iconLast, candy = 'pink', size = 17, wide, ...rest }: CandyButtonProps) {
  const m = useMetrics();
  const symbol = Icon && <Icon sx={{ fontSize: m(size * 1.25), flexShrink: 0 }} />;
  return (
    <CandySurface
      candy={candy}
      radius={m(size * 1.1)}
      depth={m(4)}
      {...rest}
      sx={{
        width: wide ? '100%' : undefined,
        flexShrink: wide ? 1 : 0,
        minWidth: 0,
        minHeight: m(size * 2.35),
        px: `${m(size * 1.05)}px`,
        gap: `${m(size * 0.4)}px`,
        fontSize: m(size),
        lineHeight: 1.1,
      }}
    >
      {!iconLast && symbol}
      <Box component="span" sx={{ minWidth: 0 }}>
        {children}
      </Box>
      {iconLast && symbol}
    </CandySurface>
  );
}

export interface RoundButtonProps extends Omit<CandySurfaceProps, 'candy' | 'radius' | 'depth'> {
  icon: Icon;
  label: string;
  candy?: CandyName;
  size?: number;
}

/** A round button with an icon, for the corners of a screen. */
export const RoundButton = forwardRef<HTMLButtonElement, RoundButtonProps>(function RoundButton(
  { icon: Icon, label, candy = 'milk', size = 40, ...rest },
  ref,
) {
  const m = useMetrics();
  return (
    <CandySurface
      ref={ref}
      candy={candy}
      radius={m(size / 2)}
      depth={m(3)}
      aria-label={label}
      title={label}
      {...rest}
      sx={{ width: m(size), height: m(size), flexShrink: 0 }}
    >
      <Icon sx={{ fontSize: m(size * 0.56) }} />
    </CandySurface>
  );
});

/** A small coloured label. */
export function Pill({
  children,
  icon: Icon,
  color,
  textColor = '#fff',
  size = 11,
  ...rest
}: {
  children: ReactNode;
  icon?: Icon;
  color: string;
  textColor?: string;
  size?: number;
  'data-testid'?: string;
}) {
  const m = useMetrics();
  return (
    <Box
      component="span"
      {...rest}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: `${m(3)}px`,
        maxWidth: '100%',
        px: `${m(size * 0.75)}px`,
        py: `${m(size * 0.22)}px`,
        borderRadius: 99,
        background: color,
        color: textColor,
        fontSize: m(size),
        fontWeight: 700,
        lineHeight: 1.25,
        whiteSpace: 'nowrap',
      }}
    >
      {Icon && <Icon sx={{ fontSize: '1.2em' }} />}
      <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {children}
      </Box>
    </Box>
  );
}
