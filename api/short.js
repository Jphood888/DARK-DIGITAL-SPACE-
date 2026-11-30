// Short link for verified authors:  https://darkdigitalspace.com.ng/dds/<project-name>
// It finds the verified project with that name and sends the visitor to its normal long link.
const CODELAB = process.env.CODELAB_URL || 'https://script.google.com/macros/s/AKfycbyXaEXU79_lgnL4IKXTURRG3ezn9F-XI1xK9q7mP_W1mgq6YmymGzqcwoekpAVrdwf2/exec';
const slg = (t) => String(t || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';
const page = (m) => '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Link unavailable</title><body style="margin:0;font-family:system-ui,sans-serif;background:#05070a;color:#cfd8e6;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px"><div><h2>Link unavailable</h2><p>' + m + '</p><p><a style="color:#4aa3ff" href="/">Go to DDS</a></p></div></body>';
module.exports = async (req, res) => {
  const slug = String(req.query.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60);
  try {
    if (!slug) throw new Error('No link');
    const r = await fetch(CODELAB, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action: 'shortResolve', slug }) });
    const d = await r.json();
    if (!d || !d.success) throw new Error((d && d.message) || 'Not found');
    res.statusCode = 302;
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    res.setHeader('Location', '/codelab/p/' + slg(d.author) + '/' + slg(d.title) + '/' + encodeURIComponent(d.id));
    return res.end();
  } catch (e) {
    res.statusCode = 404; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
    return res.end(page('This short link is not active. The author may no longer be verified.'));
  }
};
