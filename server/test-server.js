import { createServer } from 'http';

console.log("Starting minimal server...");

const server = createServer((req, res) => {
  res.writeHead(200);
  res.end('Hello world');
});

server.listen(3000, () => {
  console.log("Minimal server listening on port 3000");
});
