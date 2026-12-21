import WebSocket from 'ws';

/**
 * Connects immediately to a local host expected to serve `relay-ops.prompt`.
 * Sends one fixed request on open. Socket errors and closure are logged;
 * the client sets no response deadline and does not reconnect.
 */
const socket = new WebSocket('ws://localhost:3000');

socket.on('open', () => {
  console.log('Connected to server');

  /** Logs this request before sending it with JSON-RPC ID 1. */
  const payload = {
    jsonrpc: '2.0',
    method: 'relay-ops.prompt',
    params: {
      prompt: 'Explain what StateFlowX is in one sentence.',
    },
    id: 1,
  };

  console.log('sending:', JSON.stringify(payload, null, 2));

  socket.send(JSON.stringify(payload));
});

socket.on('message', (data) => {
  /**
   * Logs the parsed frame and requests closure without checking the ID or
   * distinguishing events from replies. Invalid JSON throws before closure.
   */
  const response = JSON.parse(data.toString());

  console.log('received:', JSON.stringify(response, null, 2));

  socket.close();
});

socket.on('close', () => {
  console.log('Disconnected');
});

socket.on('error', (error) => {
  console.error('Socket error:', error);
});
