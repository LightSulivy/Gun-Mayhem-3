console.log("1. Start");
const express = await import('express');
console.log("2. Express imported");
const { createServer } = await import('http');
console.log("3. HTTP imported");
const { Server } = await import('socket.io');
console.log("4. Socket.io imported");

const app = express.default();
const httpServer = createServer(app);
const io = new Server(httpServer);

httpServer.listen(3000, () => {
    console.log("5. SUCCESS: Listening on 3000");
    process.exit(0);
});
