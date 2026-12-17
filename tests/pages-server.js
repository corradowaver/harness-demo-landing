import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const prefix = '/harness-demo-landing/';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  const file = path.slice(prefix.length) || 'index.html';
  if (path.startsWith(prefix) && /^[\w./-]+$/.test(file) && !file.includes('..')) {
    try {
      const data = await readFile('dist/' + file);
      response.writeHead(200, {
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      return response.end(data);
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'EISDIR') throw error;
    }
  }
  response.writeHead(404).end();
}).listen(4194, '127.0.0.1');
