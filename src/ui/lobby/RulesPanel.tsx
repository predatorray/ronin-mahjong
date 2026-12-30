/** The rules of the next game. Only the host can change them. */
import { Box } from '@mui/material';
import ReplayRounded from '@mui/icons-material/ReplayRounded';
import { DEFAULT_RULES, RuleConfig } from '../../engine/rules';
import type { GameSession } from '../../session/session';
import type { MessageKey } from '../../i18n/en';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { CandyButton } from '../kit/candy';
import { ROSE } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { ChoiceBar, FormRow, Panel, Toggle } from '../kit/panel';

const COMMON = ['redFives', 'openTanyao', 'doubleRon', 'bust'] as const;
const ADVANCED = ['abortiveDraws', 'nagashiMangan', 'doubleYakuman', 'kiriageMangan', 'agariYame'] as const;
const TOGGLES = [...COMMON, ...ADVANCED];
/** 0 is no limit */
const TIMERS = [10, 20, 40, 0];

/** Whether everything but the length is as in most online rooms */
export function isStandard(r: RuleConfig): boolean {
  return r.turnSeconds === DEFAULT_RULES.turnSeconds && TOGGLES.every((k) => r[k] === DEFAULT_RULES[k]);
}

/** Changing a rule changes it in the room and for the next one. */
export function useRules(session: GameSession): [RuleConfig, (p: Partial<RuleConfig>) => void] {
  const { update } = useApp();
  const { rules } = session.state;
  return [
    rules,
    (p) => {
      const next = { ...rules, ...p };
      update({ rules: next });
      void session.setRules(next);
    },
  ];
}

export function RulesPanel({ session }: { session: GameSession }) {
  const m = useMetrics();
  const { t } = useT();
  const { close } = useApp();
  const [rules, change] = useRules(session);
  const editable = session.isHost;
  const timers = TIMERS.includes(rules.turnSeconds) ? TIMERS : [rules.turnSeconds, ...TIMERS];
  const section = (title: MessageKey, keys: readonly (typeof TOGGLES)[number][]) => (
    <Box>
      <Box sx={{ mb: `${m(6)}px`, pl: `${m(6)}px`, fontSize: m(12), fontWeight: 800, color: ROSE }}>{t(title)}</Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: m.portrait ? '1fr' : '1fr 1fr', gap: `${m(8)}px` }}>
        {keys.map((k) => (
          <FormRow key={k} title={t(`rule.${k}`)} help={t(`ruleHelp.${k}`)}>
            <Toggle label={t(`rule.${k}`)} on={rules[k]} disabled={!editable} onChange={(on) => change({ [k]: on })} data-testid={`rule-${k}`} />
          </FormRow>
        ))}
      </Box>
    </Box>
  );
  return (
    <Panel title={t('lobby.rules')} width={640} height={m.portrait ? undefined : 360} close={close} closeTestId="rules-done" data-testid="rules-panel">
      <Box sx={{ p: `${m(14)}px`, display: 'grid', gap: `${m(10)}px` }}>
        <FormRow title={t('lobby.turnTimer')}>
          <ChoiceBar
            label={t('lobby.turnTimer')}
            options={timers.map((s) => ({ value: s, title: s ? t('lobby.seconds', { s }) : t('lobby.unlimited'), disabled: !editable }))}
            value={rules.turnSeconds}
            onChange={(turnSeconds) => change({ turnSeconds })}
            testId="rule-timer"
          />
        </FormRow>
        {section('lobby.rulesCommon', COMMON)}
        {section('lobby.rulesAdvanced', ADVANCED)}
        {editable && (
          <Box sx={{ display: 'grid', justifyItems: 'center', mt: `${m(4)}px` }}>
            <CandyButton
              candy="milk"
              size={14}
              icon={ReplayRounded}
              disabled={isStandard(rules)}
              onClick={() => change(Object.fromEntries(['turnSeconds' as const, ...TOGGLES].map((k) => [k, DEFAULT_RULES[k]])))}
              data-testid="rules-reset"
            >
              {t('lobby.rulesReset')}
            </CandyButton>
          </Box>
        )}
      </Box>
    </Panel>
  );
}
