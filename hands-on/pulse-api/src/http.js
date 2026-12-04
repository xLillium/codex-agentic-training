import { problem } from './input.js';

export async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 64 * 1024) throw problem(413, 'Body too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export function parseJson(buffer) {
  try {
    return JSON.parse(buffer.toString('utf8'));
  } catch {
    throw problem(400, 'Invalid JSON');
  }
}

export function json(response, status, value) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(value));
}
