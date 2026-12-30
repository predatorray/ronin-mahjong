import { describe, expect, it } from 'vitest';
import { detectPhone } from './install';

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';

describe('detectPhone', () => {
  it('knows phones, tablets and computers', () => {
    expect(detectPhone(`${IOS} Version/18.5 Mobile/15E148 Safari/604.1`, 5)).toEqual({ phone: 'ios', inApp: false });
    expect(detectPhone(`${IOS} CriOS/140.0.0.0 Mobile/15E148 Safari/604.1`, 5)).toEqual({ phone: 'ios', inApp: false });
    expect(detectPhone(`${ANDROID} Chrome/140.0.0.0 Mobile Safari/537.36`, 5)).toEqual({ phone: 'android', inApp: false });
    expect(detectPhone(MAC, 0)).toEqual({ phone: null, inApp: false });
    // an iPad
    expect(detectPhone(MAC, 5)).toEqual({ phone: 'ios', inApp: false });
    expect(detectPhone('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36', 10).phone).toBeNull();
  });

  it('knows the browsers inside other apps, which cannot install', () => {
    expect(detectPhone(`${IOS} Mobile/15E148 MicroMessenger/8.0.50 NetType/WIFI Language/zh_CN`, 5)).toEqual({ phone: 'ios', inApp: true });
    expect(detectPhone(`${IOS} Mobile/15E148 Safari Line/15.1.0`, 5).inApp).toBe(true);
    expect(detectPhone(`${IOS} Mobile/15E148`, 5).inApp).toBe(true);
    expect(detectPhone('Mozilla/5.0 (Linux; Android 16; Pixel 9; wv) AppleWebKit/537.36 Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36', 5)).toEqual({ phone: 'android', inApp: true });
  });
});
