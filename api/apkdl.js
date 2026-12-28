// Download an app from the DDS address instead of GitHub:
//   https://darkdigitalspace.com.ng/app/<alias>/<appname>/download        (latest)
//   https://darkdigitalspace.com.ng/app/<alias>/<appname>/download?v=2    (an older one)
// Runs as an Edge function so big files are not cut at 4.5 MB. GitHub's address is never shown.
export const config = { runtime: 'edge' };
const MAIN = 'https://script.google.com/macros/s/AKfycbycBO8L9AoWMXs10vxmIiSk4RF3rvKpP07u3AvwFdJtEsOk2-PUTDjwTGW_6ul8D_aI/exec';

export default async function handler(req) {
  try {
    const q = new URL(req.url).searchParams;
    const alias = String(q.get('alias') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const app = String(q.get('app') || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const v = Math.max(0, parseInt(q.get('v') || '0', 10) || 0);
    if (!alias || !app) return new Response('Not found', { status: 404 });
    const r = await (await fetch(MAIN, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action: 'apkFile', alias, app, v }), redirect: 'follow' })).json();
    if (!r || !r.success || !r.b64) return new Response((r && r.message) || 'This app was not found.', { status: 404 });
    const bin = atob(r.b64), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return new Response(buf, { status: 200, headers: {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="' + String(r.name || app + '.apk').replace(/[^A-Za-z0-9._-]/g, '') + '"',
      'Content-Length': String(buf.length),
      'Cache-Control': 'no-store'
    } });
  } catch (e) { return new Response('Download failed. Try again.', { status: 500 }); }
}
