import WebSocket from 'ws';
import readline from 'readline';

/** Connects immediately. The example expects a host serving the PingPong prompts on port 3000. */
const ws = new WebSocket('ws://localhost:3000');

let id = 1;

/**
 * Starts reading before the socket opens. Wait for the connection banner:
 * each `do:` line sends the trimmed suffix as a JSON-RPC method without
 * parameters or a readiness check. A synchronous send error escapes.
 * Replies are printed in arrival order, not matched to request IDs.
 * Socket closure closes the reader; a socket error alone is only logged.
 */
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

ws.on('open', () => {
  console.log('Connected to server');
  console.log('Type: do: ping | do: increment');
});

rl.on('line', (input) => {
  const command = input.trim();

  if (!command.startsWith('do:')) {
    console.log('Use format: do: <method>');
    return;
  }

  const method = command.replace('do:', '').trim();

  /** Each prefixed command consumes an ID, even if its send fails. */
  const payload = {
    jsonrpc: '2.0',
    method,
    id: id++,
  };

  ws.send(JSON.stringify(payload));
});

ws.on('message', (data) => {
  try {
    /**
     * Displays a truthy error first, then prefers non-nullish `data` over `result`.
     * If parsing or reading the response fails, prints the raw message instead.
     */
    const parsed = JSON.parse(data.toString());

    if (parsed.error) {
      console.log('error:', parsed.error);
    } else {
      console.log('response:', parsed.data ?? parsed.result);
    }
  } catch {
    console.log('Raw:', data.toString());
  }
});

ws.on('close', () => {
  console.log('Disconnected');
  rl.close();
});

ws.on('error', (err) => {
  console.error('WS Error:', err.message);
});
