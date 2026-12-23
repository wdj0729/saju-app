import { ImageResponse } from 'next/og';
import { readFileSync } from 'fs';
import { join } from 'path';

// 용량을 줄이려고 영문·숫자와 아래 문구의 글자만 남긴 글꼴이다. 문구를 바꾸면 글꼴도 다시 만들어야 한다.
// pyftsubset NotoSansKR-Bold.ttf --unicodes=U+0020-007E --text='사주팔자 쉬운 말로 보는 내 사주'
const fontData = readFileSync(join(process.cwd(), 'app/og-font.ttf'));

const TITLE = '사주팔자';
const TAGLINE = '쉬운 말로 보는 내 사주';

export const alt = `${TITLE} — ${TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        background: '#1e1e2e',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 28,
      }}
    >
      <div style={{ fontSize: 80 }}>🔮</div>
      <div
        style={{
          fontSize: 56,
          fontWeight: 700,
          color: '#ffffff',
          fontFamily: 'Noto Sans KR',
          letterSpacing: '-1px',
        }}
      >
        {TITLE}
      </div>
      <div
        style={{
          fontSize: 26,
          color: '#a0a0b0',
          fontFamily: 'Noto Sans KR',
        }}
      >
        {TAGLINE}
      </div>
    </div>,
    {
      ...size,
      fonts: [{ name: 'Noto Sans KR', data: fontData, style: 'normal', weight: 700 }],
    }
  );
}
