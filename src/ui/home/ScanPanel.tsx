/** Join a room by scanning the QR code on a friend's screen. */
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import PhotoCameraRounded from '@mui/icons-material/PhotoCameraRounded';
import { roomFromScan } from '../../session/invite';
import { useApp } from '../AppContext';
import { useT } from '../i18n';
import { CREAM, GOLD, PLUM, PLUM_SOFT } from '../kit/colors';
import { useMetrics } from '../kit/metrics';
import { Panel } from '../kit/panel';

type Camera = 'asking' | 'on' | 'denied' | 'missing';

export function ScanPanel() {
  const m = useMetrics();
  const { t } = useT();
  const { open, join, play } = useApp();
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<Camera>('asking');
  /** when a QR code was seen that has nothing to do with this game */
  const [wrong, setWrong] = useState(0);
  const act = useRef({ join, play });
  act.current = { join, play };

  useEffect(() => {
    let live = true;
    let stream: MediaStream | undefined;
    void (async () => {
      try {
        if (!navigator.mediaDevices) throw new DOMException('', 'NotFoundError');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch (e) {
        if (live) setCamera(e instanceof DOMException && e.name === 'NotAllowedError' ? 'denied' : 'missing');
        return;
      }
      const v = video.current;
      if (!live || !v) return stream.getTracks().forEach((track) => track.stop());
      v.srcObject = stream;
      await v.play().catch(() => undefined);
      setCamera('on');
      const read = await qrReader();
      while (live) {
        const text = await read(v).catch(() => null);
        if (!live) break;
        const room = text && roomFromScan(text);
        if (room) {
          act.current.play('tap');
          act.current.join(room);
          break;
        }
        if (text) setWrong(Date.now());
        await new Promise((r) => setTimeout(r, 150));
      }
    })();
    return () => {
      live = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (!wrong) return;
    const timer = setTimeout(() => setWrong(0), 2500);
    return () => clearTimeout(timer);
  }, [wrong]);

  const finder = m(200);
  return (
    <Panel title={t('home.scan')} width={560} height={m.portrait ? 460 : 370} close={() => open({ kind: 'join' })} data-testid="scan-panel">
      <Box data-camera={camera} sx={{ position: 'relative', height: '100%', overflow: 'hidden', background: camera === 'on' ? '#000' : undefined }}>
        <video
          ref={video}
          muted
          playsInline
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', visibility: camera === 'on' ? 'visible' : 'hidden' }}
        />
        {camera === 'on' && (
          <>
            <Box
              sx={{
                position: 'absolute',
                left: '50%',
                top: `calc(50% - ${m(18)}px)`,
                width: finder,
                height: finder,
                transform: 'translate(-50%, -50%)',
                border: `${m(4)}px solid #fff`,
                borderRadius: `${m(24)}px`,
                boxShadow: `0 0 0 ${m(600)}px rgba(0,0,0,.25)`,
              }}
            />
            <Box
              role="status"
              sx={{
                position: 'absolute',
                left: '50%',
                bottom: m(12),
                transform: 'translateX(-50%)',
                width: 'max-content',
                maxWidth: '92%',
                px: `${m(16)}px`,
                py: `${m(6)}px`,
                borderRadius: `${m(18)}px`,
                background: wrong ? GOLD : CREAM,
                color: PLUM,
                fontSize: m(13),
                fontWeight: 800,
                textAlign: 'center',
                lineHeight: 1.25,
              }}
            >
              {t(wrong ? 'home.scanWrong' : 'home.scanHelp')}
            </Box>
          </>
        )}
        {(camera === 'denied' || camera === 'missing') && (
          <Box sx={{ height: '100%', p: `${m(24)}px`, display: 'grid', placeItems: 'center', alignContent: 'center', gap: `${m(16)}px`, textAlign: 'center' }}>
            <PhotoCameraRounded sx={{ fontSize: m(48), color: PLUM_SOFT }} />
            <Box sx={{ fontSize: m(15), fontWeight: 600, maxWidth: m(400) }}>{t(camera === 'denied' ? 'home.cameraDenied' : 'home.cameraMissing')}</Box>
          </Box>
        )}
      </Box>
    </Panel>
  );
}

interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
type DetectorClass = { new (options: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> };

/** Reads the QR code in a picture: with the browser's own detector where there is one, else in JavaScript. */
async function qrReader(): Promise<(v: HTMLVideoElement) => Promise<string | null>> {
  const Native = (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  if (Native && (await Native.getSupportedFormats().catch((): string[] => [])).includes('qr_code')) {
    const detector = new Native({ formats: ['qr_code'] });
    return async (v) => (await detector.detect(v))[0]?.rawValue ?? null;
  }
  const { default: jsQR } = await import('jsqr');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  return async (v) => {
    const scale = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight, 1));
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    if (!canvas.width || !canvas.height) return null;
    context.drawImage(v, 0, 0, canvas.width, canvas.height);
    const picture = context.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(picture.data, picture.width, picture.height, { inversionAttempts: 'dontInvert' })?.data ?? null;
  };
}
