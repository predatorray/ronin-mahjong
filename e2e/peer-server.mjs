// Local PeerJS signalling server for multiplayer e2e tests and local development.
import http from 'node:http';
import express from 'express';
import { ExpressPeerServer } from 'peer';

const port = Number(process.env.PEER_PORT ?? 9000);
const app = express();
const server = http.createServer(app);
app.use('/', ExpressPeerServer(server, { path: '/', allow_discovery: false }));
server.listen(port, '0.0.0.0', () => console.log(`PeerJS server listening on :${port}`));
