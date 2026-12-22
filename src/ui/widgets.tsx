/** Small building blocks shared by the menu and lobby screens. */
import { ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { CREAM, GOLD, GOLD_DARK } from './skin';
import { Avatar } from './avatars/Avatar';
import { Expression } from './avatars/characters';

export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
  icon?: ReactNode;
}

/** A row of large buttons of which one is selected. */
export function ChoiceRow<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
  testId,
}: {
  label: string;
  value: T | null;
  options: Choice<T>[];
  onChange: (v: T) => void;
  disabled?: boolean;
  testId: string;
}) {
  return (
    <Box>
      <Typography component="div" sx={{ color: GOLD, fontSize: 13, fontWeight: 700, mb: 0.75 }}>
        {label}
      </Typography>
      <Box role="radiogroup" aria-label={label} data-testid={testId} sx={{ display: 'flex', gap: 1 }}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <ButtonBase
              key={o.value}
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => !on && onChange(o.value)}
              data-testid={`${testId}-${o.value}`}
              sx={{
                fontFamily: 'inherit',
                flex: 1,
                minWidth: 0,
                minHeight: 44,
                px: 1,
                py: 0.75,
                flexDirection: 'column',
                gap: 0.25,
                borderRadius: '8px',
                border: '1px solid',
                borderColor: on ? GOLD : 'rgba(224,180,90,.25)',
                background: on ? 'linear-gradient(#7d2b40, #58203a)' : 'rgba(0,0,0,.25)',
                color: on ? '#fff' : CREAM,
                opacity: disabled && !on ? 0.45 : 1,
                transition: 'background .15s, border-color .15s',
                '&:hover': { borderColor: GOLD },
                '&.Mui-focusVisible': { outline: `2px solid ${GOLD}`, outlineOffset: 2 },
              }}
            >
              {o.icon}
              <Box component="span" sx={{ fontWeight: 700, fontSize: 14, lineHeight: 1.2, '&::first-letter': { textTransform: 'uppercase' }, display: 'block' }}>
                {o.label}
              </Box>
              {o.hint && (
                <Box component="span" sx={{ fontSize: 12, opacity: 0.8, lineHeight: 1.2 }}>
                  {o.hint}
                </Box>
              )}
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}

/** Character portrait in a gold ring; fills the width of its container. */
export function Portrait({ id, expression, faded }: { id: string; expression?: Expression; faded?: boolean }) {
  return (
    <Box
      sx={{
        width: '100%',
        aspectRatio: '1',
        borderRadius: '50%',
        overflow: 'hidden',
        border: `3px solid ${GOLD}`,
        boxShadow: `0 0 0 2px ${GOLD_DARK}, 0 6px 16px rgba(0,0,0,.4)`,
        opacity: faded ? 0.4 : 1,
        // the avatar sets its pixel size inline
        '& > div': { width: '100% !important', height: '100% !important' },
      }}
    >
      <Avatar id={id} expression={expression} />
    </Box>
  );
}
