// Vercel Function: WebSocket-Endpunkt /api/ws (Fluid Compute)
import http from 'http';
import { attachHub } from '../lib/hub.js';

const server = http.createServer((req, res) => {
  res.writeHead(426, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Hier wird eine WebSocket-Verbindung erwartet.');
});
attachHub(server);

export default server;
