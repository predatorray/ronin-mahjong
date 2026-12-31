/** Cards in the middle of the screen, and the rows and controls of the forms in them. */
import { KeyboardEvent, ReactNode, createContext, useContext, useId, useRef } from 'react';
import { Box, ButtonBase, Dialog, InputBase, InputBaseProps, Typography } from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { BLUSH, CANDY, CREAM, CandyName, PETAL, PLUM, PLUM_SOFT, ROSE, alpha } from './colors';
import { CandyButton, RoundButton } from './candy';
import { useMetrics } from './metrics';
import { useT } from '../i18n';

/** Whether panels are a part of the page instead of lying over it */
export const PanelInPage = createContext(false);

/** A card over a dimmed background. A click outside, Escape and the ✕ close it. */
export function Panel({
  title,
  width,
  height,
  close,
  closeTestId,
  children,
  ...rest
}: {
  title: string;
  /** in the units of a phone, like all lengths in these components */
  width: number;
  /** as high as the content if it is left out */
  height?: number;
  close?: () => void;
  closeTestId?: string;
  children: ReactNode;
  'data-testid'?: string;
}) {
  const m = useMetrics();
  const { t } = useT();
  const id = useId();
  const inPage = useContext(PanelInPage);
  const card = {
    width: `min(${m(width)}px, 100vw - 20px)`,
    height: height ? `min(${m(height)}px, 100dvh - 20px)` : undefined,
    maxWidth: 'none',
    maxHeight: 'calc(100dvh - 20px)',
    m: 0,
    display: 'flex',
    flexDirection: 'column',
    background: CREAM,
    color: PLUM,
    borderRadius: `${m(24)}px`,
    border: `${m(3)}px solid #fff`,
    boxShadow: `0 ${m(8)}px ${m(36)}px ${alpha(PLUM, 0.4)}`,
    overflow: 'hidden',
  } as const;
  const content = (
    <>
      <Box
        sx={{
          flexShrink: 0,
          height: m(46),
          display: 'grid',
          gridTemplateColumns: `${m(44)}px 1fr ${m(44)}px`,
          alignItems: 'center',
          background: `linear-gradient(${CANDY.pink.top}, ${CANDY.pink.bottom})`,
        }}
      >
        <span />
        <Typography
          id={id}
          component="h2"
          noWrap
          sx={{ textAlign: 'center', color: '#fff', fontSize: m(18), fontWeight: 800, textShadow: `0 1px 0 ${alpha(CANDY.pink.lip, 0.6)}` }}
        >
          {title}
        </Typography>
        {close && <RoundButton icon={CloseRounded} label={t('common.close')} size={28} onClick={close} data-testid={closeTestId ?? 'panel-close'} />}
      </Box>
      <Box sx={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}>{children}</Box>
    </>
  );
  if (inPage) {
    return (
      <Box component="section" aria-labelledby={id} {...rest} sx={{ ...card, boxSizing: 'border-box' }}>
        {content}
      </Box>
    );
  }
  return (
    <Dialog
      open
      onClose={close}
      aria-labelledby={id}
      transitionDuration={{ enter: 200, exit: 0 }}
      maxWidth={false}
      slotProps={{
        backdrop: { sx: { background: alpha(PLUM, 0.45) } },
        paper: { ...rest, sx: card },
      }}
    >
      {content}
    </Dialog>
  );
}

export interface Answer {
  title: string;
  candy?: CandyName;
  action: () => void;
  'data-testid'?: string;
}

/** A question with up to three answers. */
export function QuestionPanel({ title, text, answers, close, ...rest }: { title: string; text: string; answers: Answer[]; close: () => void; 'data-testid'?: string }) {
  const m = useMetrics();
  return (
    <Panel title={title} width={400} close={close} {...rest}>
      <Box sx={{ p: `${m(20)}px`, display: 'grid', gap: `${m(18)}px` }}>
        <Typography sx={{ textAlign: 'center', fontSize: m(15), fontWeight: 600, whiteSpace: 'pre-line' }}>{text}</Typography>
        <Box sx={{ display: 'flex', gap: `${m(12)}px` }}>
          {answers.map((a) => (
            <Box key={a.title} sx={{ flex: 1, minWidth: 0 }}>
              <CandyButton candy={a.candy} size={15} wide onClick={a.action} data-testid={a['data-testid']}>
                {a.title}
              </CandyButton>
            </Box>
          ))}
        </Box>
      </Box>
    </Panel>
  );
}

/** A row of a form: title, optional explanation, and a control on the right (or below, with `stack`). */
export function FormRow({ title, help, stack, children }: { title: string; help?: string; stack?: boolean; children?: ReactNode }) {
  const m = useMetrics();
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: stack ? 'column' : 'row',
        flexWrap: stack ? 'nowrap' : 'wrap',
        alignItems: stack ? 'stretch' : 'center',
        justifyContent: 'flex-end',
        columnGap: `${m(12)}px`,
        rowGap: `${m(6)}px`,
        minHeight: m(44),
        px: `${m(14)}px`,
        py: `${m(7)}px`,
        borderRadius: `${m(14)}px`,
        background: '#fff',
        border: `1.5px solid ${BLUSH}`,
      }}
    >
      <Box sx={{ flex: stack ? undefined : '1 1 0', minWidth: stack ? 0 : `${m(110)}px` }}>
        <Typography component="div" sx={{ fontSize: m(14), fontWeight: 700, lineHeight: 1.25 }}>
          {title}
        </Typography>
        {help && (
          <Typography component="div" sx={{ fontSize: m(11), fontWeight: 500, color: PLUM_SOFT, lineHeight: 1.3 }}>
            {help}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  );
}

export interface ChoiceOption<T> {
  value: T;
  title: string;
  disabled?: boolean;
}

/** One of several choices next to each other. */
export function ChoiceBar<T extends string | number>({
  label,
  options,
  value,
  onChange,
  wide,
  testId,
}: {
  label: string;
  options: ChoiceOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** take all the width there is */
  wide?: boolean;
  /** each option gets `<testId>-<value>` */
  testId?: string;
}) {
  const m = useMetrics();
  const bar = useRef<HTMLDivElement>(null);
  const move = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const open = options.filter((o) => !o.disabled);
    const at = open.findIndex((o) => o.value === value);
    const next = open[(at + step + open.length) % open.length];
    if (!next) return;
    onChange(next.value);
    bar.current?.querySelector<HTMLElement>(`[data-value="${next.value}"]`)?.focus();
  };
  return (
    <Box
      ref={bar}
      role="radiogroup"
      aria-label={label}
      data-testid={testId}
      onKeyDown={move}
      sx={{ display: 'flex', gap: `${m(3)}px`, p: `${m(3)}px`, borderRadius: 99, background: BLUSH, width: wide ? '100%' : undefined, minWidth: 0, maxWidth: '100%' }}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <ButtonBase
            key={o.value}
            disableRipple
            role="radio"
            aria-checked={on}
            data-value={o.value}
            data-testid={testId && `${testId}-${o.value}`}
            disabled={o.disabled}
            tabIndex={on || (i === 0 && !options.some((x) => x.value === value)) ? 0 : -1}
            onClick={() => !on && onChange(o.value)}
            sx={{
              flex: wide ? '1 1 0' : undefined,
              minWidth: 0,
              minHeight: m(30),
              px: `${m(wide ? 6 : 12)}px`,
              borderRadius: 99,
              fontFamily: 'inherit',
              fontSize: m(13),
              fontWeight: on ? 800 : 600,
              lineHeight: 1.15,
              color: on ? '#fff' : PLUM_SOFT,
              background: on ? ROSE : 'transparent',
              transition: 'background .15s, color .15s',
              '@media (hover: hover)': { '&:hover': { background: on ? ROSE : '#ffd6e4' } },
              '&.Mui-focusVisible': { outline: `2px solid ${PLUM}`, outlineOffset: 1 },
              '&.Mui-disabled': { opacity: 0.45 },
            }}
          >
            {o.title}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** An on/off switch. */
export function Toggle({ label, on, onChange, ...rest }: { label: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean; 'data-testid'?: string }) {
  const m = useMetrics();
  return (
    <ButtonBase
      disableRipple
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      {...rest}
      sx={{
        flexShrink: 0,
        width: m(48),
        height: m(29),
        borderRadius: 99,
        justifyContent: 'flex-start',
        background: on ? ROSE : '#e6d3dc',
        transition: 'background .2s',
        '&.Mui-focusVisible': { outline: `2px solid ${PLUM}`, outlineOffset: 2 },
        '&.Mui-disabled': { opacity: 0.6 },
      }}
    >
      <Box
        component="span"
        sx={{
          width: m(25),
          height: m(25),
          ml: `${m(2)}px`,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 2px 4px rgba(0,0,0,.2)',
          transform: on ? `translateX(${m(19)}px)` : 'none',
          transition: 'transform .2s cubic-bezier(.3,1.3,.6,1)',
        }}
      />
    </ButtonBase>
  );
}

/** A text field. */
export function CuteField({ label, testId, maxLength, list, sx, ...rest }: Omit<InputBaseProps, 'inputProps'> & { label: string; testId?: string; maxLength?: number; /** id of a datalist */ list?: string }) {
  const m = useMetrics();
  return (
    <InputBase
      fullWidth
      {...rest}
      slotProps={{ input: { 'aria-label': label, 'data-testid': testId, maxLength, list, autoCapitalize: 'off', spellCheck: false } as never }}
      sx={[
        {
          minWidth: 0,
          minHeight: m(42),
          px: `${m(14)}px`,
          // smaller text would make a phone zoom in
          fontSize: Math.max(16, m(16)),
          fontWeight: 700,
          color: PLUM,
          background: '#fff',
          borderRadius: `${m(14)}px`,
          border: `2px solid ${PETAL}`,
          '&.Mui-focused': { borderColor: ROSE },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}
