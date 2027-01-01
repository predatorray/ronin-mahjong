import { afterEach, describe, expect, it, vi } from 'vitest';
import { inviteLink, roomFromInput, roomFromScan } from './invite';

describe('invitations', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('reads the room out of a code, a link or a message', () => {
    expect(roomFromInput(' abc-234 ')).toBe('abc234');
    expect(roomFromInput('XYZ789')).toBe('xyz789');
    expect(roomFromInput('https://example.com/ronin/#/room/abc234')).toBe('abc234');
    expect(roomFromInput('Come and play! https://example.com/#/host/ABC234 :)')).toBe('abc234');
    expect(roomFromInput('')).toBe('');
  });

  it('leads to the site from a build for another host', () => {
    vi.stubGlobal('location', { origin: 'https://html.example.net', pathname: '/html/123/index.html' });
    vi.stubEnv('VITE_INVITE_URL', 'https://example.com/ronin/');
    expect(inviteLink('abc234')).toBe('https://example.com/ronin/#/room/abc234');
  });

  it('only accepts links from a camera', () => {
    vi.stubGlobal('location', { origin: 'https://example.com', pathname: '/ronin/' });
    expect(inviteLink('abc234')).toBe('https://example.com/ronin/#/room/abc234');
    expect(roomFromScan(inviteLink('abc234'))).toBe('abc234');
    expect(roomFromScan('https://example.com/menu')).toBeNull();
    expect(roomFromScan('4901234567894')).toBeNull();
  });
});
