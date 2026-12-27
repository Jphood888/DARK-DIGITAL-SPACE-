// Download an app from the DDS address instead of GitHub:
//   https://darkdigitalspace.com.ng/app/<alias>/<appname>/download        (latest)
//   https://darkdigitalspace.com.ng/app/<alias>/<appname>/download?v=2    (an older one)
const MAIN = process.env.DDS_MAIN_URL || 'https://script.google.com/macros/s/AKfycbycBO8L9AoWMXs10vxmIiSk4RF3rvKpP07u3AvwFdJtEsOk2-PUTDjwTGW_6ul8D_aI/exec';
const ALLOWED = /^https:\/\/github\.com\/Jphood888\/dds-media-storage\/releases\/download\/apk-[a-z0-9]+\/[A-Za-z0-9._-]+\.apk$/;
const { Readable } = require('stream');

module.exports = async (req, res) => {
  try {
    const q = req.query || {};
    const alias = String(q.alias || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const app = String(q.app || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const idx = Math.max(0, parseInt(q.v || '0', 10) || 0);
    if (!alias || !app) { res.statusCode = 404; return res.end('Not found'); }
    const info = await (await fetch(MAIN, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action: 'apkApp', alias, app }) })).json();
    const vs = info && info.success && info.app && info.app.versions || [];
    const ver = vs[idx];
    if (!ver || !ALLOWED.test(String(ver.url))) { res.statusCode = 404; return res.end('This app was not found.'); }
    const r = await fetch(ver.url, { redirect: 'follow' });
    if (!r.ok || !r.body) { res.statusCode = 502; return res.end('The file is not ready. Try again in a minute.'); }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="' + app + '-' + String(ver.v || '1').replace(/[^A-Za-z0-9._-]/g, '') + '.apk"');
    res.setHeader('Cache-Control', 'public, max-age=300');
    const len = r.headers.get('content-length'); if (len) res.setHeader('Content-Length', len);
    Readable.fromWeb(r.body).pipe(res);
  } catch (e) { res.statusCode = 500; res.end('Download failed. Try again.'); }
};
