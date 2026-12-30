/** Enter the code of a room, paste an invitation, or go on to scan a QR code. */
import { useState } from 'react';
import { Box } from '@mui/material';
import ArrowCircleRightRounded from '@mui/icons-material/ArrowCircleRightRounded';
import ContentPasteRounded from '@mui/icons-material/ContentPasteRounded';
import QrCodeScannerRounded from '@mui/icons-material/QrCodeScannerRounded';
import { roomFromInput } from '../../session/invite';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { CandyButton } from '../kit/candy';
import { PLUM_SOFT } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { CuteField, Panel } from '../kit/panel';

export function JoinPanel() {
  const m = useMetrics();
  const { t } = useT();
  const { join, open, close } = useApp();
  const [text, setText] = useState('');
  const code = roomFromInput(text);
  const canPaste = !!navigator.clipboard?.readText;
  return (
    <Panel title={t('home.joinRoom')} width={380} close={close} data-testid="join-panel">
      <Box
        component="form"
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault();
          if (code) join(code);
        }}
        sx={{ p: `${m(16)}px`, display: 'grid', gap: `${m(12)}px` }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: `${m(8)}px` }}>
          <CuteField label={t('home.roomCode')} placeholder={t('home.roomCode')} testId="room-code" autoFocus autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
          {canPaste && (
            <CandyButton
              candy="milk"
              size={13}
              icon={ContentPasteRounded}
              onClick={() =>
                // the browser asks first, and may be told no
                void navigator.clipboard.readText().then(
                  (pasted) => setText(roomFromInput(pasted).toUpperCase()),
                  () => undefined,
                )
              }
            >
              {t('home.paste')}
            </CandyButton>
          )}
        </Box>
        <CandyButton wide type="submit" candy="sky" icon={ArrowCircleRightRounded} disabled={!code} data-testid="join-room">
          {t('home.join')}
        </CandyButton>
        <Box sx={{ textAlign: 'center', fontSize: m(12), fontWeight: 600, color: PLUM_SOFT, lineHeight: 1.35 }}>{t('home.joinHelp')}</Box>
        <CandyButton wide candy="mint" size={15} icon={QrCodeScannerRounded} onClick={() => open({ kind: 'scan' })} data-testid="open-scan">
          {t('home.scan')}
        </CandyButton>
      </Box>
    </Panel>
  );
}
