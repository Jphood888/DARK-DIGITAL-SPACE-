// Download an app from the DDS address instead of GitHub:
//   https://darkdigitalspace.com.ng/app/<alias>/<appname>/download        (latest)
//   https://darkdigitalspace.com.ng/app/<alias>/<appname>/download?v=2    (an older one)
// The file comes through the DDS server, so GitHub's address is never shown.
const MAIN = process.env.DDS_MAIN_URL || 'https://script.google.com/macros/s/AKfycbycBO8L9AoWMXs10vxmIiSk4RF3rvKpP07u3AvwFdJtEsOk2-PUTDjwTGW_6ul8D_aI/exec';

module.exports = async (req, res) => {
  try {
    const q = req.query || {};
    const alias = String(q.alias || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const app = String(q.app || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const v = Math.max(0, parseInt(q.v || '0', 10) || 0);
    if (!alias || !app) { res.statusCode = 404; return res.end('Not found'); }
    const r = await (await fetch(MAIN, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action: 'apkFile', alias, app, v }) })).json();
    if (!r || !r.success || !r.b64) { res.statusCode = 404; return res.end((r && r.message) || 'This app was not found.'); }
    const buf = Buffer.from(r.b64, 'base64');
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="' + String(r.name || app + '.apk').replace(/[^A-Za-z0-9._-]/g, '') + '"');
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.end(buf);
  } catch (e) { res.statusCode = 500; res.end('Download failed. Try again.'); }
};
