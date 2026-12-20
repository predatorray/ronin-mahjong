// Local PeerJS signalling server for multiplayer e2e tests and local development.
import { PeerServer } from 'peer';
const port = Number(process.env.PEER_PORT ?? 9000);
PeerServer({ port, path: '/', allow_discovery: false }, () => console.log(`PeerJS server listening on :${port}`));
