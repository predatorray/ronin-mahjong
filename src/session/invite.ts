/** The link that invites to a room. It opens this page, which then joins the room. */
import { normalizeRoom } from '../net/mesh';

export const ROOM_CODE_LENGTH = 6;

export function inviteLink(room: string): string {
  return `${location.origin}${location.pathname}#/room/${room}`;
}

/** The room code in what somebody typed or pasted: a bare code, a link, or a message with a link. */
export function roomFromInput(input: string): string {
  const link = /#\/(?:room|host)\/([a-z0-9]+)/i.exec(input);
  return normalizeRoom(link ? link[1] : input);
}

/** The room that a scanned QR code leads to; null for a code that has nothing to do with this game. */
export function roomFromScan(text: string): string | null {
  const link = /#\/(?:room|host)\/([a-z0-9]+)/i.exec(text);
  const room = link && normalizeRoom(link[1]);
  return room || null;
}
