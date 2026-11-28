const API_ORIGIN = 'https://techabhi84-api.onrender.com';

export async function onRequest(context) {
  const incoming = new URL(context.request.url);
  const upstream = new URL(incoming.pathname + incoming.search, API_ORIGIN);
  const headers = new Headers(context.request.headers);
  headers.delete('host');

  const request = new Request(upstream, {
    method: context.request.method,
    headers,
    body: ['GET', 'HEAD'].includes(context.request.method) ? undefined : context.request.body,
    redirect: 'manual',
  });

  return fetch(request);
}
