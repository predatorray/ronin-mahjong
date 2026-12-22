import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Switch, Typography } from '@mui/material';
import { DEFAULT_RULES, RuleConfig } from '../../engine/rules';
import { useT } from '../i18n';
import { ChoiceRow } from '../widgets';
import { GOLD, dialogPaper } from '../skin';

const COMMON = ['redFives', 'openTanyao', 'doubleRon', 'bust'] as const;
const ADVANCED = ['abortiveDraws', 'nagashiMangan', 'doubleYakuman', 'kiriageMangan', 'agariYame'] as const;
const TOGGLES = [...COMMON, ...ADVANCED];
const TIMERS = [0, 10, 20, 30, 60];

/** Whether the optional rules are the usual online ones (length is shown separately) */
export function isStandard(r: RuleConfig): boolean {
  return r.turnSeconds === DEFAULT_RULES.turnSeconds && TOGGLES.every((k) => r[k] === DEFAULT_RULES[k]);
}

export function RulesDialog({
  open,
  rules,
  editable,
  onChange,
  onClose,
}: {
  open: boolean;
  rules: RuleConfig;
  editable: boolean;
  onChange: (r: RuleConfig) => void;
  onClose: () => void;
}) {
  const { t } = useT();
  const reset = () => {
    const next = { ...rules, turnSeconds: DEFAULT_RULES.turnSeconds };
    for (const k of TOGGLES) next[k] = DEFAULT_RULES[k];
    onChange(next);
  };
  const group = (title: string, keys: readonly (typeof TOGGLES)[number][]) => (
    <Box>
      <Box sx={{ color: GOLD, fontSize: 13, fontWeight: 700 }}>{title}</Box>
      {keys.map((k) => (
        <Box component="label" key={k} sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 0.75, cursor: editable ? 'pointer' : 'default' }}>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 600 }}>{t(`rule.${k}`)}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t(`ruleHelp.${k}`)}
            </Typography>
          </Box>
          <Switch
            checked={rules[k]}
            disabled={!editable}
            onChange={(e) => onChange({ ...rules, [k]: e.target.checked })}
            slotProps={{ input: { 'aria-label': t(`rule.${k}`), ...{ 'data-testid': `rule-${k}` } } }}
          />
        </Box>
      ))}
    </Box>
  );
  return (
    <Dialog slotProps={dialogPaper} open={open} onClose={onClose} fullWidth maxWidth="sm" data-testid="rules-dialog">
      <DialogTitle>{t('lobby.rules')}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5}>
          <ChoiceRow
            label={t('lobby.turnTimer')}
            testId="rule-timer"
            value={String(rules.turnSeconds)}
            disabled={!editable}
            options={TIMERS.map((s) => ({ value: String(s), label: s ? t('lobby.seconds', { s }) : t('lobby.unlimited') }))}
            onChange={(v) => onChange({ ...rules, turnSeconds: Number(v) })}
          />
          {group(t('lobby.rulesCommon'), COMMON)}
          {group(t('lobby.rulesAdvanced'), ADVANCED)}
          <Typography variant="caption" color="text.secondary">
            {t('lobby.rulesCaption', {
              start: rules.startingPoints.toLocaleString(),
              target: rules.targetPoints.toLocaleString(),
              uma: rules.uma.join('/'),
              bits: rules.sraBits,
            })}
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        {editable && (
          <Button onClick={reset} disabled={isStandard(rules)} data-testid="rules-reset">
            {t('lobby.rulesReset')}
          </Button>
        )}
        <Button variant="contained" onClick={onClose} data-testid="rules-done">
          {t('common.done')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
