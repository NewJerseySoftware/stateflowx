import { IWebSocket } from './ws.interface.js';

/**
 * Parses JSON for syntax only. On failure, sends the error message to the
 * socket as JSON rather than returning a negative validation result.
 *
 * @returns `true` after successful parsing or a normal return from `send`.
 * @throws If the socket throws synchronously while sending the error.
 */
export function isJsonString(event: string, ws: IWebSocket): boolean {
  try {
    JSON.parse(event.toString());
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    ws.send(JSON.stringify({ error: { message } }));
  }
  return true;
}
