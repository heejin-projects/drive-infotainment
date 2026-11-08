import {handleAPI} from '../../server/api.mjs';
import {handleChat} from '../../server/chat-api.mjs';

// A custom path preserves the existing frontend URLs and query strings.
export const config = {path: '/api/*'};
const json = (error, status) => Response.json({error}, {
  status, headers: {'Cache-Control': 'no-store'},
});

export default async function handler(request) {
  try {
    const url = new URL(request.url);
    if (url.pathname !== '/api/chat') return await handleAPI(request, process.env);

    // Netlify supplies the public HTTPS URL, including custom/preview domains.
    const origin = request.headers.get('origin');
    if (origin && origin !== url.origin) return json('허용되지 않은 출처입니다.', 403);
    if (request.headers.get('sec-fetch-site') === 'cross-site') return json('허용되지 않은 출처입니다.', 403);

    // Keep the local server's byte limit, including requests without Content-Length.
    if (Number(request.headers.get('content-length')) > 240000) return json('요청이 너무 큽니다.', 413);
    if (request.body) {
      const reader = request.body.getReader();
      const chunks = [];
      let size = 0;
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 240000) {
          await reader.cancel();
          return json('요청이 너무 큽니다.', 413);
        }
        chunks.push(value);
      }
      request = new Request(request.url, {
        method: request.method, headers: request.headers,
        body: Buffer.concat(chunks), signal: request.signal,
      });
    }
    return await handleChat(request, process.env);
  } catch {
    return json('요청을 처리하지 못했습니다.', 500);
  }
}
