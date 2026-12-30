/** A link that a friend next to you can scan. */
import { memo, useMemo } from 'react';
import { encode } from 'uqr';

export const QRCode = memo(function QRCode({ text }: { text: string }) {
  const { size, path } = useMemo(() => {
    const code = encode(text, { ecc: 'M', border: 2 });
    let path = '';
    // one bar for each run of dark modules
    code.data.forEach((row, y) => {
      for (let x = 0; x < code.size; x++) {
        if (!row[x]) continue;
        const from = x;
        while (row[x + 1]) x++;
        path += `M${from} ${y}h${x + 1 - from}v1H${from}z`;
      }
    });
    return { size: code.size, path };
  }, [text]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden data-qr={text} shapeRendering="crispEdges" style={{ display: 'block', width: '100%', background: '#fff' }}>
      <path d={path} fill="#000" />
    </svg>
  );
});
