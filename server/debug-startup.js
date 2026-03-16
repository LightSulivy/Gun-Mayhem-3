console.log("1. Loading express...");
import express from 'express';
console.log("2. Loading http...");
import { createServer } from 'http';
console.log("3. Loading socket.io...");
import { Server } from 'socket.io';

console.log("4. Initializing app...");
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

console.log("5. Starting listen...");
httpServer.listen(3000, () => {
    console.log("6. SUCCESS: Server listening on 3000");
    process.exit(0);
});
