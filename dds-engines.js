
/* dds-run.js — DDS CodeLab execution helper (analysis, honest status report, graphics player).
   Pure helper: it does not run code itself. It is pasted INLINE into DDS Codelab V6.html and used by APP.runOnline. */
(function (root) {
  'use strict';
  var MARK = '\u001EDDS|';
  var DDS_SOURCE = "/* DDS Graphics API v1  (single file, no desktop window, no AWT/Swing used -> works on the online runner)\n   HOW IT WORKS: your program draws with DDS.* calls. Each DDS.present() ends one frame. CodeLab collects the frames and plays them on a\n   canvas on your phone. Keyboard/touch input is RECORDED while you watch and sent to the program on the next run (see README).\n   This is NOT a live window: the Java program has finished before playback starts. */\nfinal class DDS {\n  private static int W = 360, H = 640, FPS = 30, frame = 0, maxFrames = 900;\n  private static long bytes = 0; private static final long MAX_BYTES = 900_000;\n  private static boolean started = false, stopped = false; private static int ignored = 0;\n  private static final StringBuilder cmds = new StringBuilder();\n  private static final java.util.Map<String, Boolean> down = new java.util.HashMap<>(), wasDown = new java.util.HashMap<>();\n  private static final java.util.HashMap<Integer, java.util.List<String[]>> events = new java.util.HashMap<>();\n  private static boolean inputLoaded = false;\n  private static final String M = \"\\u001EDDS|\";                       // marker that separates graphics lines from console text\n  private DDS() {}\n\n  /* ---------- setup ---------- */\n  static void screen(int w, int h) { W = clamp(w, 64, 1080); H = clamp(h, 64, 1920); }\n  static void fps(int n) { FPS = clamp(n, 1, 60); }\n  static void maxFrames(int n) { maxFrames = clamp(n, 1, 900); }\n  static int width() { return W; }\n  static int height() { return H; }\n\n  /* ---------- drawing ---------- */\n  static void clear(String color) { add(\"c,\" + col(color)); }\n  static void clear(int rgb) { add(\"c,\" + col(rgb)); }\n  static void rect(int x, int y, int w, int h, String color) { add(\"r,\" + x + \",\" + y + \",\" + w + \",\" + h + \",\" + col(color)); }\n  static void rect(int x, int y, int w, int h, int rgb) { add(\"r,\" + x + \",\" + y + \",\" + w + \",\" + h + \",\" + col(rgb)); }\n  static void circle(int cx, int cy, int r, String color) { add(\"o,\" + cx + \",\" + cy + \",\" + r + \",\" + col(color)); }\n  static void circle(int cx, int cy, int r, int rgb) { add(\"o,\" + cx + \",\" + cy + \",\" + r + \",\" + col(rgb)); }\n  static void line(int x1, int y1, int x2, int y2, String color, int width) { add(\"l,\" + x1 + \",\" + y1 + \",\" + x2 + \",\" + y2 + \",\" + col(color) + \",\" + clamp(width, 1, 64)); }\n  static void text(String s, int x, int y, int size, String color) { add(\"t,\" + x + \",\" + y + \",\" + clamp(size, 6, 200) + \",\" + col(color) + \",\" + esc(String.valueOf(s))); }\n  /* pixel-art sprite: rows of characters, palette like \"r=#ff0000,k=#000000\" ('.' = transparent) */\n  static void defineSprite(String id, String[] rows, String palette) {\n    start(); StringBuilder sb = new StringBuilder();\n    for (int i = 0; i < rows.length; i++) { if (i > 0) sb.append('/'); sb.append(esc(rows[i])); }\n    out(M + \"D|\" + esc(id) + \"|\" + sb + \"|\" + esc(palette));\n  }\n  static void sprite(String id, int x, int y, int scale) { add(\"s,\" + esc(id) + \",\" + x + \",\" + y + \",\" + clamp(scale, 1, 32)); }\n  static void beep(int hz, int ms) { add(\"b,\" + clamp(hz, 50, 4000) + \",\" + clamp(ms, 10, 2000)); }\n\n  /* ---------- frames ---------- */\n  /** Ends the current frame. Returns false when the frame budget is used up: stop your loop then. */\n  static boolean present() {\n    if (stopped) { if (++ignored > 100000) System.exit(0); return false; }   // a loop that ignores the false result is ended\n    start();\n    String body = cmds.toString(); cmds.setLength(0);\n    out(M + \"F|\" + frame + \"|\" + body);\n    wasDown.clear(); wasDown.putAll(down);                        // what the program saw during the frame that just ended\n    frame++;\n    if (frame >= maxFrames || bytes > MAX_BYTES) { stop(); return false; }\n    applyInput(frame);                                           // key changes recorded for the NEXT frame\n    return true;\n  }\n  static boolean running() { return !stopped; }\n  static int frame() { return frame; }\n  static void stop() { if (!stopped) { stopped = true; start(); out(M + \"E|\" + frame); } }\n\n  /* ---------- input (recorded on the phone, replayed on the next run) ---------- */\n  static boolean key(String name) { loadInput(); return Boolean.TRUE.equals(down.get(name.toUpperCase())); }\n  static boolean pressed(String name) { loadInput(); String n = name.toUpperCase(); return Boolean.TRUE.equals(down.get(n)) && !Boolean.TRUE.equals(wasDown.get(n)); }\n\n  /* ---------- helpers ---------- */\n  static boolean hit(int ax, int ay, int aw, int ah, int bx, int by, int bw, int bh) { return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah; }\n  static boolean hitCircle(int cx, int cy, int r, int bx, int by, int bw, int bh) {\n    int nx = Math.max(bx, Math.min(cx, bx + bw)), ny = Math.max(by, Math.min(cy, by + bh)); long dx = cx - nx, dy = cy - ny; return dx * dx + dy * dy <= (long) r * r; }\n  static int rand(int n) { return (int) (Math.random() * n); }\n  /* live-only input: the online replay runner has no pointer, so these return neutral values */\n  static int mouseX() { return 0; }\n  static int mouseY() { return 0; }\n  static boolean mouseDown() { return false; }\n  static boolean mousePressed() { return false; }\n\n  /* ---------- internals ---------- */\n  private static void start() { if (!started) { started = true; out(M + \"S|\" + W + \"|\" + H + \"|\" + FPS); } }\n  private static void add(String c) { if (stopped) return; if (cmds.length() > 0) cmds.append(';'); cmds.append(c); }\n  private static void out(String s) { bytes += s.length() + 1; System.out.println(s); System.out.flush(); }\n  private static int clamp(int v, int lo, int hi) { return Math.max(lo, Math.min(hi, v)); }\n  private static String hex2(int v) { String h = Integer.toHexString(v & 255); return h.length() < 2 ? \"0\" + h : h; }\n  private static String col(int rgb) { return \"#\" + hex2(rgb >> 16) + hex2(rgb >> 8) + hex2(rgb); }\n  private static String col(String c) {\n    if (c == null) return \"#ffffff\"; String s = c.trim().toLowerCase();\n    if (s.matches(\"#[0-9a-f]{6}\")) return s; if (s.matches(\"#[0-9a-f]{3}\")) return \"#\" + s.charAt(1) + s.charAt(1) + s.charAt(2) + s.charAt(2) + s.charAt(3) + s.charAt(3);\n    switch (s) { case \"black\": return \"#000000\"; case \"white\": return \"#ffffff\"; case \"red\": return \"#ff3b30\"; case \"green\": return \"#34c759\"; case \"blue\": return \"#0a84ff\";\n      case \"yellow\": return \"#ffd60a\"; case \"orange\": return \"#ff9f0a\"; case \"purple\": return \"#bf5af2\"; case \"pink\": return \"#ff375f\"; case \"cyan\": return \"#64d2ff\";\n      case \"gray\": case \"grey\": return \"#8e8e93\"; case \"darkgray\": case \"darkgrey\": return \"#3a3a3c\"; default: return \"#ffffff\"; }\n  }\n  private static String esc(String s) {                           // keep ; , | newline and % out of the line format\n    StringBuilder b = new StringBuilder();\n    for (int i = 0; i < s.length(); i++) { char ch = s.charAt(i);\n      if (ch == '%' || ch == ';' || ch == ',' || ch == '|' || ch == '\\n' || ch == '\\r' || ch == '/' || ch < 32) b.append('%').append(hex2(ch)); else b.append(ch); }\n    return b.toString();\n  }\n  /* stdin lines look like  K|<frame>|<KEY>|<1 or 0>   (1 = pressed, 0 = released). Everything else on stdin is ignored. */\n  private static void loadInput() {\n    if (inputLoaded) return; inputLoaded = true;\n    try {\n      java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(System.in));\n      String l; int n = 0;\n      while ((l = r.readLine()) != null && n++ < 20000) {\n        String[] p = l.trim().split(\"\\\\|\"); if (p.length != 4 || !p[0].equals(\"K\")) continue;\n        try { int ek = Integer.parseInt(p[1]); java.util.List<String[]> bucket = events.get(ek); if (bucket == null) { bucket = new java.util.ArrayList<>(); events.put(ek, bucket); } bucket.add(new String[]{p[2].toUpperCase(), p[3]}); } catch (NumberFormatException e) {}\n      }\n    } catch (java.io.IOException e) {}\n    applyInput(0);\n  }\n  private static void applyInput(int f) {\n    if (!inputLoaded) return;\n    java.util.List<Integer> done = new java.util.ArrayList<>();\n    for (java.util.Map.Entry<Integer, java.util.List<String[]>> e : events.entrySet()) {\n      if (e.getKey() > f) continue;\n      for (String[] ev : e.getValue()) down.put(ev[0], ev[1].equals(\"1\"));\n      done.add(e.getKey());\n    }\n    for (Integer k : done) events.remove(k);\n  }\n}\n";
  var COMPILED = { java: 1, c: 1, cpp: 1, go: 1, rust: 1, kotlin: 1, swift: 1, csharp: 1, haskell: 1, dart: 0 };

  /* ---------- 1. what kind of program is this? ---------- */
  function stripComments(src) { return String(src).replace(/\/\*[\s\S]*?\*\//g, function (m) { return m.replace(/[^\n]/g, ' '); }).replace(/\/\/[^\n]*/g, ''); }
  var GUI_RULES = [
    { re: /\bnew\s+(JFrame|JWindow|JDialog|JApplet|Frame|Window|Dialog|Applet|FileDialog)\b/, what: 'opens a desktop window', api: 'Swing/AWT window' },
    { re: /\bextends\s+(JFrame|JWindow|JDialog|JApplet|Frame|Window|Dialog|Applet)\b/, what: 'is a desktop window class', api: 'Swing/AWT window' },
    { re: /\bextends\s+(JPanel|JComponent|Canvas|Panel)\b/, what: 'draws on a desktop component (needs a window to show it)', api: 'Swing/AWT component' },
    { re: /\bJOptionPane\.\w+/, what: 'shows a desktop dialog', api: 'Swing dialog' },
    { re: /\bJFileChooser\b/, what: 'opens a desktop file chooser', api: 'Swing dialog' },
    { re: /\b(?:SwingUtilities|EventQueue)\.(?:invokeLater|invokeAndWait)\b/, what: 'starts the Swing/AWT event thread', api: 'Swing event thread' },
    { re: /\bToolkit\.getDefaultToolkit\s*\(/, what: 'asks the desktop toolkit (screen, clipboard, beep)', api: 'AWT toolkit' },
    { re: /\bnew\s+Robot\s*\(/, what: 'controls the desktop (Robot)', api: 'AWT Robot' },
    { re: /\bimport\s+javafx\./, what: 'uses JavaFX', api: 'JavaFX' },
    { re: /\bimport\s+javax\.sound\./, what: 'uses desktop audio devices', api: 'javax.sound (use DDS.beep)' },
    { re: /\bimplements\s+[^{;]*\b(KeyListener|MouseListener|MouseMotionListener|ActionListener)\b/, what: 'listens for desktop keyboard/mouse events', api: 'AWT input listeners' }
  ];
  function analyzeJava(code) {
    var src = stripComments(code), lines = src.split('\n'), reasons = [], seen = {};
    var usesDds = /\bDDS\.(screen|present|clear|rect|circle|line|text|sprite|defineSprite|fps|key|pressed|maxFrames)\s*\(/.test(src);
    for (var i = 0; i < lines.length; i++) {
      for (var r = 0; r < GUI_RULES.length; r++) {
        if (GUI_RULES[r].re.test(lines[i]) && !seen[r + ':' + GUI_RULES[r].api]) {
          seen[r + ':' + GUI_RULES[r].api] = 1; reasons.push({ line: i + 1, what: GUI_RULES[r].what, api: GUI_RULES[r].api, text: lines[i].trim().slice(0, 90) });
        }
      }
    }
    var windowing = reasons.some(function (x) { return /window|dialog|JavaFX|toolkit|Robot|event thread|component/i.test(x.what + x.api); });
    return { gui: windowing, usesDds: usesDds, reasons: reasons };
  }
  function prepareJava(code) {
    if (!/\bDDS\./.test(code) || /\bfinal\s+class\s+DDS\b|\bclass\s+DDS\b/.test(code)) return code;
    return String(code) + '\n\n' + DDS_SOURCE;
  }

  /* ---------- 2. split console text from graphics lines ---------- */
  function dec(s) { try { return decodeURIComponent(String(s).replace(/%(?![0-9a-fA-F]{2})/g, '%25')); } catch (e) { return String(s); } }
  function splitOutput(stdout) {
    var out = [], gfx = null, lines = String(stdout || '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (ln.indexOf(MARK) !== 0) { out.push(ln); continue; }
      var p = ln.slice(MARK.length).split('|'), t = p[0];
      if (!gfx) gfx = { w: 360, h: 640, fps: 30, sprites: {}, frames: [], ended: false };
      if (t === 'S') { gfx.w = +p[1] || 360; gfx.h = +p[2] || 640; gfx.fps = +p[3] || 30; }
      else if (t === 'D') { gfx.sprites[dec(p[1])] = { rows: String(p[2] || '').split('/').map(dec), pal: palette(dec(p[3] || '')) }; }
      else if (t === 'F') { gfx.frames.push({ n: +p[1], cmds: String(p.slice(2).join('|')).split(';').filter(Boolean).map(function (c) { return c.split(','); }) }); }
      else if (t === 'E') { gfx.ended = true; }
    }
    return { console: out.join('\n').replace(/\n+$/, ''), gfx: gfx };
  }
  function palette(s) { var o = {}; String(s).split(',').forEach(function (kv) { var a = kv.split('='); if (a[0] && a[1]) o[a[0].trim()] = a[1].trim(); }); return o; }

  /* ---------- 3. draw one frame ---------- */
  function drawFrame(ctx, gfx, idx) {
    var f = gfx.frames[idx]; if (!f) return;
    for (var i = 0; i < f.cmds.length; i++) {
      var c = f.cmds[i], k = c[0];
      if (k === 'c') { ctx.fillStyle = c[1]; ctx.fillRect(0, 0, gfx.w, gfx.h); }
      else if (k === 'r') { ctx.fillStyle = c[5]; ctx.fillRect(+c[1], +c[2], +c[3], +c[4]); }
      else if (k === 'o') { ctx.fillStyle = c[4]; ctx.beginPath(); ctx.arc(+c[1], +c[2], Math.max(0, +c[3]), 0, Math.PI * 2); ctx.fill(); }
      else if (k === 'l') { ctx.strokeStyle = c[5]; ctx.lineWidth = +c[6] || 1; ctx.beginPath(); ctx.moveTo(+c[1], +c[2]); ctx.lineTo(+c[3], +c[4]); ctx.stroke(); }
      else if (k === 't') { ctx.fillStyle = c[4]; ctx.font = (+c[3] || 12) + 'px monospace'; ctx.textBaseline = 'top'; ctx.fillText(dec(c.slice(5).join(',')), +c[1], +c[2]); }
      else if (k === 's') {
        var sp = gfx.sprites[dec(c[1])], sc = +c[4] || 1, x0 = +c[2], y0 = +c[3]; if (!sp) continue;
        for (var y = 0; y < sp.rows.length; y++) for (var x = 0; x < sp.rows[y].length; x++) {
          var ch = sp.rows[y].charAt(x), col = sp.pal[ch]; if (ch === '.' || !col) continue;
          ctx.fillStyle = col; ctx.fillRect(x0 + x * sc, y0 + y * sc, sc, sc);
        }
      }
    }
  }
  function beepsAt(gfx, idx) { var f = gfx.frames[idx], o = []; if (!f) return o; f.cmds.forEach(function (c) { if (c[0] === 'b') o.push({ hz: +c[1], ms: +c[2] }); }); return o; }

  /* ---------- 4. honest status report ---------- */
  var HEADLESS_RE = /HeadlessException|No X11 DISPLAY|Can't connect to X server|java\.awt\.AWTError|libawt|libjawt/i;
  var CRASH_RE = /Exception in thread|^Traceback \(most recent call last\)|\bpanic:|Segmentation fault|\bfatal error\b|Unhandled exception|Error: Could not find or load main class/m;
  function report(lang, d, an, sp) {
    d = d || {}; sp = sp || { console: String(d.stdout || ''), gfx: null }; an = an || {};
    var id = d.statusId != null ? +d.statusId : (d.ok ? 3 : null), desc = String(d.status || ''), err = String(d.stderr || ''), comp = String(d.compile || '');
    var steps = [], isCompiled = !!COMPILED[lang];
    var compileFailed = id === 6 || /compilation error/i.test(desc);
    if (compileFailed) return { steps: [{ ok: false, text: 'Compilation failed' }], final: { ok: false, kind: 'compile', text: 'Compilation failed: the program was not started.' } };
    if (id === 13 || id === 14 || (d.message && id !== 3 && id !== 5 && !(id >= 7 && id <= 12) && id !== 4))
      return { steps: [], final: { ok: false, kind: 'runner', text: 'The online runner had a problem (' + (desc || 'internal error') + '). Your program may not have started. Try again.' } };
    if (isCompiled) steps.push({ ok: true, text: 'Compiled successfully' + (comp.trim() ? ' (with notes)' : '') });
    steps.push({ ok: true, text: 'Execution started' });
    if (String(sp.console || '').trim()) steps.push({ ok: true, text: 'Console output produced' });
    var headless = HEADLESS_RE.test(err) || HEADLESS_RE.test(sp.console || '');
    if (headless) {
      steps.push({ ok: false, text: 'Graphical application could not launch' });
      return { steps: steps, final: { ok: false, kind: 'gui', text: 'The program tried to open a desktop window (Swing/AWT). The online runner has no screen, so it cannot open. Use the DDS Graphics API to draw inside CodeLab.' } };
    }
    var tle = id === 5 || /time limit/i.test(desc);
    var oom = !tle && (/OutOfMemoryError|memory limit|Cannot allocate memory|\bKilled\b/i.test(err + ' ' + desc) || (d.exitCode != null && +d.exitCode === 137));
    if (oom) { steps.push({ ok: false, text: 'Resource limit exceeded' }); return { steps: steps, final: { ok: false, kind: 'resource', text: 'Resource limit exceeded: the program used more memory than the online runner allows.' } }; }
    var crashed = tle || (id != null && id !== 3 && id !== 4) || CRASH_RE.test(err) || (d.exitCode != null && +d.exitCode !== 0);
    if (crashed) {
      var why = tle ? 'Time limit exceeded (the program ran too long)' : 'Runtime error' + ((d.exitCode === 0 || d.exitCode == null) && CRASH_RE.test(err) ? ' (an exception was thrown even though the program exited normally)' : '');
      steps.push({ ok: false, text: tle ? 'Time limit exceeded' : 'Runtime error' });
      return { steps: steps, final: { ok: false, kind: 'runtime', text: why } };
    }
    if (sp.gfx && sp.gfx.frames.length) {
      steps.push({ ok: true, text: 'Graphical application launched (' + sp.gfx.frames.length + ' frames, ' + sp.gfx.w + '×' + sp.gfx.h + ')' });
    } else if (an.usesDds) {
      steps.push({ ok: false, text: 'No frames were drawn' });
      return { steps: steps, final: { ok: true, kind: 'warn', text: 'Execution completed, but nothing was drawn. Call DDS.present() at the end of every frame.' } };
    }
    steps.push({ ok: true, text: 'Execution completed' });
    return { steps: steps, final: { ok: true, kind: 'ok', text: 'Execution completed' } };
  }

  /* ---------- 5. player: canvas + touch/keyboard controls, input recorded for the next run ---------- */
  var KEYMAP = { ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', ArrowUp: 'UP', ArrowDown: 'DOWN', a: 'LEFT', d: 'RIGHT', w: 'UP', s: 'DOWN', ' ': 'A', z: 'A', x: 'B' };
  function el(tag, css, text) { var e = document.createElement(tag); if (css) e.setAttribute('style', css); if (text != null) e.textContent = text; return e; }
  function mount(host, gfx, opts) {
    opts = opts || {}; host.textContent = '';
    var scale = Math.max(1, Math.min(4, Math.floor(Math.min(host.clientWidth || 340, 420) / gfx.w * 100) / 100));
    var box = el('div', 'background:var(--nv0,#0b0f14);border:1px solid var(--nv1,#2a3340);border-radius:10px;padding:8px;margin:8px 0');
    var cv = el('canvas', 'display:block;margin:0 auto;max-width:100%;background:#000;image-rendering:pixelated;touch-action:none'); cv.width = gfx.w; cv.height = gfx.h;
    cv.style.width = Math.round(gfx.w * scale) + 'px'; cv.style.height = Math.round(gfx.h * scale) + 'px';
    var ctx = cv.getContext('2d'), n = gfx.frames.length, cur = 0, timer = null, speed = 1, audio = null, rec = (opts.inputLines || []).slice(), held = {};
    var bar = el('div', 'display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap');
    var btnCss = 'background:var(--nv1,#1b2330);color:#dfe8f3;border:1px solid var(--nvl,#33415a);border-radius:8px;padding:8px 12px;font:14px sans-serif;min-height:40px';
    var play = el('button', btnCss, '▶ Play'), slider = el('input'), info = el('span', 'color:#8fa3bd;font:12px monospace', '');
    slider.type = 'range'; slider.min = 0; slider.max = Math.max(0, n - 1); slider.value = 0; slider.setAttribute('style', 'flex:1;min-width:90px');
    function show(i) { cur = Math.max(0, Math.min(n - 1, i)); drawFrame(ctx, gfx, cur); slider.value = cur; info.textContent = (cur + 1) + '/' + n; }
    function beep(b) { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); var o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = b.hz; g.gain.value = 0.05; o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + b.ms / 1000); } catch (e) {} }
    function stop() { if (timer) { clearInterval(timer); timer = null; } play.textContent = cur >= n - 1 ? '↻ Replay' : '▶ Play'; for (var k in held) if (held[k]) { held[k] = false; } }
    function start() { if (cur >= n - 1) show(0); play.textContent = '❚❚ Pause'; timer = setInterval(function () { if (cur >= n - 1) { stop(); return; } show(cur + 1); beepsAt(gfx, cur).forEach(beep); }, Math.max(8, 1000 / (gfx.fps * speed))); }
    play.onclick = function () { timer ? stop() : start(); };
    slider.oninput = function () { stop(); show(+slider.value); };
    function press(key, down) { if (!timer || !!held[key] === down) return; held[key] = down; rec.push('K|' + cur + '|' + key + '|' + (down ? 1 : 0)); status(); }
    var recInfo = el('div', 'color:#8fa3bd;font:12px sans-serif;margin-top:6px', '');
    function status() { recInfo.textContent = rec.length ? ('Recorded input: ' + rec.length + ' key events. Tap "Run again with my input" to send them to the program.') : 'Press ▶ Play, then use the pad (or arrow keys / Space) while it plays. Your input is recorded, then re-run through your program.'; }
    var pad = el('div', 'display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px;user-select:none');
    function padBtn(label, key) { var b = el('button', btnCss + ';min-width:48px;touch-action:none', label); var dn = function (e) { e.preventDefault(); press(key, true); }, up = function (e) { e.preventDefault(); press(key, false); }; b.addEventListener('touchstart', dn, { passive: false }); b.addEventListener('touchend', up); b.addEventListener('touchcancel', up); b.addEventListener('mousedown', dn); b.addEventListener('mouseup', up); b.addEventListener('mouseleave', up); return b; }
    var dp = el('div', 'display:flex;gap:6px'); dp.appendChild(padBtn('◀', 'LEFT')); dp.appendChild(padBtn('▲', 'UP')); dp.appendChild(padBtn('▼', 'DOWN')); dp.appendChild(padBtn('▶', 'RIGHT'));
    var ab = el('div', 'display:flex;gap:6px'); ab.appendChild(padBtn('B', 'B')); ab.appendChild(padBtn('A', 'A'));
    pad.appendChild(dp); pad.appendChild(ab);
    var again = el('button', btnCss + ';margin-top:8px;width:100%', '⟳ Run again with my input'), clr = el('button', btnCss + ';margin-top:6px;width:100%;opacity:.8', 'Clear recorded input');
    again.onclick = function () { stop(); if (opts.onRerun) opts.onRerun(rec.slice()); };
    clr.onclick = function () { rec = []; status(); if (opts.onClear) opts.onClear(); };
    function kd(e) { var k = KEYMAP[e.key]; if (k && timer) { e.preventDefault(); press(k, true); } } function ku(e) { var k = KEYMAP[e.key]; if (k) press(k, false); }
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
    host.__ddsCleanup = function () { stop(); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); };
    bar.appendChild(play); bar.appendChild(slider); bar.appendChild(info);
    box.appendChild(cv); box.appendChild(bar); box.appendChild(pad); box.appendChild(recInfo); box.appendChild(again); box.appendChild(clr);
    var note = el('div', 'color:#6f819b;font:11px sans-serif;margin-top:6px', 'This is a replay of what your program drew, not a live window. Your Java program has already finished running.');
    box.appendChild(note); host.appendChild(box); status(); show(0);
    return { show: show, play: start, stop: stop, record: function () { return rec.slice(); } };
  }

  var STARTER = "public class Main {\n  public static void main(String[] a) {\n    DDS.screen(320, 480);\n    DDS.fps(30);\n    DDS.maxFrames(300);\n    int x = 140, y = 400;\n    while (DDS.running()) {\n      if (DDS.key(\"LEFT\"))  x -= 4;\n      if (DDS.key(\"RIGHT\")) x += 4;\n      DDS.clear(\"#101820\");\n      DDS.rect(x, y, 40, 16, \"green\");\n      int by = 40 + DDS.frame() % 300;\n      DDS.circle(160, by, 8, \"red\");\n      DDS.text(\"DDS Graphics\", 8, 8,\n          14, \"white\");\n      DDS.present();\n    }\n    System.out.println(\"done\");\n  }\n}\n";
  root.DDSRUN = { analyzeJava: analyzeJava, prepareJava: prepareJava, splitOutput: splitOutput, drawFrame: drawFrame, beepsAt: beepsAt, report: report, mount: mount, starter: STARTER, ddsSource: DDS_SOURCE };
})(typeof window !== 'undefined' ? window : globalThis);

;

/* DDS Live Java Engine — compiles a practical subset of Java to JavaScript and runs it in the phone. */
(function (root) {
'use strict';
/* ========================= LEXER ========================= */
function nullp(o) { return Object.assign(Object.create(null), o); }
var KEYWORDS = Object.create(null); ('abstract boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long new package private protected public return short static super switch synchronized this throw throws try void volatile transient while true false null native strictfp assert goto const').split(' ').forEach(function (k) { KEYWORDS[k] = 1; });
var PRIMS = nullp({ int: 1, long: 1, double: 1, float: 1, boolean: 1, char: 1, byte: 1, short: 1 });
var OPS = ['>>>=', '<<=', '>>=', '>>>', '...', '->', '::', '++', '--', '&&', '||', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>'];
function JErr(msg, line, kind) { var e = new Error(msg); e.line = line; e.kind = kind || 'error'; e.isDiag = true; return e; }

function lex(src) {
  var toks = [], i = 0, n = src.length, line = 1;
  function esc() {                                  // after a backslash
    var c = src[i++];
    switch (c) {
      case 'n': return '\n'; case 't': return '\t'; case 'r': return '\r'; case 'b': return '\b'; case 'f': return '\f';
      case '0': return '\0'; case '\\': return '\\'; case '"': return '"'; case "'": return "'"; case 's': return ' ';
      case 'u': { while (src[i] === 'u') i++; var h = src.substr(i, 4); if (!/^[0-9a-fA-F]{4}$/.test(h)) throw JErr('illegal unicode escape', line); i += 4; return String.fromCharCode(parseInt(h, 16)); }
      default: throw JErr('illegal escape character', line);
    }
  }
  while (i < n) {
    var c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; } i += 2; continue; }
    if (/[A-Za-z_$]/.test(c)) { var s = i; while (i < n && /[A-Za-z0-9_$]/.test(src[i])) i++; var w = src.slice(s, i); toks.push({ t: KEYWORDS[w] ? 'kw' : 'id', v: w, line: line }); continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      var st = i, isF = false, kind = 'int', val;
      if (c === '0' && /[xX]/.test(src[i + 1] || '')) { i += 2; while (i < n && /[0-9a-fA-F_]/.test(src[i])) i++; var hx = src.slice(st + 2, i).replace(/_/g, ''); if (/[lL]/.test(src[i] || '')) { i++; kind = 'long'; val = Number(BigInt('0x' + hx)); } else { val = parseInt(hx, 16) | 0; } }
      else if (c === '0' && /[bB]/.test(src[i + 1] || '')) { i += 2; while (i < n && /[01_]/.test(src[i])) i++; var bn = src.slice(st + 2, i).replace(/_/g, ''); if (/[lL]/.test(src[i] || '')) { i++; kind = 'long'; val = Number(BigInt('0b' + bn)); } else val = parseInt(bn, 2) | 0; }
      else {
        while (i < n && /[0-9_]/.test(src[i])) i++;
        if (src[i] === '.' && /[0-9]/.test(src[i + 1] || '')) { isF = true; i++; while (i < n && /[0-9_]/.test(src[i])) i++; }
        else if (src[i] === '.' && !/[A-Za-z_]/.test(src[i + 1] || '')) { isF = true; i++; }
        if (/[eE]/.test(src[i] || '')) { var j = i + 1; if (/[+-]/.test(src[j] || '')) j++; if (/[0-9]/.test(src[j] || '')) { isF = true; i = j; while (i < n && /[0-9]/.test(src[i])) i++; } }
        var txt = src.slice(st, i).replace(/_/g, '');
        if (/[fF]/.test(src[i] || '')) { i++; kind = 'float'; val = Math.fround(parseFloat(txt)); }
        else if (/[dD]/.test(src[i] || '')) { i++; kind = 'double'; val = parseFloat(txt); }
        else if (isF) { kind = 'double'; val = parseFloat(txt); }
        else if (/[lL]/.test(src[i] || '')) { i++; kind = 'long'; val = Number(txt); if (!Number.isSafeInteger(val)) throw JErr('long literal beyond 2^53 is not supported by DDS Live', line, 'unsupported'); }
        else { if (txt.length > 1 && txt[0] === '0') throw JErr('octal literals are not supported by DDS Live', line, 'unsupported'); val = Number(txt); if (val > 2147483647) { if (val === 2147483648 && toks.length && toks[toks.length - 1].v === '-') { /* -2147483648 handled by unary minus */ } else throw JErr('integer number too large', line); } }
      }
      toks.push({ t: 'num', k: kind, v: val, line: line }); continue;
    }
    if (c === '"') {
      if (src.substr(i, 3) === '"""') throw JErr('text blocks are not supported by DDS Live', line, 'unsupported');
      i++; var str = '';
      while (i < n && src[i] !== '"') { if (src[i] === '\n') throw JErr('unclosed string literal', line); if (src[i] === '\\') { i++; str += esc(); } else str += src[i++]; }
      if (i >= n) throw JErr('unclosed string literal', line); i++; toks.push({ t: 'str', v: str, line: line }); continue;
    }
    if (c === "'") {
      i++; var ch; if (src[i] === '\\') { i++; ch = esc(); } else ch = src[i++];
      if (src[i] !== "'") throw JErr('unclosed character literal', line); i++; toks.push({ t: 'chr', v: ch.charCodeAt(0), line: line }); continue;
    }
    var op = null; for (var k = 0; k < OPS.length; k++) if (src.substr(i, OPS[k].length) === OPS[k]) { op = OPS[k]; break; }
    if (!op) { if ('{}()[];,.=<>!~?:+-*/&|^%@'.indexOf(c) < 0) throw JErr("illegal character '" + c + "'", line); op = c; }
    toks.push({ t: 'op', v: op, line: line }); i += op.length;
  }
  toks.push({ t: 'eof', v: '<eof>', line: line }); return toks;
}

/* ========================= PARSER ========================= */
function Parser(toks) { this.t = toks; this.p = 0; }
(function (P) {
  P.peek = function (k) { return this.t[Math.min(this.p + (k || 0), this.t.length - 1)]; };
  P.next = function () { var x = this.t[this.p]; if (this.p < this.t.length - 1) this.p++; return x; };
  P.isV = function (v, k) { var x = this.peek(k); return (x.t === 'op' || x.t === 'kw') && x.v === v; };
  P.accept = function (v) { if (this.isV(v)) { this.next(); return true; } return false; };
  P.fail = function (msg, kind) { throw JErr(msg, this.peek().line, kind); };
  P.expect = function (v) { if (!this.accept(v)) this.fail("'" + v + "' expected but found '" + this.peek().v + "'"); };
  P.ident = function () { var x = this.peek(); if (x.t !== 'id') this.fail('<identifier> expected but found ' + (x.v)); this.next(); return x.v; };
  P.unsup = function (what) { this.fail(what + ' is not supported by DDS Live', 'unsupported'); };

  /* ---------- types ---------- */
  P.parseType = function () {
    var x = this.peek(), name, line = x.line;
    if (x.t === 'kw' && (PRIMS[x.v] || x.v === 'void')) { this.next(); name = x.v; }
    else if (x.t === 'id') { name = this.ident(); while (this.isV('.') && this.peek(1).t === 'id') { this.next(); name = this.ident(); } }
    else this.fail('<identifier> expected but found ' + x.v);
    var args = null;
    if (this.isV('<')) { this.next(); args = []; if (this.isV('>')) { this.next(); } else { do { if (this.isV('?')) this.unsup('wildcard generics'); args.push(this.parseType()); } while (this.accept(',')); this.expectGt(); } }
    var dims = 0; while (this.isV('[') && this.isV(']', 1)) { this.next(); this.next(); dims++; }
    return { name: name, args: args, dims: dims, line: line };
  };
  P.expectGt = function () {
    var x = this.peek();
    if (x.t === 'op' && x.v === '>') { this.next(); return; }
    if (x.t === 'op' && (x.v === '>>' || x.v === '>>>')) { x.v = x.v.slice(1); return; }   // split '>>' into '>' '>'
    this.fail("'>' expected");
  };
  P.tryParse = function (fn) { var s = this.p, save = this.t.map(function (z) { return z.v; }); try { return fn.call(this); } catch (e) { if (!e.isDiag) throw e; this.p = s; for (var i = 0; i < save.length; i++) this.t[i].v = save[i]; return null; } };

  /* ---------- compilation unit ---------- */
  P.parseUnit = function () {
    var classes = [];
    if (this.isV('package')) { while (!this.isV(';')) this.next(); this.next(); }
    while (this.isV('import')) { while (!this.isV(';')) this.next(); this.next(); }
    while (this.peek().t !== 'eof') { if (this.accept(';')) continue; classes.push(this.parseTypeDecl(this.parseMods())); }
    return classes;
  };
  P.parseMods = function () {
    var m = { static: false, final: false, abstract: false, def: false };
    for (;;) {
      var x = this.peek();
      if (x.t === 'op' && x.v === '@') { this.next(); this.ident(); while (this.accept('.')) this.ident(); if (this.isV('(')) { var d = 0; do { if (this.isV('(')) d++; if (this.isV(')')) d--; this.next(); } while (d > 0); } continue; }
      if (x.t !== 'kw') break;
      if (x.v === 'static') m.static = true; else if (x.v === 'final') m.final = true; else if (x.v === 'abstract') m.abstract = true;
      else if (x.v === 'default' && !this.isV(':', 1) && !this.isV('->', 1)) m.def = true;
      else if ('public private protected synchronized volatile transient native strictfp'.indexOf(x.v) < 0) break;
      this.next();
    }
    return m;
  };
  P.parseTypeDecl = function (mods) {
    var x = this.peek(), line = x.line;
    var kind = x.v === 'class' ? 'class' : x.v === 'interface' ? 'interface' : x.v === 'enum' ? 'enum' : null;
    if (!kind || x.t !== 'kw') this.fail('class, interface, or enum expected');
    this.next(); var name = this.ident();
    if (this.isV('<')) this.unsup('generic classes');
    var c = { k: 'class', kind: kind, name: name, ext: null, impls: [], fields: [], methods: [], ctors: [], sinit: [], initSeq: [], enumConsts: [], mods: mods, line: line, inner: [] };
    if (this.accept('extends')) { if (kind === 'interface') { do { c.impls.push(this.parseType().name); } while (this.accept(',')); } else c.ext = this.parseType().name; }
    if (this.accept('implements')) { do { c.impls.push(this.parseType().name); } while (this.accept(',')); }
    this.expect('{');
    if (kind === 'enum') {
      while (this.peek().t === 'id') { var cl = this.peek().line, cn = this.ident(); if (this.isV('(')) this.unsup('enum constants with arguments'); if (this.isV('{')) this.unsup('enum constant bodies'); c.enumConsts.push({ name: cn, line: cl }); if (!this.accept(',')) break; }
      this.accept(';');
    }
    while (!this.isV('}')) { if (this.peek().t === 'eof') this.fail("reached end of file while parsing"); this.parseMember(c); }
    this.expect('}'); return c;
  };
  P.parseMember = function (c) {
    if (this.accept(';')) return;
    var mods = this.parseMods(), x = this.peek(), line = x.line;
    if (x.t === 'kw' && (x.v === 'class' || x.v === 'interface' || x.v === 'enum')) { var inn = this.parseTypeDecl(mods); c.inner.push(inn); return; }
    if (this.isV('{')) { var b = this.parseBlock(); if (mods.static) c.sinit.push(b); else c.initSeq.push({ block: b }); return; }
    if (this.isV('<')) this.unsup('generic methods');
    if (x.t === 'id' && x.v === c.name && this.isV('(', 1)) {                       // constructor
      this.next(); var ps = this.parseParams(); this.skipThrows(); c.ctors.push({ params: ps, body: this.parseBlock(), line: line }); return;
    }
    var type = this.parseType(), name = this.ident();
    if (this.isV('(')) {
      var params = this.parseParams(); this.skipThrows(); var body = null;
      if (this.isV('{')) body = this.parseBlock(); else this.expect(';');
      if (mods.def) this.unsup('default interface methods');
      c.methods.push({ name: name, ret: type, params: params, body: body, static: mods.static, abstract: body === null, line: line }); return;
    }
    for (;;) {
      var t2 = type; var extra = 0; while (this.isV('[') && this.isV(']', 1)) { this.next(); this.next(); extra++; }
      if (extra) t2 = { name: type.name, args: type.args, dims: type.dims + extra, line: type.line };
      var init = null; if (this.accept('=')) init = this.parseVarInit(t2);
      var fld = { name: name, type: t2, static: mods.static || c.kind === 'interface', final: mods.final, init: init, line: line }; c.fields.push(fld); if (!fld.static && init) c.initSeq.push({ field: fld });
      if (this.accept(',')) { name = this.ident(); continue; } break;
    }
    this.expect(';');
  };
  P.skipThrows = function () { if (this.accept('throws')) { do { this.parseType(); } while (this.accept(',')); } };
  P.parseParams = function () {
    this.expect('('); var ps = [];
    if (!this.isV(')')) do { this.parseMods(); var t = this.parseType(); if (this.isV('...')) this.unsup('varargs parameters'); var n = this.ident(); var ex = 0; while (this.isV('[') && this.isV(']', 1)) { this.next(); this.next(); ex++; } if (ex) t = { name: t.name, args: t.args, dims: t.dims + ex, line: t.line }; ps.push({ name: n, type: t }); } while (this.accept(','));
    this.expect(')'); return ps;
  };
  P.parseVarInit = function (type) {
    if (this.isV('{')) return this.parseArrayInit(type);
    return this.parseExpr();
  };
  P.parseArrayInit = function (type) {
    var line = this.peek().line; this.expect('{'); var el = [], et = type && type.dims > 0 ? { name: type.name, args: type.args, dims: type.dims - 1, line: line } : null;
    while (!this.isV('}')) { el.push(this.isV('{') ? this.parseArrayInit(et) : this.parseExpr()); if (!this.accept(',')) break; }
    this.expect('}'); return { k: 'arrinit', elems: el, type: type, line: line };
  };

  /* ---------- statements ---------- */
  P.parseBlock = function () {
    var line = this.peek().line; this.expect('{'); var s = [];
    while (!this.isV('}')) { if (this.peek().t === 'eof') this.fail('reached end of file while parsing'); s.push(this.parseStmt()); }
    this.expect('}'); return { k: 'block', stmts: s, line: line };
  };
  P.looksLikeDecl = function () {
    var x = this.peek();
    if (x.t === 'kw' && (PRIMS[x.v])) return !this.isV('.', 1);
    if (x.t === 'kw' && x.v === 'final') return true;
    if (x.t === 'id') {
      if (x.v === 'var' && this.peek(1).t === 'id') return true;
      var s = this.p, ok = false, saved = this.t.map(function (q) { return q.v; });
      var r = this.tryParse(function () { this.parseType(); return true; });
      if (r) { var y = this.peek(), z = this.peek(1); ok = y.t === 'id' && z.t === 'op' && (z.v === '=' || z.v === ';' || z.v === ',' || z.v === ':' || z.v === '['); }
      this.p = s; for (var i = 0; i < saved.length; i++) this.t[i].v = saved[i]; return ok;
    }
    return false;
  };
  P.parseLocalDecl = function (noSemi) {
    var line = this.peek().line; this.parseMods(); var type = this.parseType();
    if (type.name === 'var' && !type.args && !type.dims) type = null;
    var decls = [];
    do { var n = this.ident(), ex = 0; while (this.isV('[') && this.isV(']', 1)) { this.next(); this.next(); ex++; }
      var t2 = type && ex ? { name: type.name, args: type.args, dims: type.dims + ex, line: type.line } : type;
      var init = null; if (this.accept('=')) init = this.parseVarInit(t2);
      decls.push({ name: n, type: t2, init: init, line: line }); } while (this.accept(','));
    if (!noSemi) this.expect(';'); return { k: 'local', decls: decls, line: line };
  };
  P.parseStmt = function () {
    var x = this.peek(), line = x.line;
    if (x.t === 'op' && x.v === '{') return this.parseBlock();
    if (x.t === 'op' && x.v === ';') { this.next(); return { k: 'empty', line: line }; }
    if (x.t === 'id' && this.isV(':', 1) && !this.isV(':', 2)) { this.next(); this.next(); return { k: 'labeled', label: x.v, s: this.parseStmt(), line: line }; }
    if (x.t === 'kw') switch (x.v) {
      case 'if': { this.next(); this.expect('('); var c = this.parseExpr(); this.expect(')'); var t = this.parseStmt(), e = null; if (this.accept('else')) e = this.parseStmt(); return { k: 'if', c: c, t: t, e: e, line: line }; }
      case 'while': { this.next(); this.expect('('); var wc = this.parseExpr(); this.expect(')'); return { k: 'while', c: wc, b: this.parseStmt(), line: line }; }
      case 'do': { this.next(); var db = this.parseStmt(); this.expect('while'); this.expect('('); var dc = this.parseExpr(); this.expect(')'); this.expect(';'); return { k: 'do', b: db, c: dc, line: line }; }
      case 'for': return this.parseFor();
      case 'return': { this.next(); var re = null; if (!this.isV(';')) re = this.parseExpr(); this.expect(';'); return { k: 'ret', e: re, line: line }; }
      case 'break': { this.next(); var bl = null; if (this.peek().t === 'id') bl = this.ident(); this.expect(';'); return { k: 'brk', label: bl, line: line }; }
      case 'continue': { this.next(); var cl = null; if (this.peek().t === 'id') cl = this.ident(); this.expect(';'); return { k: 'cont', label: cl, line: line }; }
      case 'throw': { this.next(); var te = this.parseExpr(); this.expect(';'); return { k: 'throw', e: te, line: line }; }
      case 'switch': return this.parseSwitch();
      case 'try': return this.parseTry();
      case 'assert': this.unsup('assert');
      case 'synchronized': this.unsup('synchronized blocks');
      case 'class': case 'interface': case 'enum': this.unsup('local classes');
    }
    if (this.looksLikeDecl()) return this.parseLocalDecl();
    var ex = this.parseExpr(); this.expect(';'); return { k: 'expr', e: ex, line: line };
  };
  P.parseFor = function () {
    var line = this.peek().line; this.next(); this.expect('(');
    if (this.looksLikeDecl()) {
      var s = this.p; var done = this.tryParse(function () { this.parseMods(); var t = this.parseType(); var n = this.ident(); if (!this.isV(':')) this.fail('x'); this.next(); return { t: t, n: n }; });
      if (done) { var it = this.parseExpr(); this.expect(')'); var type = (done.t.name === 'var' && !done.t.args && !done.t.dims) ? null : done.t; return { k: 'foreach', type: type, name: done.n, iter: it, b: this.parseStmt(), line: line }; }
      this.p = s;
    }
    var init = []; if (!this.isV(';')) { if (this.looksLikeDecl()) init.push(this.parseLocalDecl(true)); else { do { init.push({ k: 'expr', e: this.parseExpr(), line: line }); } while (this.accept(',')); } }
    this.expect(';'); var c = null; if (!this.isV(';')) c = this.parseExpr(); this.expect(';');
    var upd = []; if (!this.isV(')')) do { upd.push(this.parseExpr()); } while (this.accept(','));
    this.expect(')'); return { k: 'for', init: init, c: c, upd: upd, b: this.parseStmt(), line: line };
  };
  P.parseSwitch = function () {
    var line = this.peek().line; this.next(); this.expect('('); var e = this.parseExpr(); this.expect(')'); this.expect('{'); var cases = [];
    while (!this.isV('}')) {
      var cs = { labels: [], isDefault: false, stmts: [], arrow: false, line: this.peek().line };
      if (this.accept('default')) { cs.isDefault = true; }
      else { this.expect('case'); do { cs.labels.push(this.parseTernary()); } while (this.accept(',')); }
      if (this.accept('->')) { cs.arrow = true; if (this.isV('{')) cs.stmts.push(this.parseBlock()); else if (this.isV('throw')) cs.stmts.push(this.parseStmt()); else { var ee = this.parseExpr(); this.expect(';'); cs.stmts.push({ k: 'expr', e: ee, line: cs.line }); } }
      else { this.expect(':'); while (!this.isV('case') && !this.isV('default') && !this.isV('}')) cs.stmts.push(this.parseStmt()); }
      cases.push(cs);
    }
    this.expect('}'); return { k: 'sw', e: e, cases: cases, line: line };
  };
  P.parseTry = function () {
    var line = this.peek().line; this.next(); if (this.isV('(')) this.unsup('try-with-resources');
    var b = this.parseBlock(), catches = [], fin = null;
    while (this.isV('catch')) { this.next(); this.expect('('); this.parseMods(); var types = [this.parseType().name]; while (this.accept('|')) types.push(this.parseType().name); var n = this.ident(); this.expect(')'); catches.push({ types: types, name: n, b: this.parseBlock() }); }
    if (this.accept('finally')) fin = this.parseBlock();
    if (!catches.length && !fin) this.fail("'try' without 'catch', 'finally' or resource declarations");
    return { k: 'try', b: b, catches: catches, fin: fin, line: line };
  };

  /* ---------- expressions ---------- */
  P.parseExpr = function () { return this.parseAssign(); };
  var ASSIGN = { '=': 1, '+=': 1, '-=': 1, '*=': 1, '/=': 1, '%=': 1, '&=': 1, '|=': 1, '^=': 1, '<<=': 1, '>>=': 1, '>>>=': 1 };
  P.parseAssign = function () {
    var l = this.parseTernary(), x = this.peek();
    if (x.t === 'op' && ASSIGN[x.v]) { this.next(); var r = this.parseAssign(); return { k: 'assign', op: x.v, l: l, r: r, line: x.line }; }
    return l;
  };
  P.parseTernary = function () {
    var c = this.parseBin(0), x = this.peek();
    if (x.t === 'op' && x.v === '?') { this.next(); var a = this.parseExpr(); this.expect(':'); var b = this.parseTernary(); return { k: 'cond', c: c, a: a, b: b, line: x.line }; }
    return c;
  };
  var LEVELS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>=', 'instanceof'], ['<<', '>>', '>>>'], ['+', '-'], ['*', '/', '%']];
  P.parseBin = function (lv) {
    if (lv >= LEVELS.length) return this.parseUnary();
    var l = this.parseBin(lv + 1);
    for (;;) {
      var x = this.peek(); if (!((x.t === 'op' || x.t === 'kw') && LEVELS[lv].indexOf(x.v) >= 0)) return l;
      this.next();
      if (x.v === 'instanceof') { var t = this.parseType(); if (this.peek().t === 'id') this.unsup('instanceof patterns'); l = { k: 'instanceof', e: l, type: t, line: x.line }; continue; }
      var r = this.parseBin(lv + 1); l = { k: 'bin', op: x.v, l: l, r: r, line: x.line };
    }
  };
  P.isLambdaAhead = function () {
    if (this.peek().t === 'id' && this.isV('->', 1)) return true;
    if (!this.isV('(')) return false; var d = 0, i = 0;
    for (;;) { var z = this.peek(i); if (z.t === 'eof') return false; if (z.t === 'op' && z.v === '(') d++; if (z.t === 'op' && z.v === ')') { d--; if (d === 0) break; } i++; }
    return this.isV('->', i + 1);
  };
  P.parseUnary = function () {
    var x = this.peek(), line = x.line;
    if (this.isLambdaAhead()) this.unsup('lambda expressions');
    if (x.t === 'op') {
      if (x.v === '+' || x.v === '-') { this.next(); var n2 = this.peek(); if (x.v === '-' && n2.t === 'num' && n2.k === 'int' && n2.v === 2147483648) { this.next(); return this.postfix({ k: 'lit', ty: 'int', v: -2147483648, line: line }); } return { k: 'un', op: x.v, e: this.parseUnary(), line: line }; }
      if (x.v === '!' || x.v === '~') { this.next(); return { k: 'un', op: x.v, e: this.parseUnary(), line: line }; }
      if (x.v === '++' || x.v === '--') { this.next(); return { k: 'pre', op: x.v, e: this.parseUnary(), line: line }; }
      if (x.v === '(') {
        var n1 = this.peek(1);
        if (n1.t === 'kw' && PRIMS[n1.v]) { var s = this.p; var ct = this.tryParse(function () { this.next(); var t = this.parseType(); this.expect(')'); return t; }); if (ct) return { k: 'cast', type: ct, e: this.parseUnary(), line: line }; this.p = s; }
        else if (n1.t === 'id') {
          var s2 = this.p; var rt = this.tryParse(function () { this.next(); var t = this.parseType(); this.expect(')'); var f = this.peek(); var ok = f.t === 'id' || f.t === 'num' || f.t === 'str' || f.t === 'chr' || (f.t === 'kw' && (f.v === 'this' || f.v === 'new' || f.v === 'super' || f.v === 'true' || f.v === 'false' || f.v === 'null')) || (f.t === 'op' && (f.v === '(' || f.v === '!' || f.v === '~')); if (!ok) this.fail('x'); return t; });
          if (rt) return { k: 'cast', type: rt, e: this.parseUnary(), line: line }; this.p = s2;
        }
      }
    }
    return this.postfix(this.parsePrimary());
  };
  P.parseArgs = function () { this.expect('('); var a = []; if (!this.isV(')')) do { a.push(this.parseExpr()); } while (this.accept(',')); this.expect(')'); return a; };
  P.parsePrimary = function () {
    var x = this.peek(), line = x.line;
    if (x.t === 'num') { this.next(); return { k: 'lit', ty: x.k, v: x.v, line: line }; }
    if (x.t === 'str') { this.next(); return { k: 'lit', ty: 'String', v: x.v, line: line }; }
    if (x.t === 'chr') { this.next(); return { k: 'lit', ty: 'char', v: x.v, line: line }; }
    if (x.t === 'kw') switch (x.v) {
      case 'true': this.next(); return { k: 'lit', ty: 'boolean', v: true, line: line };
      case 'false': this.next(); return { k: 'lit', ty: 'boolean', v: false, line: line };
      case 'null': this.next(); return { k: 'lit', ty: 'null', v: null, line: line };
      case 'this': this.next(); if (this.isV('(')) return { k: 'call', o: null, name: 'this', args: this.parseArgs(), line: line }; return { k: 'this', line: line };
      case 'super': this.next(); if (this.isV('(')) return { k: 'call', o: null, name: 'super', args: this.parseArgs(), line: line }; this.expect('.'); var sn = this.ident(); if (this.isV('(')) return { k: 'call', o: { k: 'super', line: line }, name: sn, args: this.parseArgs(), line: line }; this.unsup('super field access'); break;
      case 'new': return this.parseNew();
      case 'int': case 'long': case 'double': case 'float': case 'boolean': case 'char': case 'byte': case 'short': this.unsup('class literals / primitive type expressions');
    }
    if (x.t === 'op' && x.v === '(') { this.next(); var e = this.parseExpr(); this.expect(')'); return { k: 'paren', e: e, line: line }; }
    if (x.t === 'id') { this.next(); if (this.isV('(')) return { k: 'call', o: null, name: x.v, args: this.parseArgs(), line: line }; return { k: 'name', id: x.v, line: line }; }
    this.fail('illegal start of expression');
  };
  P.parseNew = function () {
    var line = this.peek().line; this.next(); var x = this.peek(), name;
    if (x.t === 'kw' && PRIMS[x.v]) { this.next(); name = x.v; } else { name = this.ident(); while (this.isV('.') && this.peek(1).t === 'id') { this.next(); name = this.ident(); } }
    var targs = null; if (this.isV('<')) { this.next(); targs = []; if (!this.isV('>')) { do { targs.push(this.parseType()); } while (this.accept(',')); } this.expectGt(); }
    if (this.isV('[')) {
      var dimsE = [], extra = 0;
      while (this.isV('[')) { this.next(); if (this.isV(']')) { this.next(); extra++; } else { if (extra) this.fail("']' expected"); dimsE.push(this.parseExpr()); this.expect(']'); } }
      var t = { name: name, args: targs, dims: dimsE.length + extra, line: line };
      if (this.isV('{')) { if (dimsE.length) this.fail("';' expected"); return { k: 'arrinit', elems: this.parseArrayInit(t).elems, type: t, line: line }; }
      return { k: 'newarr', type: t, dims: dimsE, line: line };
    }
    var args = this.parseArgs(); if (this.isV('{')) this.unsup('anonymous classes');
    return { k: 'new', type: { name: name, args: targs, dims: 0, line: line }, args: args, line: line };
  };
  P.postfix = function (e) {
    for (;;) {
      var x = this.peek();
      if (x.t === 'op' && x.v === '.') {
        this.next(); if (this.isV('<')) this.unsup('explicit generic method calls');
        if (this.isV('new')) this.unsup('inner class creation'); if (this.isV('class')) this.unsup('class literals');
        var n = this.ident(); if (this.isV('(')) e = { k: 'call', o: e, name: n, args: this.parseArgs(), line: x.line }; else e = { k: 'field', o: e, name: n, line: x.line }; continue;
      }
      if (x.t === 'op' && x.v === '[') { this.next(); var i = this.parseExpr(); this.expect(']'); e = { k: 'idx', a: e, i: i, line: x.line }; continue; }
      if (x.t === 'op' && (x.v === '++' || x.v === '--')) { this.next(); e = { k: 'post', op: x.v, e: e, line: x.line }; continue; }
      if (x.t === 'op' && x.v === '::') this.unsup('method references');
      return e;
    }
  };
})(Parser.prototype);

function parseJava(src) { var toks = lex(src); var p = new Parser(toks); return p.parseUnit(); }

/* ========================= TYPES ========================= */
var BOX = nullp({ Integer: 'int', Double: 'double', Long: 'long', Boolean: 'boolean', Character: 'char', Float: 'float', Short: 'short', Byte: 'byte' });
var RANK = nullp({ byte: 1, short: 2, char: 2, int: 3, long: 4, float: 5, double: 6 });
function U(t) { return BOX[t] || t; }                       // unbox
function isNum(t) { return RANK[U(t)] > 0; }
function isIntegral(t) { t = U(t); return t === 'byte' || t === 'short' || t === 'char' || t === 'int' || t === 'long'; }
function isArr(t) { return t.slice(-2) === '[]'; }
function elemOf(t) { return t.slice(0, -2); }
function promote(a, b) { a = U(a); b = U(b); if (a === 'double' || b === 'double') return 'double'; if (a === 'float' || b === 'float') return 'float'; if (a === 'long' || b === 'long') return 'long'; return 'int'; }
function uprom(t) { t = U(t); return (t === 'byte' || t === 'short' || t === 'char') ? 'int' : t; }
function splitTop(s) { var out = [], d = 0, cur = ''; for (var i = 0; i < s.length; i++) { var c = s[i]; if (c === '<') d++; if (c === '>') d--; if (c === ',' && d === 0) { out.push(cur); cur = ''; } else cur += c; } if (cur) out.push(cur); return out; }
function genArgs(t) { var i = t.indexOf('<'); if (i < 0 || isArr(t)) return []; return splitTop(t.slice(i + 1, t.lastIndexOf('>'))); }
function baseOf(t) { var i = t.indexOf('<'); return i < 0 ? t : t.slice(0, i); }
function sigName(types) { return types.map(function (t) { return t.replace(/\[\]/g, 'A').replace(/[^A-Za-z0-9]/g, '_'); }).join('_'); }
function defaultVal(t) { if (t === 'boolean') return 'false'; if (RANK[t] > 0) return '0'; return 'null'; }
var EXC = { Throwable: null, Exception: 'Throwable', Error: 'Throwable', RuntimeException: 'Exception', IllegalArgumentException: 'RuntimeException', IllegalStateException: 'RuntimeException', ArithmeticException: 'RuntimeException', IndexOutOfBoundsException: 'RuntimeException', ArrayIndexOutOfBoundsException: 'IndexOutOfBoundsException', StringIndexOutOfBoundsException: 'IndexOutOfBoundsException', NullPointerException: 'RuntimeException', NumberFormatException: 'IllegalArgumentException', UnsupportedOperationException: 'RuntimeException', ClassCastException: 'RuntimeException', NegativeArraySizeException: 'RuntimeException', ConcurrentModificationException: 'RuntimeException', StackOverflowError: 'Error', OutOfMemoryError: 'Error', InterruptedException: 'Exception', IOException: 'Exception' };
var LIBTYPES = nullp({ String: 1, Object: 1, Math: 1, Integer: 1, Double: 1, Long: 1, Boolean: 1, Character: 1, Float: 1, Short: 1, Byte: 1, System: 1, StringBuilder: 1, StringBuffer: 1, Random: 1, ArrayList: 1, List: 1, HashMap: 1, Map: 1, Arrays: 1, DDS: 1, Collections: 1 });
var UNSUP_TYPES = nullp({ Scanner: 'console input (Scanner)', Thread: 'threads', Runnable: 'Runnable/lambdas', LinkedList: 'LinkedList', HashSet: 'HashSet', Set: 'Set', TreeMap: 'TreeMap', LinkedHashMap: 'LinkedHashMap', Queue: 'Queue', Deque: 'Deque', ArrayDeque: 'ArrayDeque', Stack: 'Stack', Optional: 'Optional', Iterator: 'Iterator', Timer: 'Timer', JFrame: 'Swing', JPanel: 'Swing', BufferedImage: 'java.awt images', Color: 'java.awt.Color', Graphics: 'java.awt.Graphics', Graphics2D: 'java.awt.Graphics2D', File: 'files', Files: 'files', LocalDate: 'java.time', Instant: 'java.time', Pattern: 'regex Pattern', BigInteger: 'BigInteger', BigDecimal: 'BigDecimal', AtomicInteger: 'atomic classes' });

/* ========================= COMPILER ========================= */
function Compiler(ast) {
  this.ast = ast; this.classes = Object.create(null); this.order = []; this.diags = []; this.methodInfo = {}; this.usesDds = false; this.warn = [];
}
(function (C) {
  C.diag = function (line, msg, kind) { this.diags.push({ line: line, msg: msg, kind: kind || 'error' }); };
  C.err = function (node, msg, kind) { throw JErr(msg, node && node.line, kind); };

  /* ---------- type resolution ---------- */
  C.tstr = function (tn, expected) {
    if (!tn) return 'Object';
    var n = tn.name, base;
    if (UNSUP_TYPES[n] && !this.classes[n]) this.err(tn, UNSUP_TYPES[n] + ' is not supported by DDS Live', 'unsupported');
    if (BOX[n] && !this.classes[n]) base = n;
    else if (n === 'List' || n === 'ArrayList') base = 'ArrayList';
    else if (n === 'Map' || n === 'HashMap') base = 'HashMap';
    else if (n === 'StringBuffer') base = 'StringBuilder';
    else if (PRIMS[n] || n === 'void' || n === 'String' || n === 'Object' || n === 'Random' || n === 'StringBuilder') base = n;
    else if (this.classes[n] || EXC.hasOwnProperty(n)) base = n;
    else if (LIBTYPES[n]) base = n;
    else this.err(tn, 'cannot find symbol: class ' + n);
    if (base === 'ArrayList' || base === 'HashMap') {
      var want = base === 'ArrayList' ? 1 : 2, a;
      if (tn.args && tn.args.length) a = tn.args.map(function (x) { return this.tstr(x); }, this);
      else if (expected && baseOf(expected) === base) a = genArgs(expected);
      else a = null;
      if (!a || a.length !== want) a = base === 'ArrayList' ? ['Object'] : ['Object', 'Object'];
      base = base + '<' + a.join(',') + '>';
    }
    for (var i = 0; i < tn.dims; i++) base += '[]';
    return base;
  };

  /* ---------- declarations ---------- */
  C.declare = function () {
    var self = this, all = [];
    (function walk(list, outer) { list.forEach(function (c) { c.outer = outer; all.push(c); walk(c.inner, c); }); })(this.ast, null);
    all.forEach(function (c) {
      if (self.classes[c.name]) { self.diag(c.line, 'duplicate class: ' + c.name); return; }
      self.classes[c.name] = { name: c.name, kind: c.kind, superName: c.ext || (c.kind === 'enum' ? '$Enum' : null), impls: c.impls, fields: Object.create(null), methods: Object.create(null), ctors: [], node: c, outer: c.outer ? c.outer.name : null, isEnum: c.kind === 'enum' };
      self.order.push(c.name);
    });
    all.forEach(function (c) {
      var ci = self.classes[c.name]; if (!ci) return;
      try {
        if (c.ext && !self.classes[c.ext] && !EXC.hasOwnProperty(c.ext)) self.err(c, 'cannot find symbol: class ' + c.ext + (UNSUP_TYPES[c.ext] ? ' (' + UNSUP_TYPES[c.ext] + ' is not supported by DDS Live)' : ''), UNSUP_TYPES[c.ext] ? 'unsupported' : 'error');
        c.impls.forEach(function (n) { if (!self.classes[n]) self.err(c, n === 'Runnable' || n === 'Comparable' || n === 'Comparator' ? n + ' is not supported by DDS Live' : 'cannot find symbol: interface ' + n, n === 'Runnable' || n === 'Comparable' || n === 'Comparator' ? 'unsupported' : 'error'); });
        if (ci.isEnum) c.enumConsts.forEach(function (k) { ci.fields[k.name] = { name: k.name, type: c.name, static: true, enumConst: true, node: k }; });
        c.fields.forEach(function (f) { if (ci.fields[f.name]) self.err(f, 'variable ' + f.name + ' is already defined in class ' + c.name); ci.fields[f.name] = { name: f.name, type: self.tstr(f.type), static: f.static, node: f }; });
        c.methods.forEach(function (m) {
          var ps = m.params.map(function (p) { return { name: p.name, type: self.tstr(p.type) }; });
          var key = m.name + '$' + sigName(ps.map(function (p) { return p.type; }));
          var mi = { name: m.name, ret: self.tstr(m.ret), params: ps, static: m.static, key: key, cls: c.name, node: m, abstract: m.abstract };
          (ci.methods[m.name] = ci.methods[m.name] || []).push(mi);
          if (ci.methods[m.name].filter(function (x) { return x.key === key; }).length > 1) self.err(m, 'method ' + m.name + ' is already defined in class ' + c.name);
        });
        c.ctors.forEach(function (k) { var ps = k.params.map(function (p) { return { name: p.name, type: self.tstr(p.type) }; }); ci.ctors.push({ params: ps, key: '$c$' + sigName(ps.map(function (p) { return p.type; })), node: k }); });
        if (!ci.ctors.length && c.kind === 'class') ci.ctors.push({ params: [], key: '$c$', node: null, implicit: true });
      } catch (e) { if (!e.isDiag) throw e; self.diag(e.line, e.message, e.kind); }
    });
    for (var n in this.classes) { var ci2 = this.classes[n], seen = {}, cur = ci2; while (cur) { if (seen[cur.name]) { this.diag(ci2.node.line, 'cyclic inheritance involving ' + n); break; } seen[cur.name] = 1; cur = cur.superName && this.classes[cur.superName]; } }
  };

  /* ---------- lookups ---------- */
  C.isExc = function (n) { return EXC.hasOwnProperty(n) || (this.classes[n] && this.superChainHasExc(n)); };
  C.superChainHasExc = function (n) { var c = this.classes[n]; while (c) { if (EXC.hasOwnProperty(c.superName)) return true; c = c.superName && this.classes[c.superName]; } return false; };
  C.superOf = function (n) { var c = this.classes[n]; if (c) return c.superName; return EXC[n] || null; };
  C.isSubclass = function (a, b) {
    if (a === b || b === 'Object') return true;
    var seen = 0, cur = a;
    while (cur && seen++ < 50) { if (cur === b) return true; var ci = this.classes[cur]; if (ci) { for (var i = 0; i < ci.impls.length; i++) if (this.isSubclass(ci.impls[i], b)) return true; } cur = this.superOf(cur); }
    return false;
  };
  C.assignable = function (from, to) {
    if (from === to) return 0;
    if (from === 'null') return (!PRIMS[to]) ? 1 : -1;
    var uf = U(from), ut = U(to);
    if (PRIMS[uf] && PRIMS[ut]) {
      if (uf === ut) return from === to ? 0 : 2;
      if (uf === 'boolean' || ut === 'boolean') return -1;
      if (uf === 'char') return RANK[ut] >= 3 ? 1 + RANK[ut] - 3 : -1;
      if (ut === 'char') return -1;
      return RANK[uf] < RANK[ut] ? 1 + (RANK[ut] - RANK[uf]) * 0.1 : -1;
    }
    if (to === 'Object') return 5;
    if (isArr(from) || isArr(to)) return from === to ? 0 : (isArr(from) && isArr(to) && !PRIMS[elemOf(from)] && !PRIMS[elemOf(to)] ? 3 : -1);
    if (baseOf(from) === baseOf(to) && (baseOf(from) === 'ArrayList' || baseOf(from) === 'HashMap')) return 1;
    if (this.isSubclass(baseOf(from), baseOf(to))) return 2;
    if (PRIMS[from] && !PRIMS[to] && !BOX[to] && to !== 'Object') return -1;
    return -1;
  };
  C.findField = function (cname, name) {
    var seen = 0, cur = cname;
    while (cur && seen++ < 50) { var ci = this.classes[cur]; if (!ci) return null; if (ci.fields[name]) return { f: ci.fields[name], cls: ci }; for (var i = 0; i < ci.impls.length; i++) { var r = this.findField(ci.impls[i], name); if (r) return r; } cur = ci.superName; }
    return null;
  };
  C.collectMethods = function (cname, name, out, seen) {
    seen = seen || {}; if (!cname || seen[cname]) return out; seen[cname] = 1; var ci = this.classes[cname]; if (!ci) return out;
    (ci.methods[name] || []).forEach(function (m) { out.push(m); });
    ci.impls.forEach(function (i) { this.collectMethods(i, name, out, seen); }, this);
    this.collectMethods(ci.superName, name, out, seen); return out;
  };
  C.pickMethod = function (cands, argTys, node, what) {
    var best = null, bs = 1e9;
    cands.forEach(function (m) {
      if (m.params.length !== argTys.length) return; var s = 0, ok = true;
      for (var i = 0; i < argTys.length; i++) { var a = this.assignable(argTys[i], m.params[i].type); if (a < 0) { ok = false; break; } s += a; }
      if (ok && s < bs) { bs = s; best = m; }
    }, this);
    if (!best) this.err(node, 'no suitable ' + what + ' found for ' + (cands.length ? cands[0].name : '?') + '(' + argTys.join(',') + ')');
    return best;
  };

  /* ---------- scopes ---------- */
  function Scope(p) { this.p = p; this.v = Object.create(null); }
  Scope.prototype.find = function (n) { for (var s = this; s; s = s.p) if (n in s.v) return s.v[n]; return null; };
  C.Scope = Scope;
  C.tmp = function () { var f = this.fn; f.temps++; return '$t' + f.temps; };
  C.noteCall = function (key) { this.fn.calls[key] = 1; };

  /* ---------- program ---------- */
  C.run = function () {
    this.declare();
    var out = [], self = this, statics = [], mainCls = null;
    this.order.forEach(function (name) {
      var ci = self.classes[name]; if (!ci) return;
      try { out.push(self.genClass(ci)); } catch (e) { if (!e.isDiag) throw e; self.diag(e.line, e.message, e.kind); }
      ci.node.methods.forEach(function (m) { if (m.static && m.name === 'main' && m.params.length <= 1) { if (!mainCls || name === 'Main') mainCls = { cls: name, m: m }; } });
    });
    if (!mainCls && !this.diags.length) this.diag(1, 'no main method found: add "public static void main(String[] args)"', 'error');
    if (this.diags.length) return { ok: false, diags: this.diags, usesDds: this.usesDds };
    var js = out.join('\n');
    var mainKey = this.classes[mainCls.cls].methods.main.filter(function (m) { return m.static; })[0];
    // static initialisation: other classes first (source order), then the main class
    var initOrder = this.order.filter(function (n) { return n !== mainCls.cls; }).concat([mainCls.cls]), inits = [];
    initOrder.forEach(function (n) { if (self.classes[n]) inits.push(self.staticInit(self.classes[n])); });
    // suspension: which method keys can reach DDS.present()
    var susp = {}, ch = true; susp['#present'] = true;
    while (ch) { ch = false; for (var k in this.methodInfo) { if (susp[k]) continue; var mi = this.methodInfo[k]; for (var c in mi.calls) if (susp[c]) { susp[k] = true; ch = true; break; } } }
    var entry = '$status.main = ' + (mainKey.params.length ? 'C$' + mainCls.cls + '.' + mainKey.key + '([])' : 'C$' + mainCls.cls + '.' + mainKey.key + '()') + ';';
    var body = js + '\n' + inits.join('\n') + '\n\u0001A' + mainKey.key + '\u0002' + 'C$' + mainCls.cls + '.' + mainKey.key + (mainKey.params.length ? '([]);' : '();');
    body = body.replace(/\u0001([AD])([^\u0002]*)\u0002/g, function (m, t, key) { var s = !!susp[key]; return t === 'A' ? (s ? 'await ' : '') : (s ? 'async ' : ''); });
    return { ok: true, js: body, diags: this.diags, usesDds: this.usesDds, mainClass: mainCls.cls, warnings: this.warn };
  };
  C.staticInit = function (ci) {
    var self = this, lines = [], n = ci.name;
    this.fn = { cls: ci, static: true, ret: 'void', temps: 0, calls: {}, key: '#clinit' + n, scope: new Scope(null) };
    var fields = ci.node.fields.filter(function (f) { return f.static || ci.kind === 'interface'; });
    var js = [];
    if (ci.isEnum) { ci.node.enumConsts.forEach(function (k, i) { js.push('C$' + n + '.s$' + k.name + ' = new C$' + n + '(' + JSON.stringify(k.name) + ',' + i + ');'); }); js.push('C$' + n + '.$values = [' + ci.node.enumConsts.map(function (k) { return 'C$' + n + '.s$' + k.name; }).join(',') + '];'); }
    try {
      fields.forEach(function (f) { if (f.init) { var ft = ci.fields[f.name].type; js.push('C$' + n + '.s$' + f.name + ' = ' + self.initExpr(f.init, ft) + ';'); } });
      ci.node.sinit.forEach(function (b) { self.fn.scope = new Scope(null); js.push(self.stmt(b)); });
    } catch (e) { if (!e.isDiag) throw e; this.diag(e.line, e.message, e.kind); }
    var mi = this.methodInfo['#clinit' + n] = { calls: this.fn.calls };
    var pre = this.fn.temps ? 'let ' + Array.apply(null, Array(this.fn.temps)).map(function (_, i) { return '$t' + (i + 1); }).join(',') + ';\n' : '';
    return '{\n' + pre + js.join('\n') + '\n}';
  };
  C.initExpr = function (init, type) {
    if (init.k === 'arrinit') return this.arrInit(init, type);
    var r = this.expr(init, type); return this.coerce(r, type, init);
  };
  C.coerce = function (r, to, node) {
    var from = r.ty, uf = U(from), ut = U(to);
    if (ut === 'float' && uf !== 'float' && isNum(uf)) return 'Math.fround(' + r.js + ')';
    if (from === 'void') this.err(node, "'void' type not allowed here");
    if (PRIMS[ut] && ut !== 'boolean' && uf === 'boolean') this.err(node, 'incompatible types: boolean cannot be converted to ' + to);
    if (ut === 'boolean' && isNum(uf)) this.err(node, 'incompatible types: ' + from + ' cannot be converted to boolean');
    if (to === 'String' && PRIMS[uf]) this.err(node, 'incompatible types: ' + from + ' cannot be converted to String');
    if (isNum(ut) && PRIMS[ut] && uf === 'String') this.err(node, 'incompatible types: String cannot be converted to ' + to);
    if ((isIntegral(ut) && PRIMS[ut]) && (uf === 'double' || uf === 'float') && r.cst === undefined) this.err(node, 'incompatible types: possible lossy conversion from ' + from + ' to ' + to);
    if ((ut === 'int' || ut === 'short' || ut === 'byte' || ut === 'char') && uf === 'long') this.err(node, 'incompatible types: possible lossy conversion from long to ' + to);
    return r.js;
  };
  C.arrInit = function (n, type) {
    if (!type || !isArr(type)) this.err(n, 'illegal initializer for ' + (type || 'unknown type'));
    var et = elemOf(type), self = this;
    return '[' + n.elems.map(function (e) { if (e.k === 'arrinit') return self.arrInit(e, et); var r = self.expr(e, et); return self.coerce(r, et, e); }).join(', ') + ']';
  };

  /* ---------- classes ---------- */
  C.genClass = function (ci) {
    var self = this, n = ci.name, c = ci.node, lines = [];
    var sup = ci.superName ? (ci.superName === '$Enum' ? '$rt.$Enum' : (this.classes[ci.superName] ? 'C$' + ci.superName : '$rt.X.' + ci.superName)) : '$rt.$Obj';
    lines.push('class C$' + n + ' extends ' + sup + ' {');
    var inst = c.fields.filter(function (f) { return !f.static && ci.kind !== 'interface'; });
    lines.push('constructor(' + (ci.isEnum ? '$n, $o' : '') + ') { super(' + (ci.isEnum ? '$n, $o' : '') + '); ' + inst.map(function (f) { return 'this.f$' + f.name + ' = ' + defaultVal(ci.fields[f.name].type) + ';'; }).join(' ') + ' }');
    // field initialisers
    this.fn = { cls: ci, static: false, ret: 'void', temps: 0, calls: {}, key: '$fi' + n, scope: new Scope(null) };
    var fi = [];
    c.initSeq.forEach(function (it) { try { if (it.field) fi.push('this.f$' + it.field.name + ' = ' + self.initExpr(it.field.init, ci.fields[it.field.name].type) + ';'); else { self.fn.scope = new Scope(null); fi.push(self.stmt(it.block)); } } catch (e) { if (!e.isDiag) throw e; self.diag(e.line, e.message, e.kind); } });
    var fiTemps = this.fn.temps; this.methodInfo['$fi' + n] = { calls: this.fn.calls };
    lines.push('\u0001D$fi' + n + '\u0002$fi_' + n + '() { ' + (fiTemps ? 'let ' + Array.apply(null, Array(fiTemps)).map(function (_, i) { return '$t' + (i + 1); }).join(',') + '; ' : '') + fi.join(' ') + ' }');
    // constructors
    ci.ctors.forEach(function (k) { try { lines.push(self.genCtor(ci, k)); } catch (e) { if (!e.isDiag) throw e; self.diag(e.line, e.message, e.kind); } });
    // methods
    for (var mn in ci.methods) ci.methods[mn].forEach(function (m) { try { lines.push(self.genMethod(ci, m)); } catch (e) { if (!e.isDiag) throw e; self.diag(e.line, e.message, e.kind); } });
    if (ci.isEnum) { /* values(), ordinal(), name() come from $rt.$Enum and static helpers below */ }
    lines.push('}');
    if (ci.outer) { var chain = this.outerChain(n).reverse().join('$'); lines.push('C$' + n + '.$jn = ' + JSON.stringify(chain) + ';'); }
    // static field defaults
    var sf = []; for (var fn in ci.fields) if (ci.fields[fn].static && !ci.fields[fn].enumConst) sf.push('C$' + n + '.s$' + fn + ' = ' + defaultVal(ci.fields[fn].type) + ';');
    lines.push(sf.join('\n'));
    return lines.join('\n');
  };
  C.excCtorKey = function (tys, node, name) {
    var opts = [[[], '$c$'], [['String'], '$c$String'], [['String', 'Throwable'], '$c$String_Throwable'], [['Throwable'], '$c$Throwable']], self = this;
    for (var i = 0; i < opts.length; i++) { var o = opts[i]; if (o[0].length !== tys.length) continue; var ok = true; for (var j = 0; j < tys.length; j++) { if (tys[j] === 'null') continue; if (o[0][j] === 'String' ? tys[j] !== 'String' : !self.isExc(baseOf(tys[j]))) { ok = false; break; } } if (ok) return o[1]; }
    this.err(node, 'no suitable constructor found for ' + name + '(' + tys.join(',') + ')');
  };
  C.fnBegin = function (ci, key, isStatic, ret, params) {
    this.fn = { cls: ci, static: isStatic, ret: ret, temps: 0, calls: {}, key: key, scope: new Scope(null), loopDepth: 0 };
    params.forEach(function (p) { this.fn.scope.v[p.name] = { js: '$' + p.name, ty: p.type }; }, this);
  };
  C.fnEnd = function () {
    var f = this.fn; var prev = this.methodInfo[f.key]; if (prev) for (var c in f.calls) prev.calls[c] = 1; else this.methodInfo[f.key] = { calls: f.calls };
    return f.temps ? 'let ' + Array.apply(null, Array(f.temps)).map(function (_, i) { return '$t' + (i + 1); }).join(',') + ';\n' : '';
  };
  C.genMethod = function (ci, m) {
    if (!m.node.body) return '';
    this.fnBegin(ci, m.key, m.static, m.ret, m.params);
    var body = this.blockBody(m.node.body.stmts);
    if (m.ret !== 'void' && this.canComplete(m.node.body)) this.err({ line: m.node.body.endLine || m.node.line }, 'missing return statement in method ' + m.name);
    var pre = this.fnEnd();
    return (m.static ? 'static ' : '') + '\u0001D' + m.key + '\u0002' + m.key + '(' + m.params.map(function (p) { return '$' + p.name; }).join(', ') + ') {\n' + pre + body + '\n}';
  };
  C.genCtor = function (ci, k) {
    var params = k.params; this.fnBegin(ci, k.key, false, 'void', params); this.fn.isCtor = true;
    var stmts = k.node ? k.node.body.stmts.slice() : [], first = stmts[0], pre = '', explicitThis = false;
    var sup = ci.superName && this.classes[ci.superName];
    if (first && first.k === 'expr' && first.e.k === 'call' && !first.e.o && (first.e.name === 'super' || first.e.name === 'this')) {
      stmts.shift(); var args = first.e.args.map(function (a) { return this.expr(a); }, this), tys = args.map(function (a) { return a.ty; });
      if (first.e.name === 'this') { var tk = this.pickMethod(ci.ctors.map(function (x) { return { name: ci.name, params: x.params, key: x.key }; }), tys, first, 'constructor'); explicitThis = true; this.noteCall(tk.key); pre = '\u0001A' + tk.key + '\u0002this.' + tk.key + '(' + args.map(function (a) { return a.js; }).join(', ') + ');'; }
      else if (sup) { var sk = this.pickMethod(sup.ctors.map(function (x) { return { name: sup.name, params: x.params, key: x.key }; }), tys, first, 'constructor'); this.noteCall(sk.key); pre = '\u0001A' + sk.key + '\u0002super.' + sk.key + '(' + args.map(function (a) { return a.js; }).join(', ') + ');'; }
      else if (ci.superName && EXC.hasOwnProperty(ci.superName)) { var ek = this.excCtorKey(tys, first, ci.superName); pre = 'super.' + ek + '(' + args.map(function (a) { return a.js; }).join(', ') + ');'; }
    } else if (sup) { var dk = sup.ctors.filter(function (x) { return x.params.length === 0; })[0]; if (!dk) this.err(k.node || ci.node, 'constructor ' + sup.name + ' in class ' + sup.name + ' cannot be applied to given types'); this.noteCall(dk.key); pre = '\u0001A' + dk.key + '\u0002super.' + dk.key + '();'; }
    if (!explicitThis) pre += ' this.$fi_' + ci.name + '();';
    var body = this.blockBody(stmts), tmp = this.fnEnd();
    return '\u0001D' + k.key + '\u0002' + k.key + '(' + params.map(function (p) { return '$' + p.name; }).join(', ') + ') {\n' + tmp + pre + '\n' + body + '\nreturn this;\n}';
  };
  C.canComplete = function (s) {                         // can control reach the end? (for "missing return")
    var self = this;
    function cc(n) {
      switch (n.k) {
        case 'ret': case 'throw': return false;
        case 'block': for (var i = 0; i < n.stmts.length; i++) if (!cc(n.stmts[i])) return false; return true;
        case 'if': return !n.e ? true : (cc(n.t) || cc(n.e));
        case 'while': return !(n.c.k === 'lit' && n.c.v === true && !hasBreak(n.b));
        case 'do': return !(n.c.k === 'lit' && n.c.v === true && !hasBreak(n.b));
        case 'for': return !(n.c === null && !hasBreak(n.b));
        case 'labeled': return cc(n.s);
        case 'try': if (n.fin && !cc(n.fin)) return false; return cc(n.b) || n.catches.some(function (c) { return cc(c.b); });
        case 'sw': { var hasDef = n.cases.some(function (c) { return c.isDefault; }); if (!hasDef) return true; if (n.cases.some(function (c) { return c.stmts.some(hasBreakDeep); })) return true; var last = n.cases[n.cases.length - 1]; if (n.cases.every(function (c) { return c.arrow; })) return n.cases.some(function (c) { return c.stmts.every(function (x) { return cc(x); }); }); return last.stmts.every(function (x) { return cc(x); }); }
        default: return true;
      }
    }
    function hasBreak(n) { return hasBreakDeep(n); }
    function hasBreakDeep(n) { if (!n || typeof n !== 'object') return false; if (n.k === 'brk') return true; if (n.k === 'while' || n.k === 'do' || n.k === 'for' || n.k === 'foreach' || n.k === 'sw') { return false; } for (var key in n) { var v = n[key]; if (Array.isArray(v)) { if (v.some(hasBreakDeep)) return true; } else if (v && typeof v === 'object' && v.k && key !== 'e' && key !== 'c') { if (hasBreakDeep(v)) return true; } } return false; }
    return cc(s);
  };
})(Compiler.prototype);

/* ========================= STATEMENTS ========================= */
(function (C) {
  C.pushScope = function () { this.fn.scope = new this.Scope(this.fn.scope); };
  C.popScope = function () { this.fn.scope = this.fn.scope.p; };
  C.blockBody = function (stmts) { var out = []; for (var i = 0; i < stmts.length; i++) out.push(this.stmt(stmts[i])); return out.join('\n'); };
  C.declLocal = function (name, ty, node) {
    if (this.fn.scope.find(name)) this.err(node, 'variable ' + name + ' is already defined in method');
    var v = { js: '$' + name, ty: ty }; this.fn.scope.v[name] = v; return v;
  };
  C.cond = function (n) { var r = this.expr(n); if (U(r.ty) !== 'boolean') this.err(n, 'incompatible types: ' + r.ty + ' cannot be converted to boolean'); return r.js; };
  C.stmt = function (n) {
    var self = this;
    switch (n.k) {
      case 'block': this.pushScope(); var b = '{\n' + this.blockBody(n.stmts) + '\n}'; this.popScope(); return b;
      case 'empty': return ';';
      case 'local': return this.localDecl(n, false);
      case 'expr': return this.exprStmt(n.e) + ';';
      case 'if': { var c = this.cond(n.c); this.pushScope(); var t = this.stmt(n.t); this.popScope(); var e = ''; if (n.e) { this.pushScope(); e = ' else ' + this.stmt(n.e); this.popScope(); } return 'if (' + c + ') ' + t + e; }
      case 'while': { var wc = this.cond(n.c); this.pushScope(); var wb = this.stmt(n.b); this.popScope(); return 'while (' + wc + ') ' + wb; }
      case 'do': { this.pushScope(); var db = this.stmt(n.b); this.popScope(); return 'do ' + db + ' while (' + this.cond(n.c) + ');'; }
      case 'for': {
        this.pushScope(); var init = '';
        if (n.init.length && n.init[0].k === 'local') init = this.localDecl(n.init[0], true);
        else init = n.init.map(function (s) { return self.exprStmt(s.e); }).join(', ');
        var fc = n.c ? this.cond(n.c) : '', up = n.upd.map(function (u) { return self.exprStmt(u); }).join(', ');
        this.pushScope(); var fb = this.stmt(n.b); this.popScope(); this.popScope();
        return 'for (' + init + '; ' + fc + '; ' + up + ') ' + fb;
      }
      case 'foreach': {
        var it = this.expr(n.iter), et;
        if (isArr(it.ty)) et = elemOf(it.ty); else if (baseOf(it.ty) === 'ArrayList') et = genArgs(it.ty)[0]; else this.err(n.iter, 'for-each not applicable to expression type ' + it.ty, 'unsupported');
        var vt = n.type ? this.tstr(n.type) : et; this.pushScope(); var v = this.declLocal(n.name, vt, n);
        var src = isArr(it.ty) ? it.js : '(' + it.js + ').a.slice()';
        var body = this.stmt(n.b); this.popScope();
        return 'for (let ' + v.js + ' of ' + src + ') ' + body;
      }
      case 'ret': {
        var f = this.fn;
        if (n.e) { if (f.ret === 'void') this.err(n, 'incompatible types: unexpected return value'); var r = this.expr(n.e, f.ret); return 'return ' + this.coerce(r, f.ret, n.e) + ';'; }
        if (f.ret !== 'void') this.err(n, 'incompatible types: missing return value');
        return f.isCtor ? 'return this;' : 'return;';
      }
      case 'brk': return n.label ? 'break L_' + n.label + ';' : 'break;';
      case 'cont': return n.label ? 'continue L_' + n.label + ';' : 'continue;';
      case 'labeled': return 'L_' + n.label + ': ' + this.stmt(n.s);
      case 'throw': { var te = this.expr(n.e); if (!this.isExc(baseOf(te.ty)) && te.ty !== 'null') this.err(n.e, 'incompatible types: ' + te.ty + ' cannot be converted to Throwable'); return 'throw ' + te.js + ';'; }
      case 'sw': return this.switchStmt(n);
      case 'try': return this.tryStmt(n);
    }
    this.err(n, 'unsupported statement ' + n.k, 'unsupported');
  };
  C.localDecl = function (n, inFor) {
    var self = this, parts = [];
    n.decls.forEach(function (d) {
      var ty = d.type ? self.tstr(d.type) : null, init = null;
      if (d.init) {
        if (d.init.k === 'arrinit') { if (!ty) self.err(d, "cannot infer type for local variable " + d.name); init = self.arrInit(d.init, ty); }
        else { var r = self.expr(d.init, ty); if (!ty) { if (r.ty === 'null' || r.ty === 'void' || r.ty[0] === '#') self.err(d.init, 'cannot infer type for local variable ' + d.name); ty = r.ty; } init = self.coerce(r, ty, d.init); }
      } else if (!ty) self.err(d, 'cannot infer type for local variable ' + d.name);
      var v = self.declLocal(d.name, ty, d); parts.push(v.js + (init !== null ? ' = ' + init : ''));
    });
    return (inFor ? 'let ' : 'let ') + parts.join(', ') + (inFor ? '' : ';');
  };
  C.exprStmt = function (e) {
    switch (e.k) {
      case 'assign': return this.expr(e).js;
      case 'call': case 'new': return this.expr(e).js;
      case 'pre': case 'post': return this.incdec(e, true).js;
      case 'paren': this.err(e, 'not a statement');
    }
    this.err(e, 'not a statement');
  };
  C.switchStmt = function (n) {
    var self = this, sel = this.expr(n.e), su = U(sel.ty), isEnum = this.classes[sel.ty] && this.classes[sel.ty].isEnum;
    if (!(su === 'int' || su === 'char' || su === 'short' || su === 'byte' || su === 'String' || isEnum)) this.err(n.e, 'switch on ' + sel.ty + ' is not supported', 'unsupported');
    var out = ['switch (' + (isEnum ? '(' + sel.js + ')' : sel.js) + ') {']; this.pushScope();
    n.cases.forEach(function (c) {
      var lab = [];
      c.labels.forEach(function (l) {
        if (isEnum) { if (l.k !== 'name' || !self.classes[sel.ty].fields[l.id]) self.err(l, 'an enum switch case label must be the unqualified name of an enumeration constant'); lab.push('case C$' + sel.ty + '.s$' + l.id + ':'); }
        else { var r = self.expr(l); if (r.ty === 'String' !== (su === 'String')) self.err(l, 'constant expression required / incompatible types'); lab.push('case ' + r.js + ':'); }
      });
      if (c.isDefault) lab.push('default:');
      var body = c.stmts.map(function (s) { return self.stmt(s); }).join('\n');
      out.push(lab.join(' ') + ' ' + (c.arrow ? '{ ' + body + '\nbreak; }' : body));
    });
    this.popScope(); out.push('}'); return out.join('\n');
  };
  C.excRef = function (name) { return this.classes[name] ? 'C$' + name : '$rt.X.' + name; };
  C.tryStmt = function (n) {
    var self = this; this.pushScope(); var b = this.stmt(n.b); this.popScope();
    var out = 'try ' + b;
    if (n.catches.length) {
      var ch = n.catches.map(function (c, i) {
        c.types.forEach(function (t) { if (!self.isExc(t)) self.err(n, 'incompatible types: ' + t + ' cannot be converted to Throwable'); });
        self.pushScope(); var v = self.declLocal(c.name, c.types.length === 1 ? c.types[0] : 'Throwable', n);
        var body = self.stmt(c.b); self.popScope();
        var test = c.types.map(function (t) { return '$ex instanceof ' + self.excRef(t); }).join(' || ');
        return (i ? ' else ' : '') + 'if (' + test + ') { let ' + v.js + ' = $ex; ' + body + ' }';
      }).join('');
      out += ' catch ($ex) { $ex = $rt.wrap($ex); ' + ch + ' else throw $ex; }';
    }
    if (n.fin) { this.pushScope(); out += ' finally ' + this.stmt(n.fin); this.popScope(); }
    return out;
  };
})(Compiler.prototype);

/* ========================= EXPRESSIONS ========================= */
(function (C) {
  C.strOf = function (r) {
    var t = r.ty, u = U(t);
    if (t === 'null') return '"null"';
    if (t === 'String') return r.lit ? r.js : '$rt.s(' + r.js + ')';
    if (u === 'char') return t === 'char' ? 'String.fromCharCode(' + r.js + ')' : '$rt.chs(' + r.js + ')';
    if (u === 'boolean' || u === 'int' || u === 'short' || u === 'byte' || u === 'long') return '(("" + ' + r.js + '))';
    if (u === 'double') return '$rt.dstr(' + r.js + ')';
    if (u === 'float') return '$rt.fstr(' + r.js + ')';
    if (t === 'char[]') return '$rt.ostr(' + r.js + ')';
    return '$rt.ostr(' + r.js + ')';
  };
  C.typed = function (r) {                              // wrap values whose Java type matters for printf/format
    var u = U(r.ty);
    if (u === 'double') return '$rt.T(' + r.js + ',"d")'; if (u === 'float') return '$rt.T(' + r.js + ',"f")'; if (u === 'char') return '$rt.T(' + r.js + ',"c")';
    return r.js;
  };
  C.args = function (list) { return list.map(function (a) { return this.expr(a); }, this); };
  C.expr = function (n, expected) {
    var r = this.expr0(n, expected); if (r.ty === '#cls' || r.ty === '#lib') this.err(n, 'cannot find symbol: variable ' + (n.id || n.name)); return r;
  };
  C.ref = function (n) { return this.expr0(n); };         // may return a class reference
  C.expr0 = function (n, expected) {
    var self = this, f = this.fn;
    switch (n.k) {
      case 'lit':
        switch (n.ty) {
          case 'String': return { js: JSON.stringify(n.v), ty: 'String', lit: true };
          case 'char': return { js: String(n.v), ty: 'char', cst: true };
          case 'int': return { js: n.v < 0 ? '(' + n.v + ')' : String(n.v), ty: 'int', cst: true };
          case 'long': return { js: String(n.v), ty: 'long', cst: true };
          case 'double': return { js: Number.isFinite(n.v) ? String(n.v) : 'Infinity', ty: 'double' };
          case 'float': return { js: String(n.v), ty: 'float' };
          case 'boolean': return { js: String(n.v), ty: 'boolean' };
          default: return { js: 'null', ty: 'null' };
        }
      case 'paren': { var pr = this.expr(n.e, expected); return { js: '(' + pr.js + ')', ty: pr.ty, cst: pr.cst }; }
      case 'this': if (f.static) this.err(n, 'non-static variable this cannot be referenced from a static context'); return { js: 'this', ty: f.cls.name };
      case 'name': return this.nameExpr(n);
      case 'field': return this.fieldExpr(n);
      case 'idx': {
        var a = this.expr(n.a), i = this.expr(n.i); if (!isArr(a.ty)) this.err(n, 'array required, but ' + a.ty + ' found');
        if (!isIntegral(i.ty) || U(i.ty) === 'long') this.err(n.i, 'incompatible types: possible lossy conversion to int');
        return { js: '$rt.ar(' + a.js + ', ' + i.js + ')', ty: elemOf(a.ty) };
      }
      case 'un': return this.unary(n);
      case 'bin': return this.binary(n);
      case 'assign': return this.assign(n);
      case 'pre': case 'post': return this.incdec(n, false);
      case 'cond': {
        var c = this.cond(n.c), x = this.expr(n.a, expected), y = this.expr(n.b, expected), ty;
        if (isNum(x.ty) && isNum(y.ty) && x.ty !== y.ty) ty = (U(x.ty) === U(y.ty)) ? U(x.ty) : (x.cst && U(y.ty) === 'char' && U(x.ty) === 'int') ? 'char' : (y.cst && U(x.ty) === 'char' && U(y.ty) === 'int') ? 'char' : promote(x.ty, y.ty);
        else if (x.ty === 'null') ty = y.ty; else if (y.ty === 'null') ty = x.ty; else if (x.ty === y.ty) ty = x.ty;
        else if (isNum(x.ty) && isNum(y.ty)) ty = promote(x.ty, y.ty);
        else if (this.assignable(x.ty, y.ty) >= 0) ty = y.ty; else if (this.assignable(y.ty, x.ty) >= 0) ty = x.ty; else ty = 'Object';
        return { js: '(' + c + ' ? ' + x.js + ' : ' + y.js + ')', ty: ty, lit: x.lit && y.lit };
      }
      case 'cast': return this.cast(n);
      case 'instanceof': {
        var e = this.expr(n.e), tn = this.tstr(n.type);
        if (tn === 'String') return { js: '(typeof ' + e.js + ' === "string")', ty: 'boolean' };
        if (!this.classes[tn] && !EXC.hasOwnProperty(tn)) this.err(n, 'instanceof ' + tn + ' is not supported by DDS Live', 'unsupported');
        return { js: '(' + e.js + ' instanceof ' + this.excRef(tn) + ')', ty: 'boolean' };
      }
      case 'arrinit': { var at = this.tstr(n.type); return { js: this.arrInit(n, at), ty: at }; }
      case 'newarr': {
        var t = this.tstr(n.type), dims = n.dims.map(function (d) { var r = self.expr(d); if (!isIntegral(r.ty) || U(r.ty) === 'long') self.err(d, 'incompatible types: possible lossy conversion to int'); return r.js; });
        var inner = t; for (var k = 0; k < dims.length; k++) inner = elemOf(inner);
        return { js: '$rt.na([' + dims.join(', ') + '], ' + (isArr(inner) ? 'null' : defaultVal(inner)) + ')', ty: t };
      }
      case 'new': return this.newObj(n, expected);
      case 'call': return this.call(n);
      case 'super': this.err(n, 'super is only supported as super.method(...)', 'unsupported');
    }
    this.err(n, 'unsupported expression ' + n.k, 'unsupported');
  };
  C.outerChain = function (cname) { var out = [], c = this.classes[cname]; while (c) { out.push(c.name); c = c.outer && this.classes[c.outer]; } return out; };
  C.nameExpr = function (n) {
    var f = this.fn, v = f.scope.find(n.id); if (v) return { js: v.js, ty: v.ty };
    var chain = this.outerChain(f.cls.name);
    for (var i = 0; i < chain.length; i++) {
      var fd = this.findField(chain[i], n.id);
      if (fd) {
        if (fd.f.static) return { js: 'C$' + fd.cls.name + '.s$' + n.id, ty: fd.f.type };
        if (i > 0) this.err(n, 'non-static variable ' + n.id + ' cannot be referenced from a static context');
        if (f.static) this.err(n, 'non-static variable ' + n.id + ' cannot be referenced from a static context');
        return { js: 'this.f$' + n.id, ty: fd.f.type };
      }
    }
    if (this.classes[n.id]) return { ty: '#cls', cls: n.id };
    if (LIBTYPES[n.id] || EXC.hasOwnProperty(n.id)) return { ty: '#lib', lib: n.id };
    if (UNSUP_TYPES[n.id]) this.err(n, UNSUP_TYPES[n.id] + ' is not supported by DDS Live', 'unsupported');
    this.err(n, 'cannot find symbol: variable ' + n.id);
  };
  C.fieldExpr = function (n) {
    var o = this.ref(n.o);
    if (o.ty === '#cls') {
      var fd = this.findField(o.cls, n.name); if (!fd || !fd.f.static) this.err(n, 'cannot find symbol: variable ' + n.name + ' in class ' + o.cls);
      return { js: 'C$' + fd.cls.name + '.s$' + n.name, ty: fd.f.type };
    }
    if (o.ty === '#lib') return this.libField(o.lib, n.name, n);
    if (isArr(o.ty)) { if (n.name === 'length') return { js: '(' + o.js + ').length', ty: 'int' }; this.err(n, 'cannot find symbol: variable ' + n.name); }
    var cn = baseOf(o.ty), fd2 = this.classes[cn] && this.findField(cn, n.name);
    if (!fd2) this.err(n, 'cannot find symbol: variable ' + n.name + ' in ' + o.ty);
    if (fd2.f.static) return { js: 'C$' + fd2.cls.name + '.s$' + n.name, ty: fd2.f.type };
    return { js: '(' + o.js + ').f$' + n.name, ty: fd2.f.type };
  };

  /* ---------- operators ---------- */
  C.castPrim = function (js, from, to) {                 // explicit/implicit primitive conversion
    from = U(from); to = U(to); if (from === to) return js;
    var fp = (from === 'double' || from === 'float');
    switch (to) {
      case 'int': return fp ? '$rt.d2i(' + js + ')' : from === 'long' ? '$rt.l2i(' + js + ')' : js;
      case 'long': return fp ? '$rt.d2l(' + js + ')' : js;
      case 'double': return js;
      case 'float': return 'Math.fround(' + js + ')';
      case 'char': return '((' + (fp ? '$rt.d2i(' + js + ')' : from === 'long' ? '$rt.l2i(' + js + ')' : js) + ') & 65535)';
      case 'short': return '((' + (fp ? '$rt.d2i(' + js + ')' : from === 'long' ? '$rt.l2i(' + js + ')' : js) + ' << 16) >> 16)';
      case 'byte': return '((' + (fp ? '$rt.d2i(' + js + ')' : from === 'long' ? '$rt.l2i(' + js + ')' : js) + ' << 24) >> 24)';
    }
    return js;
  };
  C.cast = function (n) {
    var t = this.tstr(n.type), r = this.expr(n.e), ut = U(t), ur = U(r.ty);
    if (PRIMS[ut] && !BOX[t]) {
      if (ut === 'boolean') { if (ur !== 'boolean') this.err(n, 'incompatible types: ' + r.ty + ' cannot be converted to boolean'); return { js: r.js, ty: 'boolean' }; }
      if (!isNum(ur)) this.err(n, 'incompatible types: ' + r.ty + ' cannot be converted to ' + t);
      return { js: this.castPrim(r.js, ur, ut), ty: t, cst: r.cst };
    }
    if (BOX[t]) return PRIMS[ur] ? { js: r.js, ty: t } : { js: '$rt.castB(' + r.js + ', ' + JSON.stringify(t) + ')', ty: t };
    if (t === 'String' && r.ty !== 'String') return { js: '$rt.castS(' + r.js + ')', ty: 'String' };
    if (this.classes[baseOf(t)] && !isArr(t)) return { js: '$rt.cast(' + r.js + ', ' + this.excRef(baseOf(t)) + ', ' + JSON.stringify(baseOf(t)) + ')', ty: t };
    return { js: r.js, ty: t };
  };
  C.unary = function (n) {
    var r = this.expr(n.e), u = U(r.ty);
    if (n.op === '!') { if (u !== 'boolean') this.err(n, "bad operand type " + r.ty + " for unary operator '!'"); return { js: '(!' + r.js + ')', ty: 'boolean' }; }
    if (!isNum(u)) this.err(n, "bad operand type " + r.ty + " for unary operator '" + n.op + "'");
    var pt = uprom(u);
    if (n.op === '+') return { js: r.js, ty: pt, cst: r.cst };
    if (n.op === '-') return { js: pt === 'int' ? '(-(' + r.js + ') | 0)' : '(-(' + r.js + '))', ty: pt, cst: r.cst };
    if (pt === 'long' || !isIntegral(pt)) this.err(n, "bad operand type for unary operator '~'", pt === 'long' ? 'unsupported' : 'error');
    return { js: '(~' + r.js + ')', ty: 'int' };
  };
  C.arith = function (op, lt, rt, a, b, node) {           // numeric binary op, returns {js,ty}
    var pt = promote(lt, rt);
    switch (op) {
      case '+': case '-':
        if (pt === 'int') return { js: '((' + a + ' ' + op + ' ' + b + ') | 0)', ty: 'int' };
        if (pt === 'float') return { js: 'Math.fround(' + a + ' ' + op + ' ' + b + ')', ty: 'float' };
        return { js: '(' + a + ' ' + op + ' ' + b + ')', ty: pt };
      case '*':
        if (pt === 'int') return { js: 'Math.imul(' + a + ', ' + b + ')', ty: 'int' };
        if (pt === 'float') return { js: 'Math.fround(' + a + ' * ' + b + ')', ty: 'float' };
        if (pt === 'long') this.warn.push('long multiplication may lose precision beyond 2^53 (line ' + node.line + ')');
        return { js: '(' + a + ' * ' + b + ')', ty: pt };
      case '/':
        if (pt === 'int') return { js: '$rt.idiv(' + a + ', ' + b + ')', ty: 'int' };
        if (pt === 'long') return { js: '$rt.ldiv(' + a + ', ' + b + ')', ty: 'long' };
        if (pt === 'float') return { js: 'Math.fround(' + a + ' / ' + b + ')', ty: 'float' };
        return { js: '(' + a + ' / ' + b + ')', ty: pt };
      case '%':
        if (pt === 'int') return { js: '$rt.imod(' + a + ', ' + b + ')', ty: 'int' };
        if (pt === 'long') return { js: '$rt.lmod(' + a + ', ' + b + ')', ty: 'long' };
        if (pt === 'float') return { js: 'Math.fround(' + a + ' % ' + b + ')', ty: 'float' };
        return { js: '(' + a + ' % ' + b + ')', ty: pt };
    }
    this.err(node, 'bad operator ' + op);
  };
  C.binary = function (n) {
    var op = n.op;
    if (op === '&&' || op === '||') {
      var l0 = this.expr(n.l), r0 = this.expr(n.r);
      if (U(l0.ty) !== 'boolean' || U(r0.ty) !== 'boolean') this.err(n, "bad operand types for binary operator '" + op + "'");
      return { js: '(' + l0.js + ' ' + op + ' ' + r0.js + ')', ty: 'boolean' };
    }
    var l = this.expr(n.l), r = this.expr(n.r), ul = U(l.ty), ur = U(r.ty);
    if (l.ty === 'void' || r.ty === 'void') this.err(n, "'void' type not allowed here");
    if (op === '+' && (l.ty === 'String' || r.ty === 'String')) return { js: '(' + this.strOf(l) + ' + ' + this.strOf(r) + ')', ty: 'String', lit: l.lit && r.lit };
    if (op === '==' || op === '!=') {
      var j = op === '==' ? '===' : '!==';
      if (isNum(l.ty) && isNum(r.ty)) return { js: '(' + l.js + ' ' + j + ' ' + r.js + ')', ty: 'boolean' };
      if (ul === 'boolean' && ur === 'boolean') return { js: '(' + l.js + ' ' + j + ' ' + r.js + ')', ty: 'boolean' };
      if ((PRIMS[ul] && !PRIMS[r.ty] && r.ty !== 'null' && !BOX[r.ty] && r.ty !== 'Object') || (PRIMS[ur] && !PRIMS[l.ty] && l.ty !== 'null' && !BOX[l.ty] && l.ty !== 'Object')) this.err(n, 'incomparable types: ' + l.ty + ' and ' + r.ty);
      if (!PRIMS[l.ty] && !PRIMS[r.ty] && l.ty !== 'null' && r.ty !== 'null' && this.assignable(l.ty, r.ty) < 0 && this.assignable(r.ty, l.ty) < 0) this.err(n, 'incomparable types: ' + l.ty + ' and ' + r.ty);
      return { js: '(' + l.js + ' ' + j + ' ' + r.js + ')', ty: 'boolean' };
    }
    if (op === '<' || op === '>' || op === '<=' || op === '>=') {
      if (!isNum(ul) || !isNum(ur)) this.err(n, "bad operand types for binary operator '" + op + "'");
      return { js: '(' + l.js + ' ' + op + ' ' + r.js + ')', ty: 'boolean' };
    }
    if (op === '&' || op === '|' || op === '^') {
      if (ul === 'boolean' && ur === 'boolean') return { js: op === '^' ? '(' + l.js + ' !== ' + r.js + ')' : '!!(' + l.js + ' ' + op + ' ' + r.js + ')', ty: 'boolean' };
      if (!isIntegral(ul) || !isIntegral(ur)) this.err(n, "bad operand types for binary operator '" + op + "'");
      if (promote(ul, ur) === 'long') this.err(n, 'long bitwise operations are not supported by DDS Live', 'unsupported');
      return { js: '(' + l.js + ' ' + op + ' ' + r.js + ')', ty: 'int' };
    }
    if (op === '<<' || op === '>>' || op === '>>>') {
      if (!isIntegral(ul) || !isIntegral(ur)) this.err(n, "bad operand types for binary operator '" + op + "'");
      if (uprom(ul) === 'long') this.err(n, 'long shifts are not supported by DDS Live', 'unsupported');
      return { js: op === '>>>' ? '((' + l.js + ' >>> ' + r.js + ') | 0)' : '(' + l.js + ' ' + op + ' ' + r.js + ')', ty: 'int' };
    }
    if (!isNum(ul) || !isNum(ur)) this.err(n, "bad operand types for binary operator '" + op + "'");
    return this.arith(op, ul, ur, l.js, r.js, n);
  };

  /* ---------- assignment, ++/-- ---------- */
  C.simple = function (js) { return /^(\$[A-Za-z0-9_]+|this|C\$[A-Za-z0-9_]+)$/.test(js); };
  C.lvalue = function (n) {
    var self = this;
    if (n.k === 'paren') return this.lvalue(n.e);
    if (n.k === 'name') {
      var r = this.nameExpr(n); if (r.ty[0] === '#') this.err(n, 'unexpected type');
      var fd = !this.fn.scope.find(n.id) && null;
      return { ty: r.ty, pre: [], get: r.js, set: function (v) { return '(' + r.js + ' = ' + v + ')'; }, name: true };
    }
    if (n.k === 'field') {
      var o = this.ref(n.o);
      if (o.ty === '#cls') { var fd2 = this.findField(o.cls, n.name); if (!fd2 || !fd2.f.static) this.err(n, 'cannot find symbol: variable ' + n.name); var sj = 'C$' + fd2.cls.name + '.s$' + n.name; return { ty: fd2.f.type, pre: [], get: sj, set: function (v) { return '(' + sj + ' = ' + v + ')'; } }; }
      if (o.ty === '#lib') this.err(n, 'cannot assign a value to final variable ' + n.name);
      if (isArr(o.ty)) this.err(n, 'cannot assign a value to final variable length');
      var cn = baseOf(o.ty), fd3 = this.classes[cn] && this.findField(cn, n.name); if (!fd3) this.err(n, 'cannot find symbol: variable ' + n.name);
      if (fd3.f.static) { var sj2 = 'C$' + fd3.cls.name + '.s$' + n.name; return { ty: fd3.f.type, pre: [], get: sj2, set: function (v) { return '(' + sj2 + ' = ' + v + ')'; } }; }
      var pre = [], oj = o.js; if (!this.simple(oj)) { var t = this.tmp(); pre.push(t + ' = ' + oj); oj = t; }
      return { ty: fd3.f.type, pre: pre, get: oj + '.f$' + n.name, set: function (v) { return '(' + oj + '.f$' + n.name + ' = ' + v + ')'; } };
    }
    if (n.k === 'idx') {
      var a = this.expr(n.a), i = this.expr(n.i); if (!isArr(a.ty)) this.err(n, 'array required, but ' + a.ty + ' found');
      if (!isIntegral(i.ty) || U(i.ty) === 'long') this.err(n.i, 'incompatible types: possible lossy conversion to int');
      return { ty: elemOf(a.ty), idx: { a: a.js, i: i.js }, pre: [], mk: function () { var t1 = self.tmp(), t2 = self.tmp(); return { pre: [t1 + ' = ' + a.js, t2 + ' = $rt.ix(' + t1 + ', ' + i.js + ')'], get: t1 + '[' + t2 + ']', set: function (v) { return '(' + t1 + '[' + t2 + '] = ' + v + ')'; } }; } };
    }
    this.err(n, 'unexpected type: required variable, found value');
  };
  C.assign = function (n) {
    var lv = this.lvalue(n.l), ty = lv.ty, op = n.op;
    if (op === '=') {
      var r = n.r.k === 'arrinit' ? { js: this.arrInit(n.r, ty), ty: ty } : this.expr(n.r, ty);
      var v = this.coerce(r, ty, n.r);
      if (lv.idx) return { js: '$rt.aw(' + lv.idx.a + ', ' + lv.idx.i + ', ' + v + ')', ty: ty };
      var s = lv.set(v); return { js: lv.pre.length ? '(' + lv.pre.join(', ') + ', ' + s + ')' : s, ty: ty };
    }
    if (lv.mk) { var m = lv.mk(); lv = { ty: ty, pre: m.pre, get: m.get, set: m.set }; }
    var r2 = this.expr(n.r), bop = op.slice(0, -1), val, ul = U(ty), ur = U(r2.ty);
    if (bop === '+' && ty === 'String') val = '(' + this.strOf({ js: lv.get, ty: 'String' }) + ' + ' + this.strOf(r2) + ')';
    else {
      if (!isNum(ul) && !(ul === 'boolean' && (bop === '&' || bop === '|' || bop === '^'))) this.err(n, "bad operand types for binary operator '" + bop + "'");
      var res;
      if (ul === 'boolean') res = { js: bop === '^' ? '(' + lv.get + ' !== ' + r2.js + ')' : '!!(' + lv.get + ' ' + bop + ' ' + r2.js + ')', ty: 'boolean' };
      else if (bop === '&' || bop === '|' || bop === '^') { if (promote(ul, ur) === 'long') this.err(n, 'long bitwise operations are not supported by DDS Live', 'unsupported'); res = { js: '(' + lv.get + ' ' + bop + ' ' + r2.js + ')', ty: 'int' }; }
      else if (bop === '<<' || bop === '>>' || bop === '>>>') { if (uprom(ul) === 'long') this.err(n, 'long shifts are not supported by DDS Live', 'unsupported'); res = { js: bop === '>>>' ? '((' + lv.get + ' >>> ' + r2.js + ') | 0)' : '(' + lv.get + ' ' + bop + ' ' + r2.js + ')', ty: 'int' }; }
      else res = this.arith(bop, ul, ur, lv.get, r2.js, n);
      val = ul === 'boolean' ? res.js : this.castPrim(res.js, res.ty, ul);
    }
    var set = lv.set(val); return { js: lv.pre.length ? '(' + lv.pre.join(', ') + ', ' + set + ')' : set, ty: ty };
  };
  C.incdec = function (n, asStmt) {
    var lv = this.lvalue(n.e); if (lv.mk) { var m = lv.mk(); lv = { ty: lv.ty, pre: m.pre, get: m.get, set: m.set }; }
    var u = U(lv.ty); if (!isNum(u)) this.err(n, "bad operand type " + lv.ty + " for unary operator '" + n.op + "'");
    var sg = n.op === '++' ? '+' : '-', mk = function (g) { var base = '(' + g + ' ' + sg + ' 1)'; return u === 'int' ? '(' + base + ' | 0)' : u === 'float' ? 'Math.fround' + base : (u === 'char' || u === 'short' || u === 'byte') ? C.castPrim('(' + base + ')', 'int', u) : base; };
    var pre = lv.pre;
    if (n.k === 'pre' || asStmt) { var s = lv.set(mk(lv.get)); return { js: pre.length ? '(' + pre.join(', ') + ', ' + s + ')' : s, ty: lv.ty }; }
    var t = this.tmp(); var parts = pre.concat([t + ' = ' + lv.get, lv.set(mk(t)), t]); return { js: '(' + parts.join(', ') + ')', ty: lv.ty };
  };

  /* ---------- object creation ---------- */
  C.newObj = function (n, expected) {
    var name = n.type.name, args = this.args(n.args), tys = args.map(function (a) { return a.ty; }), self = this;
    if (this.classes[name]) {
      var ci = this.classes[name];
      if (ci.kind === 'interface' || ci.node.mods.abstract) this.err(n, name + ' is abstract; cannot be instantiated');
      if (ci.isEnum) this.err(n, 'enum classes may not be instantiated');
      var k = this.pickMethod(ci.ctors.map(function (x) { return { name: name, params: x.params, key: x.key }; }), tys, n, 'constructor');
      this.noteCall(k.key);
      var a = args.map(function (x, i) { return self.coerce(x, k.params[i].type, n); }).join(', ');
      return { js: '(\u0001A' + k.key + '\u0002(new C$' + name + '()).' + k.key + '(' + a + '))', ty: name };
    }
    if (EXC.hasOwnProperty(name)) {
      var ek = this.excCtorKey(tys, n, name);
      return { js: '(new $rt.X.' + name + '().' + ek + '(' + args.map(function (x) { return x.js; }).join(', ') + '))', ty: name };
    }
    var t = this.tstr(n.type, expected), b = baseOf(t), ga = genArgs(t);
    switch (b) {
      case 'ArrayList': if (args.length > 1) this.err(n, 'no suitable constructor found for ArrayList'); return { js: 'new $rt.ArrayList(' + JSON.stringify(ga[0]) + (args.length && !isNum(tys[0]) ? ', ' + args[0].js : '') + ')', ty: t };
      case 'HashMap': return { js: 'new $rt.HashMap(' + JSON.stringify(ga[0]) + ', ' + JSON.stringify(ga[1]) + ')', ty: t };
      case 'StringBuilder': return { js: 'new $rt.StringBuilder(' + (args.length && U(tys[0]) !== 'int' ? this.strOf(args[0]) : '') + ')', ty: 'StringBuilder' };
      case 'Random': if (args.length > 1) this.err(n, 'no suitable constructor found for Random'); return { js: 'new $rt.Random(' + (args.length ? args[0].js : '') + ')', ty: 'Random' };
      case 'Object': return { js: 'new $rt.$Obj()', ty: 'Object' };
      case 'String': if (!args.length) return { js: '""', ty: 'String' }; if (tys[0] === 'char[]') return { js: '$rt.S.fromChars(' + args[0].js + ')', ty: 'String' }; return { js: '$rt.s(' + args[0].js + ')', ty: 'String' };
    }
    this.err(n, 'new ' + name + ' is not supported by DDS Live', 'unsupported');
  };

  /* ---------- method calls ---------- */
  C.userCall = function (recvJs, m, args, node, isSuper) {
    var self = this; this.noteCall(m.key);
    var a = args.map(function (x, i) { return self.coerce(x, m.params[i].type, node); }).join(', ');
    var target = m.static ? 'C$' + m.cls + '.' + m.key : (isSuper ? 'super.' + m.key : recvJs + '.' + m.key);
    return { js: '(\u0001A' + m.key + '\u0002' + target + '(' + a + '))', ty: m.ret };
  };
  var OBJ_M = nullp({ toString: { ret: 'String', key: 'toString$', params: [] }, hashCode: { ret: 'int', key: 'hashCode$', params: [] }, equals: { ret: 'boolean', key: 'equals$Object', params: ['Object'] } });
  C.builtinInst = function (recv, name, args, node, cn) {
    var tys = args.map(function (a) { return a.ty; }), js = args.map(function (a) { return a.js; }).join(', ');
    var isE = this.classes[cn] && this.classes[cn].isEnum, isX = this.isExc(cn);
    if (OBJ_M[name] && tys.length === OBJ_M[name].params.length) { this.noteCall(OBJ_M[name].key); return { js: recv + '.' + OBJ_M[name].key + '(' + js + ')', ty: OBJ_M[name].ret }; }
    if (isE) { if (name === 'ordinal' && !tys.length) return { js: recv + '.ordinal$()', ty: 'int' }; if (name === 'name' && !tys.length) return { js: recv + '.name$()', ty: 'String' }; if (name === 'compareTo' && tys.length === 1) return { js: recv + '.compareTo$(' + js + ')', ty: 'int' }; }
    if (isX) { if (name === 'getMessage' && !tys.length) return { js: recv + '.getMessage$()', ty: 'String' }; if (name === 'printStackTrace' && !tys.length) return { js: recv + '.printStackTrace$()', ty: 'void' }; if (name === 'getCause' && !tys.length) return { js: recv + '.getCause$()', ty: 'Throwable' }; }
    this.err(node, 'cannot find symbol: method ' + name + '(' + tys.join(',') + ') in ' + cn);
  };
  C.call = function (n) {
    var f = this.fn, name = n.name, self = this;
    if (!n.o) {
      if (name === 'this' || name === 'super') this.err(n, 'call to ' + name + ' must be the first statement in a constructor');
      var args = this.args(n.args), tys = args.map(function (a) { return a.ty; }), chain = this.outerChain(f.cls.name), cands = [], depth = 0;
      for (var i = 0; i < chain.length; i++) { cands = this.collectMethods(chain[i], name, [], {}); if (cands.length) { depth = i; break; } }
      if (!cands.length) { if (OBJ_M[name] && !f.static) return this.builtinInst('this', name, args, n, f.cls.name); if (!f.static && (this.classes[f.cls.name].isEnum || this.isExc(f.cls.name))) { try { return this.builtinInst('this', name, args, n, f.cls.name); } catch (e) { } } this.err(n, 'cannot find symbol: method ' + name + '(' + tys.join(',') + ')'); }
      var m = this.pickMethod(cands, tys, n, 'method');
      if (!m.static) { if (f.static || depth > 0) this.err(n, 'non-static method ' + name + '(' + m.params.map(function (p) { return p.type; }).join(',') + ') cannot be referenced from a static context'); return this.userCall('this', m, args, n); }
      return this.userCall('', m, args, n);
    }
    if (n.o.k === 'super') {
      var sargs = this.args(n.args), stys = sargs.map(function (a) { return a.ty; }), sc = this.collectMethods(f.cls.superName, name, [], {});
      if (!sc.length) { if (OBJ_M[name]) { this.noteCall(OBJ_M[name].key); return { js: 'super.' + OBJ_M[name].key + '(' + sargs.map(function (a) { return a.js; }).join(', ') + ')', ty: OBJ_M[name].ret }; } this.err(n, 'cannot find symbol: method ' + name); }
      return this.userCall('', this.pickMethod(sc, stys, n, 'method'), sargs, n, true);
    }
    var o = this.ref(n.o), cargs;
    if (o.ty === '#out' || o.ty === '#err') return this.printCall(o.ty === '#err' ? '$rt.err' : '$rt.out', name, this.args(n.args), n);
    if (o.ty === '#cls') {
      cargs = this.args(n.args); var ci = this.classes[o.cls], ctys = cargs.map(function (a) { return a.ty; });
      if (ci.isEnum && name === 'values' && !cargs.length) return { js: 'C$' + o.cls + '.$values.slice()', ty: o.cls + '[]' };
      if (ci.isEnum && name === 'valueOf' && cargs.length === 1) return { js: '$rt.enumValueOf(C$' + o.cls + ', ' + cargs[0].js + ')', ty: o.cls };
      var cs = this.collectMethods(o.cls, name, [], {}).filter(function (x) { return x.static; });
      if (!cs.length) this.err(n, 'cannot find symbol: method ' + name + ' in class ' + o.cls);
      return this.userCall('', this.pickMethod(cs, ctys, n, 'method'), cargs, n);
    }
    if (o.ty === '#lib') return this.libStatic(o.lib, name, this.args(n.args), n);
    cargs = this.args(n.args);
    var t = o.ty, b = baseOf(t);
    if (t === 'null' || PRIMS[t] || t === 'void') this.err(n, (t === 'void' ? "'void'" : t) + ' cannot be dereferenced');
    if (isArr(t)) { if (name === 'clone' && !cargs.length) return { js: '(' + o.js + ').slice()', ty: t }; if (name === 'length') this.err(n, 'cannot find symbol: method length()'); return this.builtinObjOnly(o, name, cargs, n); }
    if (t === 'String') return this.stringCall(o, name, cargs, n);
    if (b === 'StringBuilder' || b === 'ArrayList' || b === 'HashMap' || b === 'Random' || BOX[t]) return this.libInst(o, name, cargs, n);
    if (this.classes[b]) {
      var ctys2 = cargs.map(function (a) { return a.ty; }), cs2 = this.collectMethods(b, name, [], {});
      if (cs2.length) return this.userCall('(' + o.js + ')', this.pickMethod(cs2, ctys2, n, 'method'), cargs, n);
      return this.builtinInst('(' + o.js + ')', name, cargs, n, b);
    }
    if (EXC.hasOwnProperty(b)) return this.builtinInst('(' + o.js + ')', name, cargs, n, b);
    if (b === 'Object') return this.builtinObjOnly(o, name, cargs, n);
    this.err(n, 'cannot find symbol: method ' + name + ' in ' + t);
  };
  C.builtinObjOnly = function (o, name, cargs, n) {
    if (OBJ_M[name] && cargs.length === OBJ_M[name].params.length) { this.noteCall(OBJ_M[name].key); return { js: '$rt.O.' + name + '(' + o.js + (cargs.length ? ', ' + cargs.map(function (a) { return a.js; }).join(', ') : '') + ')', ty: OBJ_M[name].ret }; }
    this.err(n, 'cannot find symbol: method ' + name + ' in ' + o.ty);
  };
})(Compiler.prototype);

/* ========================= LIBRARY ========================= */
(function (C) {
  var J = function (a) { return a.map(function (x) { return x.js; }).join(', '); };
  C.need = function (args, n, node, what) { if (args.length !== n) this.err(node, 'method ' + what + ' cannot be applied to given types; expected ' + n + ' argument(s), found ' + args.length); };
  C.numArg = function (a, node, what) { if (!isNum(a.ty)) this.err(node, 'incompatible types: ' + a.ty + ' cannot be converted to number in ' + what); };
  C.libField = function (lib, name, n) {
    var k = lib + '.' + name;
    switch (k) {
      case 'Integer.MAX_VALUE': return { js: '2147483647', ty: 'int', cst: true };
      case 'Integer.MIN_VALUE': return { js: '(-2147483648)', ty: 'int', cst: true };
      case 'Double.MAX_VALUE': return { js: 'Number.MAX_VALUE', ty: 'double' };
      case 'Double.MIN_VALUE': return { js: '5e-324', ty: 'double' };
      case 'Double.POSITIVE_INFINITY': return { js: 'Infinity', ty: 'double' };
      case 'Double.NEGATIVE_INFINITY': return { js: '(-Infinity)', ty: 'double' };
      case 'Double.NaN': return { js: 'NaN', ty: 'double' };
      case 'Float.MAX_VALUE': return { js: '3.4028234663852886e38', ty: 'float' };
      case 'Math.PI': return { js: 'Math.PI', ty: 'double' };
      case 'Math.E': return { js: 'Math.E', ty: 'double' };
      case 'Boolean.TRUE': return { js: 'true', ty: 'Boolean' };
      case 'Boolean.FALSE': return { js: 'false', ty: 'Boolean' };
      case 'Character.MAX_VALUE': return { js: '65535', ty: 'char', cst: true };
      case 'System.out': return { js: '', ty: '#out' };
      case 'System.err': return { js: '', ty: '#err' };
      case 'Long.MAX_VALUE': case 'Long.MIN_VALUE': this.err(n, 'Long.MAX_VALUE/MIN_VALUE are not supported by DDS Live (64-bit integers are stored as 53-bit numbers)', 'unsupported');
    }
    this.err(n, 'cannot find symbol: variable ' + name + ' in ' + lib);
  };
  C.printCall = function (target, name, args, n) {
    if (name === 'println' || name === 'print') {
      if (args.length > 1 || (name === 'print' && !args.length)) this.err(n, 'no suitable method found for ' + name);
      var a = args.length ? this.strOf(args[0]) : '""';
      if (args.length && args[0].ty === 'char[]') a = '$rt.S.fromChars(' + args[0].js + ')';
      return { js: target + '.' + name + '(' + a + ')', ty: 'void' };
    }
    if (name === 'printf' || name === 'format') { if (!args.length) this.err(n, 'no suitable method found for printf'); return { js: target + '.printf(' + this.strOf(args[0]) + ', [' + args.slice(1).map(function (x) { return this.typed(x); }, this).join(', ') + '])', ty: 'void' }; }
    if (name === 'flush' && !args.length) return { js: '0', ty: 'void' };
    this.err(n, 'cannot find symbol: method ' + name + ' in PrintStream');
  };
  var MATH1 = nullp({ sqrt: 1, sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, exp: 1, log: 1, log10: 1, cbrt: 1, floor: 1, ceil: 1, sinh: 1, cosh: 1, tanh: 1 });
  var DDSA = nullp({ screen: [2, 'void'], fps: [1, 'void'], maxFrames: [1, 'void'], width: [0, 'int'], height: [0, 'int'], clear: [1, 'void'], rect: [5, 'void'], circle: [4, 'void'], line: [6, 'void'], text: [5, 'void'], defineSprite: [3, 'void'], sprite: [4, 'void'], beep: [2, 'void'], present: [0, 'boolean'], running: [0, 'boolean'], frame: [0, 'int'], stop: [0, 'void'], key: [1, 'boolean'], pressed: [1, 'boolean'], hit: [8, 'boolean'], hitCircle: [7, 'boolean'], rand: [1, 'int'], mouseX: [0, 'int'], mouseY: [0, 'int'], mouseDown: [0, 'boolean'], mousePressed: [0, 'boolean'] });
  C.libStatic = function (lib, name, args, n) {
    var self = this, tys = args.map(function (a) { return a.ty; }), js = J(args), k = lib + '.' + name;
    if (EXC.hasOwnProperty(lib)) this.err(n, 'cannot find symbol: method ' + name + ' in ' + lib);
    switch (lib) {
      case 'DDS': {
        this.usesDds = true; var sig = DDSA[name]; if (!sig) this.err(n, 'cannot find symbol: method ' + name + ' in DDS');
        if (args.length !== sig[0]) this.err(n, 'method DDS.' + name + ' cannot be applied to given types; expected ' + sig[0] + ' argument(s), found ' + args.length);
        var parts = args.map(function (a, i) { if (name === 'text' && i === 0) return self.strOf(a); return a.js; });
        if (name === 'present') { this.noteCall('#present'); return { js: '(\u0001A#present\u0002$rt.DDS.present())', ty: 'boolean' }; }
        return { js: '$rt.DDS.' + name + '(' + parts.join(', ') + ')', ty: sig[1] };
      }
      case 'Math': {
        if (MATH1[name]) { this.need(args, 1, n, 'Math.' + name); this.numArg(args[0], n, name); return { js: 'Math.' + name + '(' + js + ')', ty: 'double' }; }
        switch (name) {
          case 'abs': { this.need(args, 1, n, 'Math.abs'); this.numArg(args[0], n, name); var t = uprom(args[0].ty); return { js: t === 'int' ? '$rt.M.absI(' + js + ')' : 'Math.abs(' + js + ')', ty: t }; }
          case 'max': case 'min': { this.need(args, 2, n, 'Math.' + name); this.numArg(args[0], n, name); this.numArg(args[1], n, name); var pt = promote(tys[0], tys[1]); return { js: 'Math.' + name + '(' + js + ')', ty: pt }; }
          case 'pow': case 'atan2': case 'hypot': this.need(args, 2, n, 'Math.' + name); return { js: 'Math.' + name + '(' + js + ')', ty: 'double' };
          case 'round': { this.need(args, 1, n, 'Math.round'); var u = U(tys[0]); return u === 'float' ? { js: '$rt.M.roundF(' + js + ')', ty: 'int' } : { js: '$rt.M.round(' + js + ')', ty: 'long' }; }
          case 'random': this.need(args, 0, n, 'Math.random'); return { js: 'Math.random()', ty: 'double' };
          case 'signum': this.need(args, 1, n, 'Math.signum'); return { js: 'Math.sign(' + js + ')', ty: 'double' };
          case 'toRadians': return { js: '(' + args[0].js + ' / 180 * Math.PI)', ty: 'double' };
          case 'toDegrees': return { js: '(' + args[0].js + ' * 180 / Math.PI)', ty: 'double' };
          case 'floorMod': case 'floorDiv': { this.need(args, 2, n, 'Math.' + name); var p2 = promote(tys[0], tys[1]); return { js: '$rt.M.' + name + '(' + js + ')', ty: p2 }; }
        }
        break;
      }
      case 'Integer': case 'Long': case 'Short': case 'Byte': {
        var prim = BOX[lib];
        switch (name) {
          case 'parseInt': case 'parseLong': this.need(args, 1, n, lib + '.' + name); return { js: '$rt.I.' + (name === 'parseInt' ? 'parseInt' : 'parseLong') + '(' + js + ')', ty: prim };
          case 'valueOf': this.need(args, 1, n, lib + '.valueOf'); return { js: tys[0] === 'String' ? '$rt.I.' + (lib === 'Long' ? 'parseLong' : 'parseInt') + '(' + js + ')' : js, ty: lib };
          case 'toString': this.need(args, 1, n, lib + '.toString'); return { js: '(("" + ' + js + '))', ty: 'String' };
          case 'compare': this.need(args, 2, n, lib + '.compare'); return { js: '$rt.cmp(' + js + ')', ty: 'int' };
          case 'sum': return { js: lib === 'Integer' ? '((' + args[0].js + ' + ' + args[1].js + ') | 0)' : '(' + args[0].js + ' + ' + args[1].js + ')', ty: prim };
          case 'max': case 'min': return { js: 'Math.' + name + '(' + js + ')', ty: prim };
          case 'signum': return { js: 'Math.sign(' + js + ')', ty: 'int' };
          case 'toBinaryString': if (lib !== 'Integer') break; return { js: '((' + js + ') >>> 0).toString(2)', ty: 'String' };
          case 'toHexString': if (lib !== 'Integer') break; return { js: '((' + js + ') >>> 0).toString(16)', ty: 'String' };
        }
        break;
      }
      case 'Double': case 'Float':
        switch (name) {
          case 'parseDouble': case 'parseFloat': return { js: '$rt.D.parseDouble(' + js + ')', ty: lib === 'Float' ? 'float' : 'double' };
          case 'valueOf': return { js: tys[0] === 'String' ? '$rt.D.parseDouble(' + js + ')' : js, ty: lib };
          case 'toString': return { js: lib === 'Float' ? '$rt.fstr(' + js + ')' : '$rt.dstr(' + js + ')', ty: 'String' };
          case 'compare': return { js: '$rt.cmp(' + js + ')', ty: 'int' };
          case 'isNaN': return { js: 'Number.isNaN(' + js + ')', ty: 'boolean' };
          case 'isInfinite': return { js: '(Math.abs(' + js + ') === Infinity)', ty: 'boolean' };
        }
        break;
      case 'Boolean':
        if (name === 'parseBoolean') return { js: '($rt.s(' + js + ').toLowerCase() === "true")', ty: 'boolean' };
        if (name === 'toString') return { js: '(("" + ' + js + '))', ty: 'String' };
        if (name === 'valueOf') return { js: tys[0] === 'String' ? '($rt.s(' + js + ').toLowerCase() === "true")' : js, ty: 'Boolean' };
        break;
      case 'Character':
        switch (name) {
          case 'isDigit': case 'isLetter': case 'isLetterOrDigit': case 'isUpperCase': case 'isLowerCase': case 'isWhitespace': case 'isAlphabetic': return { js: '$rt.Ch.' + name + '(' + js + ')', ty: 'boolean' };
          case 'toUpperCase': case 'toLowerCase': return { js: '$rt.Ch.' + name + '(' + js + ')', ty: U(tys[0]) === 'int' ? 'int' : 'char' };
          case 'getNumericValue': return { js: '$rt.Ch.getNumericValue(' + js + ')', ty: 'int' };
          case 'valueOf': return { js: js, ty: 'Character' };
          case 'toString': return { js: 'String.fromCharCode(' + js + ')', ty: 'String' };
        }
        break;
      case 'String':
        switch (name) {
          case 'valueOf': case 'copyValueOf': this.need(args, 1, n, 'String.valueOf'); return { js: tys[0] === 'char[]' ? '$rt.S.fromChars(' + js + ')' : this.strOf(args[0]), ty: 'String' };
          case 'format': if (!args.length) this.err(n, 'no suitable method found for format'); return { js: '$rt.fmt(' + this.strOf(args[0]) + ', [' + args.slice(1).map(function (x) { return self.typed(x); }).join(', ') + '])', ty: 'String' };
          case 'join': if (args.length < 2) this.err(n, 'no suitable method found for join'); if (args.length === 2 && (isArr(tys[1]) || baseOf(tys[1]) === 'ArrayList')) return { js: '$rt.S.join(' + args[0].js + ', ' + (isArr(tys[1]) ? args[1].js : '(' + args[1].js + ').a') + ')', ty: 'String' }; return { js: '$rt.S.join(' + args[0].js + ', [' + args.slice(1).map(function (x) { return self.strOf(x); }).join(', ') + '])', ty: 'String' };
        }
        break;
      case 'System':
        switch (name) {
          case 'currentTimeMillis': return { js: '$rt.nowMs()', ty: 'long' };
          case 'nanoTime': return { js: '$rt.nowNs()', ty: 'long' };
          case 'exit': return { js: '$rt.exit(' + js + ')', ty: 'void' };
          case 'arraycopy': this.need(args, 5, n, 'System.arraycopy'); return { js: '$rt.arraycopy(' + js + ')', ty: 'void' };
          case 'lineSeparator': return { js: '"\\n"', ty: 'String' };
          case 'gc': return { js: '0', ty: 'void' };
        }
        break;
      case 'Arrays': {
        var et = args.length && isArr(tys[0]) ? elemOf(tys[0]) : null;
        switch (name) {
          case 'fill': if (args.length === 2) return { js: '$rt.Ar.fill(' + js + ')', ty: 'void' }; if (args.length === 4) return { js: '$rt.Ar.fillRange(' + js + ')', ty: 'void' }; break;
          case 'toString': return { js: '$rt.Ar.toString(' + args[0].js + ', ' + JSON.stringify(et || 'Object') + ')', ty: 'String' };
          case 'sort': if (args.length === 1) return { js: '$rt.Ar.sort(' + args[0].js + ', ' + JSON.stringify(et) + ')', ty: 'void' }; break;
          case 'copyOf': return { js: '$rt.Ar.copyOf(' + js + ', ' + defaultVal(et) + ')', ty: tys[0] };
          case 'copyOfRange': return { js: '$rt.Ar.copyOfRange(' + js + ', ' + defaultVal(et) + ')', ty: tys[0] };
          case 'equals': return { js: '$rt.Ar.equals(' + js + ')', ty: 'boolean' };
        }
        break;
      }
      case 'Collections':
        switch (name) {
          case 'sort': if (args.length === 1) return { js: '$rt.Co.sort(' + js + ')', ty: 'void' }; break;
          case 'shuffle': return { js: '$rt.Co.shuffle(' + js + ')', ty: 'void' };
          case 'reverse': return { js: '$rt.Co.reverse(' + js + ')', ty: 'void' };
          case 'swap': return { js: '$rt.Co.swap(' + js + ')', ty: 'void' };
          case 'max': case 'min': return { js: '$rt.Co.' + name + '(' + js + ')', ty: genArgs(tys[0])[0] || 'Object' };
        }
        break;
    }
    this.err(n, 'cannot find symbol: method ' + name + '(' + tys.join(',') + ') in ' + lib + (UNSUP_TYPES[lib] ? '' : ' (not supported by DDS Live)'), 'unsupported');
  };
  C.stringCall = function (o, name, args, n) {
    var r = o.js, self = this, a = args, s = function (i) { return self.strOf(a[i]); };
    var codeToStr = function (i) { return U(a[i].ty) === 'String' || a[i].ty === 'String' ? a[i].js : 'String.fromCharCode(' + a[i].js + ')'; };
    switch (name) {
      case 'length': return { js: '(' + r + ').length', ty: 'int' };
      case 'charAt': return { js: '$rt.S.charAt(' + r + ', ' + a[0].js + ')', ty: 'char' };
      case 'substring': return { js: '$rt.S.substring(' + r + ', ' + J(a) + ')', ty: 'String' };
      case 'indexOf': return { js: '$rt.S.indexOf(' + r + ', ' + codeToStr(0) + (a[1] ? ', ' + a[1].js : '') + ')', ty: 'int' };
      case 'lastIndexOf': return { js: '$rt.S.lastIndexOf(' + r + ', ' + codeToStr(0) + (a[1] ? ', ' + a[1].js : '') + ')', ty: 'int' };
      case 'contains': return { js: '(' + r + ').includes(' + s(0) + ')', ty: 'boolean' };
      case 'equals': return { js: '$rt.S.equals(' + r + ', ' + a[0].js + ')', ty: 'boolean' };
      case 'equalsIgnoreCase': return { js: '$rt.S.eqIC(' + r + ', ' + a[0].js + ')', ty: 'boolean' };
      case 'startsWith': return { js: '(' + r + ').startsWith(' + J(a) + ')', ty: 'boolean' };
      case 'endsWith': return { js: '(' + r + ').endsWith(' + J(a) + ')', ty: 'boolean' };
      case 'toUpperCase': return { js: '(' + r + ').toUpperCase()', ty: 'String' };
      case 'toLowerCase': return { js: '(' + r + ').toLowerCase()', ty: 'String' };
      case 'trim': return { js: '$rt.S.trim(' + r + ')', ty: 'String' };
      case 'strip': return { js: '(' + r + ').trim()', ty: 'String' };
      case 'isEmpty': return { js: '((' + r + ').length === 0)', ty: 'boolean' };
      case 'isBlank': return { js: '((' + r + ').trim().length === 0)', ty: 'boolean' };
      case 'replace': return { js: '(' + r + ').split(' + codeToStr(0) + ').join(' + codeToStr(1) + ')', ty: 'String' };
      case 'replaceAll': return { js: '$rt.S.replaceAll(' + r + ', ' + a[0].js + ', ' + a[1].js + ')', ty: 'String' };
      case 'matches': return { js: '$rt.S.matches(' + r + ', ' + a[0].js + ')', ty: 'boolean' };
      case 'split': return { js: '$rt.S.split(' + r + ', ' + a[0].js + (a[1] ? ', ' + a[1].js : '') + ')', ty: 'String[]' };
      case 'compareTo': return { js: '$rt.S.compareTo(' + r + ', ' + a[0].js + ')', ty: 'int' };
      case 'compareToIgnoreCase': return { js: '$rt.S.compareTo(' + r + '.toLowerCase(), ' + a[0].js + '.toLowerCase())', ty: 'int' };
      case 'concat': return { js: '(' + r + ' + ' + a[0].js + ')', ty: 'String' };
      case 'toCharArray': return { js: '$rt.S.toChars(' + r + ')', ty: 'char[]' };
      case 'repeat': return { js: '$rt.S.repeat(' + r + ', ' + a[0].js + ')', ty: 'String' };
      case 'hashCode': return { js: '$rt.S.hash(' + r + ')', ty: 'int' };
      case 'toString': case 'intern': return { js: r, ty: 'String' };
    }
    this.err(n, 'cannot find symbol: method ' + name + ' in String' + (name === 'chars' || name === 'lines' || name === 'formatted' ? ' (not supported by DDS Live)' : ''), 'unsupported');
  };
  C.libInst = function (o, name, a, n) {
    var t = o.ty, b = baseOf(t), ga = genArgs(t), r = '(' + o.js + ')', self = this, tys = a.map(function (x) { return x.ty; });
    if (b === 'StringBuilder') {
      switch (name) {
        case 'append': this.need(a, 1, n, 'append'); return { js: r + '.append(' + (a[0].ty === 'char[]' ? '$rt.S.fromChars(' + a[0].js + ')' : this.strOf(a[0])) + ')', ty: 'StringBuilder' };
        case 'insert': return { js: r + '.insert(' + a[0].js + ', ' + this.strOf(a[1]) + ')', ty: 'StringBuilder' };
        case 'toString': return { js: r + '.toString()', ty: 'String' };
        case 'length': return { js: r + '.length()', ty: 'int' };
        case 'charAt': return { js: r + '.charAt(' + a[0].js + ')', ty: 'char' };
        case 'reverse': return { js: r + '.reverse()', ty: 'StringBuilder' };
        case 'setLength': return { js: r + '.setLength(' + a[0].js + ')', ty: 'void' };
        case 'deleteCharAt': return { js: r + '.deleteCharAt(' + a[0].js + ')', ty: 'StringBuilder' };
        case 'setCharAt': return { js: r + '.setCharAt(' + J(a) + ')', ty: 'void' };
        case 'indexOf': return { js: r + '.indexOf(' + a[0].js + ')', ty: 'int' };
        case 'isEmpty': return { js: '(' + r + '.length() === 0)', ty: 'boolean' };
        case 'delete': return { js: r + '.del(' + J(a) + ')', ty: 'StringBuilder' };
      }
    } else if (b === 'ArrayList') {
      var E = ga[0] || 'Object';
      switch (name) {
        case 'add': if (a.length === 1) return { js: r + '.add(' + a[0].js + ')', ty: 'boolean' }; if (a.length === 2) return { js: r + '.addAt(' + J(a) + ')', ty: 'void' }; break;
        case 'get': return { js: r + '.get(' + a[0].js + ')', ty: E };
        case 'set': return { js: r + '.set(' + J(a) + ')', ty: E };
        case 'remove': if (a.length === 1 && U(tys[0]) === 'int' && tys[0] !== 'Integer') return { js: r + '.removeAt(' + a[0].js + ')', ty: E }; return { js: r + '.removeObj(' + a[0].js + ')', ty: 'boolean' };
        case 'size': return { js: r + '.size()', ty: 'int' };
        case 'isEmpty': return { js: '(' + r + '.size() === 0)', ty: 'boolean' };
        case 'clear': return { js: r + '.clear()', ty: 'void' };
        case 'contains': return { js: r + '.contains(' + a[0].js + ')', ty: 'boolean' };
        case 'indexOf': return { js: r + '.indexOf(' + a[0].js + ')', ty: 'int' };
        case 'lastIndexOf': return { js: r + '.lastIndexOf(' + a[0].js + ')', ty: 'int' };
        case 'addAll': return { js: r + '.addAll(' + a[0].js + ')', ty: 'boolean' };
        case 'toString': return { js: '$rt.ostr(' + o.js + ')', ty: 'String' };
        case 'equals': return { js: r + '.equals$Object(' + a[0].js + ')', ty: 'boolean' };
      }
    } else if (b === 'HashMap') {
      var K = ga[0] || 'Object', V = ga[1] || 'Object';
      switch (name) {
        case 'put': return { js: r + '.put(' + J(a) + ')', ty: V };
        case 'get': return { js: r + '.get(' + a[0].js + ')', ty: V };
        case 'containsKey': return { js: r + '.containsKey(' + a[0].js + ')', ty: 'boolean' };
        case 'containsValue': return { js: r + '.containsValue(' + a[0].js + ')', ty: 'boolean' };
        case 'getOrDefault': return { js: r + '.getOrDefault(' + J(a) + ')', ty: V };
        case 'remove': return { js: r + '.remove(' + a[0].js + ')', ty: V };
        case 'size': return { js: r + '.size()', ty: 'int' };
        case 'isEmpty': return { js: '(' + r + '.size() === 0)', ty: 'boolean' };
        case 'clear': return { js: r + '.clear()', ty: 'void' };
        case 'keySet': case 'values': case 'entrySet': case 'forEach': this.err(n, 'HashMap.' + name + '() (iteration) is not supported by DDS Live', 'unsupported');
      }
    } else if (b === 'Random') {
      switch (name) {
        case 'nextInt': return { js: r + '.nextInt(' + J(a) + ')', ty: 'int' };
        case 'nextDouble': return { js: r + '.nextDouble()', ty: 'double' };
        case 'nextBoolean': return { js: r + '.nextBoolean()', ty: 'boolean' };
        case 'nextFloat': return { js: r + '.nextFloat()', ty: 'float' };
        case 'nextGaussian': return { js: r + '.nextGaussian()', ty: 'double' };
        case 'setSeed': return { js: r + '.setSeed(' + a[0].js + ')', ty: 'void' };
        case 'nextLong': this.err(n, 'Random.nextLong() is not supported by DDS Live', 'unsupported');
      }
    } else if (BOX[t]) {
      var p = BOX[t];
      switch (name) {
        case 'intValue': return { js: this.castPrim(o.js, p, 'int'), ty: 'int' };
        case 'longValue': return { js: this.castPrim(o.js, p, 'long'), ty: 'long' };
        case 'doubleValue': return { js: o.js, ty: 'double' };
        case 'floatValue': return { js: 'Math.fround(' + o.js + ')', ty: 'float' };
        case 'booleanValue': case 'charValue': return { js: o.js, ty: p };
        case 'equals': return { js: '(' + o.js + ' === ' + a[0].js + ')', ty: 'boolean' };
        case 'compareTo': return { js: '$rt.cmp(' + o.js + ', ' + a[0].js + ')', ty: 'int' };
        case 'toString': return { js: this.strOf(o), ty: 'String' };
      }
    }
    this.err(n, 'cannot find symbol: method ' + name + '(' + tys.join(',') + ') in ' + t, 'unsupported');
  };
})(Compiler.prototype);

/* ========================= PUBLIC COMPILE ========================= */
function compileJava(src) {
  var ast;
  try { ast = parseJava(src); }
  catch (e) { if (e.isDiag) return { ok: false, diags: [{ line: e.line, msg: e.message, kind: e.kind }], usesDds: false }; throw e; }
  var c = new Compiler(ast);
  try { return c.run(); } catch (e) { if (e.isDiag) return { ok: false, diags: [{ line: e.line, msg: e.message, kind: e.kind }], usesDds: c.usesDds }; throw e; }
}

/* ========================= RUNTIME (self-contained: it is also stringified into the Worker) ========================= */
function __ddsRuntime(host, opts) {
  'use strict';
  opts = opts || {};
  var $rt = {}, X = {}; $rt.X = X;
  var idc = 1;
  function jname(o) { var c = o.constructor; if (Object.prototype.hasOwnProperty.call(c, '$jn')) return c.$jn; var n = c.name || 'Object'; return n.indexOf('C$') === 0 ? n.slice(2) : n; }
  // ES classes are needed so user classes can `extends` these
  class Obj { toString$() { return jname(this) + '@' + (this.hashCode$() >>> 0).toString(16); } equals$Object(o) { return this === o; } hashCode$() { if (!this.$h) this.$h = (Math.imul(idc++, 0x9E3779B1) >>> 1) | 0; return this.$h; } $c$() { return this; } }
  class Enum extends Obj { constructor(n, o) { super(); this.$n = n; this.$o = o; } name$() { return this.$n; } ordinal$() { return this.$o; } toString$() { return this.$n; } compareTo$(o) { return this.$o - o.$o; } }
  $rt.$Obj = Obj; $rt.$Enum = Enum;
  class Throwable extends Obj {
    constructor() { super(); this.msg = null; this.cause = null; }
    $c$() { return this; } $c$String(m) { this.msg = m; return this; } $c$String_Throwable(m, c) { this.msg = m; this.cause = c; return this; } $c$Throwable(c) { this.cause = c; this.msg = c === null ? null : c.toString$(); return this; }
    getMessage$() { return this.msg; } getCause$() { return this.cause; }
    toString$() { var m = this.getMessage$(); return jname(this) + (m !== null ? ': ' + m : ''); }
    printStackTrace$() { $rt.err.println(this.toString$()); }
  }
  X.Throwable = Throwable; Throwable.$jn = 'java.lang.Throwable';
  var EX = { Exception: ['Throwable', 'java.lang'], Error: ['Throwable', 'java.lang'], RuntimeException: ['Exception', 'java.lang'], IllegalArgumentException: ['RuntimeException', 'java.lang'], IllegalStateException: ['RuntimeException', 'java.lang'], ArithmeticException: ['RuntimeException', 'java.lang'], IndexOutOfBoundsException: ['RuntimeException', 'java.lang'], ArrayIndexOutOfBoundsException: ['IndexOutOfBoundsException', 'java.lang'], StringIndexOutOfBoundsException: ['IndexOutOfBoundsException', 'java.lang'], NullPointerException: ['RuntimeException', 'java.lang'], NumberFormatException: ['IllegalArgumentException', 'java.lang'], UnsupportedOperationException: ['RuntimeException', 'java.lang'], ClassCastException: ['RuntimeException', 'java.lang'], NegativeArraySizeException: ['RuntimeException', 'java.lang'], ConcurrentModificationException: ['RuntimeException', 'java.util'], StackOverflowError: ['Error', 'java.lang'], OutOfMemoryError: ['Error', 'java.lang'], InterruptedException: ['Exception', 'java.lang'], IOException: ['Exception', 'java.io'] };
  Object.keys(EX).forEach(function (n) { var p = EX[n]; var C = ({ [n]: class extends X[p[0]] { } })[n]; C.$jn = p[1] + '.' + n; X[n] = C; });
  function thr(cls, msg) { var e = new X[cls](); if (msg !== undefined) e.msg = msg; return e; }
  function $Exit(code) { this.code = code; } function $Stop() { }
  $rt.$Exit = $Exit; $rt.$Stop = $Stop;
  $rt.wrap = function (e) {
    if (e instanceof Throwable || e instanceof $Exit || e instanceof $Stop) return e;
    if (e instanceof RangeError && /call stack/i.test(e.message)) return thr('StackOverflowError');
    if (e instanceof TypeError && /null|undefined/.test(e.message)) return thr('NullPointerException');
    return e;
  };

  /* ----- numbers ----- */
  $rt.idiv = function (a, b) { if (b === 0) throw thr('ArithmeticException', '/ by zero'); return (a / b) | 0; };
  $rt.imod = function (a, b) { if (b === 0) throw thr('ArithmeticException', '/ by zero'); return (a % b) | 0; };
  $rt.ldiv = function (a, b) { if (b === 0) throw thr('ArithmeticException', '/ by zero'); return Math.trunc(a / b) + 0; };
  $rt.lmod = function (a, b) { if (b === 0) throw thr('ArithmeticException', '/ by zero'); return (a % b) + 0; };
  $rt.d2i = function (x) { if (x !== x) return 0; if (x >= 2147483647) return 2147483647; if (x <= -2147483648) return -2147483648; return Math.trunc(x) | 0; };
  $rt.l2i = function (x) { return x | 0; };
  $rt.d2l = function (x) { if (x !== x) return 0; if (x >= 9223372036854775807) return 9223372036854775807; if (x <= -9223372036854775808) return -9223372036854775808; return Math.trunc(x) + 0; };
  $rt.cmp = function (a, b) { return a < b ? -1 : a > b ? 1 : 0; };
  /* Double.toString / Float.toString */
  function jfmt(digits, exp10, neg) {                      // digits "12345", value = 0.d1d2d3.. * 10^exp10 -> d1.d2d3 * 10^(exp10-1)
    var e = exp10 - 1, s;
    if (e >= -3 && e < 7) {
      if (e >= 0) { var ip = digits.slice(0, e + 1); while (ip.length < e + 1) ip += '0'; var fp = digits.slice(e + 1) || '0'; s = ip + '.' + fp; }
      else s = '0.' + '0'.repeat(-e - 1) + digits;
    } else s = digits[0] + '.' + (digits.slice(1) || '0') + 'E' + e;
    return (neg ? '-' : '') + s;
  }
  function shortestDigits(x) {                              // x > 0 finite -> {digits, exp10}
    var t = x.toExponential(), m = /^(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(t);
    if (!m[2]) { var t2 = x.toExponential(1); if (parseFloat(t2) === x) { m = /^(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(t2); } }   // Java: with a 1-digit shortest form, pick the closest 2-digit decimal (4.9E-324)
    var d = m[1] + (m[2] || ''); d = d.replace(/0+$/, '') || '0';
    return { digits: d, exp10: parseInt(m[3], 10) + 1 };
  }
  $rt.dstr = function (x) {
    if (x === null) return 'null'; if (x !== x) return 'NaN'; if (x === Infinity) return 'Infinity'; if (x === -Infinity) return '-Infinity';
    if (x === 0) return (1 / x < 0) ? '-0.0' : '0.0';
    var neg = x < 0, a = Math.abs(x), sd = shortestDigits(a); return jfmt(sd.digits, sd.exp10, neg);
  };
  $rt.fstr = function (x) {
    if (x === null) return 'null'; if (x !== x) return 'NaN'; if (x === Infinity) return 'Infinity'; if (x === -Infinity) return '-Infinity';
    if (x === 0) return (1 / x < 0) ? '-0.0' : '0.0';
    var neg = x < 0, a = Math.abs(x), p, t;
    for (p = 1; p <= 9; p++) { t = a.toExponential(p - 1); if (Math.fround(parseFloat(t)) === a) break; }
    if (p === 1) { var t2 = a.toExponential(1); if (Math.fround(parseFloat(t2)) === a) t = t2; }
    var m = /^(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(t), d = (m[1] + (m[2] || '')).replace(/0+$/, '') || '0';
    return jfmt(d, parseInt(m[3], 10) + 1, neg);
  };
  $rt.s = function (x) { return x === null || x === undefined ? 'null' : String(x); };
  $rt.chs = function (c) { return c === null ? 'null' : String.fromCharCode(c); };
  function fmtVal(v, t) {
    if (v === null || v === undefined) return 'null';
    switch (t) { case 'double': case 'Double': return $rt.dstr(v); case 'float': case 'Float': return $rt.fstr(v); case 'char': case 'Character': return String.fromCharCode(v); case 'String': return String(v); }
    return $rt.ostr(v);
  }
  $rt.ostr = function (o) {
    if (o === null || o === undefined) return 'null'; if (typeof o === 'string') return o; if (typeof o === 'number' || typeof o === 'boolean') return String(o);
    if (Array.isArray(o)) { return '[' + (typeof o[0] === 'number' ? 'I' : 'Ljava.lang.Object;') + '@' + ((o.$h = o.$h || ((Math.imul(idc++, 0x9E3779B1) >>> 1) | 0)) >>> 0).toString(16); }
    if (o.toString$) return o.toString$(); return String(o);
  };
  function Typed(v, t) { this.v = v; this.t = t; } $rt.T = function (v, t) { return new Typed(v, t); };
  $rt.O = { toString: function (o) { return $rt.ostr(o); }, equals: function (a, b) { if (a === null) throw thr('NullPointerException'); return a === b || (a.equals$Object ? a.equals$Object(b) : false); }, hashCode: function (o) { if (o === null) throw thr('NullPointerException'); return o.hashCode$ ? o.hashCode$() : 0; } };
  $rt.eq = function (a, b) { return a === b || (a !== null && typeof a === 'object' && a.equals$Object ? a.equals$Object(b) : false); };

  /* ----- printf / String.format ----- */
  function roundHalfUp(digits, e, prec) {                   // value = 0.digits * 10^e ; HALF_UP on the shortest decimal digits (as java.util.Formatter does)
    var ip, fp;
    if (e <= 0) { ip = '0'; fp = '0'.repeat(-e) + digits; } else { ip = digits.slice(0, e); while (ip.length < e) ip += '0'; fp = digits.slice(e); }
    var up = fp.length > prec && fp.charCodeAt(prec) >= 53;
    fp = fp.slice(0, prec); while (fp.length < prec) fp += '0';
    var all = ip + fp;
    if (up) { var arr = all.split(''), k = arr.length - 1; while (k >= 0) { if (arr[k] === '9') { arr[k] = '0'; k--; } else { arr[k] = String.fromCharCode(arr[k].charCodeAt(0) + 1); break; } } if (k < 0) arr.unshift('1'); all = arr.join(''); }
    var il = all.length - prec; ip = all.slice(0, il).replace(/^0+(?=\d)/, ''); if (!ip) ip = '0';
    return { i: ip, f: all.slice(il) };
  }
  function fixed(x, prec) {
    if (x !== x) return 'NaN'; if (x === Infinity) return 'Infinity'; if (x === -Infinity) return '-Infinity';
    var neg = x < 0 || (x === 0 && 1 / x < 0), a = Math.abs(x), r;
    if (a === 0) r = { i: '0', f: '0'.repeat(prec) }; else { var sd = shortestDigits(a); r = roundHalfUp(sd.digits, sd.exp10, prec); }
    return (neg ? '-' : '') + r.i + (prec ? '.' + r.f : '');
  }
  function group(s) { var m = /^(-?)(\d+)(.*)$/.exec(s); return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + m[3]; }
  $rt.fmt = function (f, args) {
    var ai = 0;
    return f.replace(/%([-#+ 0,(]*)(\d+)?(?:\.(\d+))?([a-zA-Z%])/g, function (m, flags, width, prec, conv) {
      if (conv === 'n') return '\n'; if (conv === '%') return '%';
      if (ai >= args.length) throw thr('IllegalArgumentException', "Format specifier '" + m + "'");
      var a = args[ai++], t = null; if (a instanceof Typed) { t = a.t; a = a.v; }
      var s;
      switch (conv) {
        case 'd': if (typeof a !== 'number' && a !== null) throw thr('IllegalArgumentException', 'd != ' + typeof a); if (t) throw thr('IllegalArgumentException', 'd != java.lang.' + (t === 'd' ? 'Double' : t === 'f' ? 'Float' : 'Character')); s = a === null ? 'null' : String(a); if (flags.indexOf(',') >= 0) s = group(s); if (flags.indexOf('+') >= 0 && a >= 0) s = '+' + s; else if (flags.indexOf(' ') >= 0 && a >= 0) s = ' ' + s; break;
        case 'f': if (a !== null && (typeof a !== 'number' || t === 'c')) throw thr('IllegalArgumentException', 'f != argument'); if (a !== null && t === null && Number.isInteger(a) && !opts.lenientFormat) throw thr('IllegalArgumentException', 'f != java.lang.Integer'); s = a === null ? 'null' : fixed(a, prec === undefined ? 6 : parseInt(prec, 10)); if (flags.indexOf(',') >= 0) s = group(s); if (flags.indexOf('+') >= 0 && a >= 0) s = '+' + s; else if (flags.indexOf(' ') >= 0 && a >= 0) s = ' ' + s; break;
        case 's': case 'S': s = t === 'd' ? $rt.dstr(a) : t === 'f' ? $rt.fstr(a) : t === 'c' ? String.fromCharCode(a) : $rt.ostr(a); if (prec !== undefined) s = s.slice(0, parseInt(prec, 10)); if (conv === 'S') s = s.toUpperCase(); break;
        case 'c': s = a === null ? 'null' : String.fromCharCode(a); break;
        case 'b': case 'B': s = a === null ? 'false' : (typeof a === 'boolean' ? String(a) : 'true'); break;
        case 'x': case 'X': s = (a >>> 0).toString(16); if (a < 0 && false) s = s; if (conv === 'X') s = s.toUpperCase(); break;
        case 'o': s = (a >>> 0).toString(8); break;
        default: throw thr('IllegalArgumentException', "Conversion = '" + conv + "' is not supported by DDS Live");
      }
      if (width) { var w = parseInt(width, 10); if (s.length < w) { if (flags.indexOf('-') >= 0) s = s + ' '.repeat(w - s.length); else if (flags.indexOf('0') >= 0 && (conv === 'd' || conv === 'f' || conv === 'x' || conv === 'X')) { var sign = /^[+-]/.test(s) ? s[0] : ''; s = sign + '0'.repeat(w - s.length) + s.slice(sign.length); } else s = ' '.repeat(w - s.length) + s; } }
      return s;
    });
  };

  /* ----- arrays ----- */
  function nul(a) { if (a === null || a === undefined) throw thr('NullPointerException'); }
  $rt.ix = function (a, i) { nul(a); if (i < 0 || i >= a.length) throw thr('ArrayIndexOutOfBoundsException', 'Index ' + i + ' out of bounds for length ' + a.length); return i; };
  $rt.ar = function (a, i) { nul(a); if (i < 0 || i >= a.length) throw thr('ArrayIndexOutOfBoundsException', 'Index ' + i + ' out of bounds for length ' + a.length); return a[i]; };
  $rt.aw = function (a, i, v) { nul(a); if (i < 0 || i >= a.length) throw thr('ArrayIndexOutOfBoundsException', 'Index ' + i + ' out of bounds for length ' + a.length); a[i] = v; return v; };
  $rt.na = function (dims, def) {
    for (var k = 0; k < dims.length; k++) if (dims[k] < 0) throw thr('NegativeArraySizeException', String(dims[k]));
    function mk(d) { var n = dims[d], arr = new Array(n); if (d === dims.length - 1) { for (var i = 0; i < n; i++) arr[i] = def; } else for (var j = 0; j < n; j++) arr[j] = mk(d + 1); return arr; }
    return mk(0);
  };
  $rt.cast = function (o, C, name) { if (o === null || o instanceof C) return o; throw thr('ClassCastException', 'class ' + jname(o) + ' cannot be cast to class ' + name); };
  function boxName(o) { return typeof o === 'string' ? 'java.lang.String' : typeof o === 'number' ? 'java.lang.Integer' : typeof o === 'boolean' ? 'java.lang.Boolean' : jname(o); }
  $rt.castS = function (o) { if (o === null || typeof o === 'string') return o; throw thr('ClassCastException', 'class ' + boxName(o) + ' cannot be cast to class java.lang.String'); };
  $rt.castB = function (o, n) { if (o === null) return o; var ok = n === 'Boolean' ? typeof o === 'boolean' : typeof o === 'number'; if (ok) return o; throw thr('ClassCastException', 'class ' + boxName(o) + ' cannot be cast to class java.lang.' + n); };
  $rt.enumValueOf = function (C, s) { for (var i = 0; i < C.$values.length; i++) if (C.$values[i].$n === s) return C.$values[i]; throw thr('IllegalArgumentException', 'No enum constant ' + C.name.replace(/^C\$/, '') + '.' + s); };
  $rt.arraycopy = function (src, sp, dst, dp, len) {
    nul(src); nul(dst);
    if (sp < 0 || dp < 0 || len < 0 || sp + len > src.length || dp + len > dst.length) throw thr('ArrayIndexOutOfBoundsException', 'arraycopy: last source index ' + (sp + len) + ' out of bounds for length ' + src.length);
    var tmp = src.slice(sp, sp + len); for (var i = 0; i < len; i++) dst[dp + i] = tmp[i];
  };
  $rt.nowMs = function () { return Date.now(); };
  $rt.nowNs = function () { return Math.floor((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 1e6); };

  /* ----- output ----- */
  var obuf = '', ebuf = '';
  function flush() { if (obuf) { host.out(obuf); obuf = ''; } if (ebuf) { host.err(ebuf); ebuf = ''; } }
  $rt.flush = flush;
  $rt.out = { print: function (s) { obuf += s; if (obuf.length > 4096) flush(); }, println: function (s) { obuf += s + '\n'; if (obuf.length > 4096) flush(); }, printf: function (f, a) { obuf += $rt.fmt(f, a); } };
  $rt.err = { print: function (s) { ebuf += s; }, println: function (s) { ebuf += s + '\n'; }, printf: function (f, a) { ebuf += $rt.fmt(f, a); } };
  $rt.exit = function (c) { flush(); throw new $Exit(c); };

  /* ----- String helpers ----- */
  var S = $rt.S = {
    charAt: function (s, i) { nul(s); if (i < 0 || i >= s.length) throw thr('StringIndexOutOfBoundsException', 'Index ' + i + ' out of bounds for length ' + s.length); return s.charCodeAt(i); },
    substring: function (s, a, b) { nul(s); if (b === undefined) b = s.length; if (a < 0 || b > s.length || a > b) throw thr('StringIndexOutOfBoundsException', 'Range [' + a + ', ' + b + ') out of bounds for length ' + s.length); return s.substring(a, b); },
    indexOf: function (s, x, from) { nul(s); return s.indexOf(x, from === undefined ? 0 : Math.max(0, from)); },
    lastIndexOf: function (s, x, from) { nul(s); return from === undefined ? s.lastIndexOf(x) : (from < 0 ? -1 : s.lastIndexOf(x, from)); },
    equals: function (a, b) { nul(a); return a === b; },
    eqIC: function (a, b) { nul(a); return b !== null && a.toLowerCase() === b.toLowerCase(); },
    trim: function (s) { nul(s); return s.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, ''); },
    replaceAll: function (s, re, rep) { nul(s); return s.replace(new RegExp(re, 'g'), rep); },
    matches: function (s, re) { nul(s); return new RegExp('^(?:' + re + ')$').test(s); },
    split: function (s, re, limit) { nul(s); var r = s.split(new RegExp(re)); if (limit === undefined || limit === 0) { while (r.length > 1 && r[r.length - 1] === '') r.pop(); if (r.length === 1 && r[0] === '' && s !== '') r = []; } else if (limit > 0 && r.length > limit) { var re2 = new RegExp(re, 'g'), parts = [], last = 0, m; while (parts.length < limit - 1 && (m = re2.exec(s))) { if (m[0] === '') { re2.lastIndex++; continue; } parts.push(s.slice(last, m.index)); last = m.index + m[0].length; } parts.push(s.slice(last)); r = parts; } return r; },
    compareTo: function (a, b) { nul(a); nul(b); var n = Math.min(a.length, b.length); for (var i = 0; i < n; i++) { var d = a.charCodeAt(i) - b.charCodeAt(i); if (d) return d; } return a.length - b.length; },
    toChars: function (s) { nul(s); var r = new Array(s.length); for (var i = 0; i < s.length; i++) r[i] = s.charCodeAt(i); return r; },
    fromChars: function (a) { nul(a); var r = ''; for (var i = 0; i < a.length; i++) r += String.fromCharCode(a[i]); return r; },
    repeat: function (s, n) { nul(s); if (n < 0) throw thr('IllegalArgumentException', 'count is negative: ' + n); return s.repeat(n); },
    hash: function (s) { nul(s); var h = 0; for (var i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0; return h; },
    join: function (sep, arr) { return arr.map(function (x) { return x === null ? 'null' : String(x); }).join(sep); }
  };
  $rt.M = {
    absI: function (x) { return x < 0 ? (-x | 0) : x; },
    round: function (x) { if (x !== x) return 0; return $rt.d2l(Math.round(x)); },
    roundF: function (x) { if (x !== x) return 0; return $rt.d2i(Math.round(x)); },
    floorMod: function (a, b) { if (b === 0) throw thr('ArithmeticException', '/ by zero'); return (((a % b) + b) % b) + 0; },
    floorDiv: function (a, b) { if (b === 0) throw thr('ArithmeticException', '/ by zero'); return Math.floor(a / b) + 0; }
  };
  $rt.I = {
    parseInt: function (s) { if (s === null) throw thr('NumberFormatException', 'Cannot parse null string: null'); if (!/^[+-]?\d+$/.test(s)) throw thr('NumberFormatException', 'For input string: "' + s + '"'); var v = Number(s); if (v > 2147483647 || v < -2147483648) throw thr('NumberFormatException', 'For input string: "' + s + '"' + (s.length > 0 ? ' under radix 10' : '')); return v; },
    parseLong: function (s) { if (s === null) throw thr('NumberFormatException', 'Cannot parse null string: null'); if (!/^[+-]?\d+$/.test(s)) throw thr('NumberFormatException', 'For input string: "' + s + '"'); var v = Number(s); if (!Number.isSafeInteger(v)) throw thr('NumberFormatException', 'long value beyond 2^53 is not supported by DDS Live: "' + s + '"'); return v; }
  };
  $rt.D = { parseDouble: function (s) { if (s === null) throw thr('NullPointerException'); var t = s.trim(); if (t === '') throw thr('NumberFormatException', 'empty String'); if (!/^[+-]?(NaN|Infinity|((\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)[fFdD]?)$/.test(t)) throw thr('NumberFormatException', 'For input string: "' + s + '"'); return parseFloat(t.replace(/[fFdD]$/, '')); } };
  $rt.Ch = {
    isDigit: function (c) { return c >= 48 && c <= 57; }, isLetter: function (c) { return /\p{L}/u.test(String.fromCharCode(c)); }, isLetterOrDigit: function (c) { return /[\p{L}\p{Nd}]/u.test(String.fromCharCode(c)); },
    isUpperCase: function (c) { return /\p{Lu}/u.test(String.fromCharCode(c)); }, isLowerCase: function (c) { return /\p{Ll}/u.test(String.fromCharCode(c)); }, isAlphabetic: function (c) { return /\p{L}/u.test(String.fromCharCode(c)); },
    isWhitespace: function (c) { return c === 32 || (c >= 9 && c <= 13) || (c >= 28 && c <= 31) || (c > 127 && c !== 160 && c !== 8199 && c !== 8239 && /\s/.test(String.fromCharCode(c))); },
    toUpperCase: function (c) { var u = String.fromCharCode(c).toUpperCase(); return u.length === 1 ? u.charCodeAt(0) : c; }, toLowerCase: function (c) { var u = String.fromCharCode(c).toLowerCase(); return u.length === 1 ? u.charCodeAt(0) : c; },
    getNumericValue: function (c) { if (c >= 48 && c <= 57) return c - 48; if (c >= 97 && c <= 122) return c - 87; if (c >= 65 && c <= 90) return c - 55; return -1; }
  };
  function cmpFor(et) { return (et === 'String') ? function (a, b) { return S.compareTo(a, b); } : function (a, b) { return a < b ? -1 : a > b ? 1 : 0; }; }
  $rt.Ar = {
    fill: function (a, v) { nul(a); for (var i = 0; i < a.length; i++) a[i] = v; },
    fillRange: function (a, f, t, v) { nul(a); if (f > t) throw thr('IllegalArgumentException', 'fromIndex(' + f + ') > toIndex(' + t + ')'); if (f < 0 || t > a.length) throw thr('ArrayIndexOutOfBoundsException', 'Array index out of range: ' + (f < 0 ? f : t)); for (var i = f; i < t; i++) a[i] = v; },
    toString: function (a, et) { if (a === null) return 'null'; return '[' + a.map(function (v) { return fmtVal(v, et); }).join(', ') + ']'; },
    sort: function (a, et) { nul(a); if (et !== 'String' && et !== 'int' && et !== 'long' && et !== 'double' && et !== 'float' && et !== 'char' && et !== 'short' && et !== 'byte' && et !== 'Integer' && et !== 'Double') throw thr('UnsupportedOperationException', 'Arrays.sort of ' + et + ' needs Comparable (not supported by DDS Live)'); a.sort(cmpFor(et)); },
    copyOf: function (a, n, def) { nul(a); if (n < 0) throw thr('NegativeArraySizeException', String(n)); var r = a.slice(0, n); while (r.length < n) r.push(def); return r; },
    copyOfRange: function (a, f, t, def) { nul(a); if (f > t) throw thr('IllegalArgumentException', f + ' > ' + t); if (f < 0 || f > a.length) throw thr('ArrayIndexOutOfBoundsException', 'Array index out of range: ' + f); var r = a.slice(f, t); while (r.length < t - f) r.push(def); return r; },
    equals: function (a, b) { if (a === b) return true; if (a === null || b === null || a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (!$rt.eq(a[i], b[i])) return false; return true; }
  };
  /* ----- collections ----- */
  function ArrayList(et, init) { this.a = init && init.a ? init.a.slice() : []; this.et = et; }
  ArrayList.prototype = Object.create(Obj.prototype); ArrayList.prototype.constructor = ArrayList; ArrayList.$jn = 'java.util.ArrayList';
  var AL = ArrayList.prototype;
  function bnd(i, n) { if (i < 0 || i >= n) throw thr('IndexOutOfBoundsException', 'Index ' + i + ' out of bounds for length ' + n); }
  AL.add = function (e) { this.a.push(e); return true; }; AL.addAt = function (i, e) { if (i < 0 || i > this.a.length) throw thr('IndexOutOfBoundsException', 'Index: ' + i + ', Size: ' + this.a.length); this.a.splice(i, 0, e); };
  AL.get = function (i) { bnd(i, this.a.length); return this.a[i]; }; AL.set = function (i, e) { bnd(i, this.a.length); var o = this.a[i]; this.a[i] = e; return o; };
  AL.removeAt = function (i) { bnd(i, this.a.length); return this.a.splice(i, 1)[0]; };
  AL.indexOf = function (o) { for (var i = 0; i < this.a.length; i++) if ($rt.eq(o, this.a[i])) return i; return -1; };
  AL.lastIndexOf = function (o) { for (var i = this.a.length - 1; i >= 0; i--) if ($rt.eq(o, this.a[i])) return i; return -1; };
  AL.removeObj = function (o) { var i = this.indexOf(o); if (i < 0) return false; this.a.splice(i, 1); return true; };
  AL.contains = function (o) { return this.indexOf(o) >= 0; }; AL.size = function () { return this.a.length; }; AL.clear = function () { this.a.length = 0; };
  AL.addAll = function (l) { nul(l); var c = l.a.slice(); for (var i = 0; i < c.length; i++) this.a.push(c[i]); return c.length > 0; };
  AL.toString$ = function () { var et = this.et; return '[' + this.a.map(function (v) { return fmtVal(v, et); }).join(', ') + ']'; };
  AL.equals$Object = function (o) { if (!(o instanceof ArrayList) || o.a.length !== this.a.length) return false; for (var i = 0; i < this.a.length; i++) if (!$rt.eq(this.a[i], o.a[i])) return false; return true; };
  $rt.ArrayList = ArrayList;
  function HashMap(kt, vt) { this.m = new Map(); this.kt = kt; this.vt = vt; }
  HashMap.prototype = Object.create(Obj.prototype); HashMap.prototype.constructor = HashMap; HashMap.$jn = 'java.util.HashMap';
  var HM = HashMap.prototype;
  HM.put = function (k, v) { var o = this.m.has(k) ? this.m.get(k) : null; this.m.set(k, v); return o; };
  HM.get = function (k) { return this.m.has(k) ? this.m.get(k) : null; }; HM.containsKey = function (k) { return this.m.has(k); };
  HM.containsValue = function (v) { var f = false; this.m.forEach(function (x) { if ($rt.eq(v, x)) f = true; }); return f; };
  HM.getOrDefault = function (k, d) { return this.m.has(k) ? this.m.get(k) : d; }; HM.remove = function (k) { var o = this.m.has(k) ? this.m.get(k) : null; this.m.delete(k); return o; };
  HM.size = function () { return this.m.size; }; HM.clear = function () { this.m.clear(); };
  HM.toString$ = function () { var s = [], kt = this.kt, vt = this.vt; this.m.forEach(function (v, k) { s.push(fmtVal(k, kt) + '=' + fmtVal(v, vt)); }); return '{' + s.join(', ') + '}'; };
  $rt.HashMap = HashMap;
  function StringBuilder(init) { this.s = init === undefined ? '' : init; }
  StringBuilder.prototype = Object.create(Obj.prototype); StringBuilder.prototype.constructor = StringBuilder; StringBuilder.$jn = 'java.lang.StringBuilder';
  var SB = StringBuilder.prototype;
  SB.append = function (x) { this.s += x; return this; }; SB.toString = SB.toString$ = function () { return this.s; }; SB.length = function () { return this.s.length; };
  SB.charAt = function (i) { if (i < 0 || i >= this.s.length) throw thr('StringIndexOutOfBoundsException', 'index ' + i + ',length ' + this.s.length); return this.s.charCodeAt(i); };
  SB.insert = function (i, x) { if (i < 0 || i > this.s.length) throw thr('StringIndexOutOfBoundsException', 'offset ' + i + ', length ' + this.s.length); this.s = this.s.slice(0, i) + x + this.s.slice(i); return this; };
  SB.reverse = function () { this.s = this.s.split('').reverse().join(''); return this; };
  SB.setLength = function (n) { if (n < 0) throw thr('StringIndexOutOfBoundsException', String(n)); this.s = n <= this.s.length ? this.s.slice(0, n) : this.s + '\0'.repeat(n - this.s.length); };
  SB.deleteCharAt = function (i) { if (i < 0 || i >= this.s.length) throw thr('StringIndexOutOfBoundsException', 'index ' + i + ',length ' + this.s.length); this.s = this.s.slice(0, i) + this.s.slice(i + 1); return this; };
  SB.setCharAt = function (i, c) { if (i < 0 || i >= this.s.length) throw thr('StringIndexOutOfBoundsException', 'index ' + i + ',length ' + this.s.length); this.s = this.s.slice(0, i) + String.fromCharCode(c) + this.s.slice(i + 1); };
  SB.indexOf = function (x) { return this.s.indexOf(x); }; SB.del = function (a, b) { if (b > this.s.length) b = this.s.length; if (a < 0 || a > b) throw thr('StringIndexOutOfBoundsException', 'start ' + a + ', end ' + b + ', length ' + this.s.length); this.s = this.s.slice(0, a) + this.s.slice(b); return this; };
  $rt.StringBuilder = StringBuilder;
  var seedUniq = 8682522807148012;
  function Random(seed) { this.haveG = false; this.nextG = 0; this.setSeed(seed === undefined ? (Date.now() * 1000 + (seedUniq++ % 1000)) : seed); }
  Random.prototype = Object.create(Obj.prototype); Random.prototype.constructor = Random; Random.$jn = 'java.util.Random';
  var MASK = (1n << 48n) - 1n, MULT = 0x5DEECE66Dn;
  Random.prototype.setSeed = function (s) { this.seed = (BigInt(Math.trunc(s)) ^ MULT) & MASK; this.haveG = false; };
  Random.prototype.next = function (bits) { this.seed = (this.seed * MULT + 0xBn) & MASK; return Number(BigInt.asIntN(32, this.seed >> BigInt(48 - bits))); };
  Random.prototype.nextInt = function (a, b) {
    if (a === undefined) return this.next(32);
    if (b === undefined) {
      var bound = a; if (bound <= 0) throw thr('IllegalArgumentException', 'bound must be positive');
      var r = this.next(31), m = bound - 1;
      if ((bound & m) === 0) return Number((BigInt(bound) * BigInt(r)) >> 31n);
      var u = r; for (;;) { r = u % bound; if (((u - r + m) | 0) >= 0) break; u = this.next(31); }
      return r;
    }
    if (a >= b) throw thr('IllegalArgumentException', 'bound must be greater than origin');
    var rr = this.next(32), n = (b - a) | 0, mm = (n - 1) | 0;
    if ((n & mm) === 0) return ((rr & mm) + a) | 0;
    if (n > 0) { for (var uu = rr >>> 1; ((uu + mm - (rr = uu % n)) | 0) < 0; uu = this.next(32) >>> 1); return (rr + a) | 0; }
    while (rr < a || rr >= b) rr = this.next(32); return rr;
  };
  Random.prototype.nextDouble = function () { return (this.next(26) * 134217728 + this.next(27)) / 9007199254740992; };
  Random.prototype.nextFloat = function () { return this.next(24) / 16777216; };
  Random.prototype.nextBoolean = function () { return this.next(1) !== 0; };
  Random.prototype.nextGaussian = function () {
    if (this.haveG) { this.haveG = false; return this.nextG; }
    var v1, v2, s; do { v1 = 2 * this.nextDouble() - 1; v2 = 2 * this.nextDouble() - 1; s = v1 * v1 + v2 * v2; } while (s >= 1 || s === 0);
    var mul = Math.sqrt(-2 * Math.log(s) / s); this.nextG = v2 * mul; this.haveG = true; return v1 * mul;
  };
  $rt.Random = Random;
  $rt.Co = {
    sort: function (l) { nul(l); var et = l.et === 'int' || l.et === 'Integer' || l.et === 'double' || l.et === 'Double' ? 'num' : l.et; if (et !== 'num' && et !== 'String') throw thr('UnsupportedOperationException', 'Collections.sort of ' + l.et + ' needs Comparable (not supported by DDS Live)'); l.a.sort(cmpFor(et === 'num' ? 'num' : 'String')); },
    shuffle: function (l, rnd) { nul(l); rnd = rnd || new Random(); for (var i = l.a.length; i > 1; i--) { var j = rnd.nextInt(i), t = l.a[i - 1]; l.a[i - 1] = l.a[j]; l.a[j] = t; } },
    reverse: function (l) { nul(l); l.a.reverse(); },
    swap: function (l, i, j) { bnd(i, l.a.length); bnd(j, l.a.length); var t = l.a[i]; l.a[i] = l.a[j]; l.a[j] = t; },
    max: function (l) { if (!l.a.length) throw thr('RuntimeException', 'NoSuchElementException'); var m = l.a[0]; for (var i = 1; i < l.a.length; i++) if (l.a[i] > m) m = l.a[i]; return m; },
    min: function (l) { if (!l.a.length) throw thr('RuntimeException', 'NoSuchElementException'); var m = l.a[0]; for (var i = 1; i < l.a.length; i++) if (l.a[i] < m) m = l.a[i]; return m; }
  };

  /* ----- DDS Graphics (same command text as the Java DDS class) ----- */
  var W = 360, H = 640, FPS = 30, frame = 0, maxFrames = opts.defaultMaxFrames || 1000000000, hardMax = opts.hardMaxFrames || 1000000000, stopped = false, ignored = 0, cmds = [];
  var down = {}, wasDown = {}, mouse = { x: 0, y: 0, d: false, wd: false };
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function hex2(v) { var h = (v & 255).toString(16); return h.length < 2 ? '0' + h : h; }
  var NAMED = { black: '#000000', white: '#ffffff', red: '#ff3b30', green: '#34c759', blue: '#0a84ff', yellow: '#ffd60a', orange: '#ff9f0a', purple: '#bf5af2', pink: '#ff375f', cyan: '#64d2ff', gray: '#8e8e93', grey: '#8e8e93', darkgray: '#3a3a3c', darkgrey: '#3a3a3c' };
  function col(c) {
    if (typeof c === 'number') return '#' + hex2(c >> 16) + hex2(c >> 8) + hex2(c);
    if (c === null) return '#ffffff'; var s = String(c).trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(s)) return s; if (/^#[0-9a-f]{3}$/.test(s)) return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    return Object.prototype.hasOwnProperty.call(NAMED, s) ? NAMED[s] : '#ffffff';
  }
  function esc(s) { var b = ''; for (var i = 0; i < s.length; i++) { var ch = s.charCodeAt(i); b += (ch === 37 || ch === 59 || ch === 44 || ch === 124 || ch === 10 || ch === 13 || ch === 47 || ch < 32) ? '%' + hex2(ch) : s[i]; } return b; }
  function add(c) { if (!stopped) cmds.push(c); }
  function applyInput(snap) { down = snap && snap.keys ? snap.keys : {}; mouse.x = snap ? snap.mx | 0 : 0; mouse.y = snap ? snap.my | 0 : 0; mouse.d = !!(snap && snap.md); }
  var started = false;
  function setup() { host.setup({ w: W, h: H, fps: FPS }); }
  $rt.DDS = {
    screen: function (w, h) { W = clamp(w, 64, 1080); H = clamp(h, 64, 1920); setup(); },
    fps: function (n) { FPS = clamp(n, 1, 60); setup(); },
    maxFrames: function (n) { maxFrames = clamp(n, 1, hardMax); },
    width: function () { return W; }, height: function () { return H; },
    clear: function (c) { add('c,' + col(c)); },
    rect: function (x, y, w, h, c) { add('r,' + x + ',' + y + ',' + w + ',' + h + ',' + col(c)); },
    circle: function (x, y, r, c) { add('o,' + x + ',' + y + ',' + r + ',' + col(c)); },
    line: function (a, b, c2, d, c, w) { add('l,' + a + ',' + b + ',' + c2 + ',' + d + ',' + col(c) + ',' + clamp(w, 1, 64)); },
    text: function (s, x, y, size, c) { add('t,' + x + ',' + y + ',' + clamp(size, 6, 200) + ',' + col(c) + ',' + esc(String(s))); },
    defineSprite: function (id, rows, pal) { host.sprite(esc(id), rows.map(esc).join('/'), esc(pal)); },
    sprite: function (id, x, y, sc) { add('s,' + esc(id) + ',' + x + ',' + y + ',' + clamp(sc, 1, 32)); },
    beep: function (hz, ms) { add('b,' + clamp(hz, 50, 4000) + ',' + clamp(ms, 10, 2000)); },
    present: function () {
      if (stopped) { if (++ignored > 100000) throw new $Exit(0); return Promise.resolve(false); }
      flush(); if (!started) { started = true; setup(); }
      var body = cmds; cmds = [];
      var p = host.frame(body, frame);
      return p.then(function (snap) {
        wasDown = down; mouse.wd = mouse.d; frame++;
        if (snap && snap.stop) throw new $Stop();
        applyInput(snap);
        if (frame >= maxFrames) { stopped = true; return false; }
        return true;
      });
    },
    running: function () { return !stopped; }, frame: function () { return frame; },
    stop: function () { stopped = true; },
    key: function (n) { return !!down[String(n).toUpperCase()]; },
    pressed: function (n) { var k = String(n).toUpperCase(); return !!down[k] && !wasDown[k]; },
    hit: function (ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah; },
    hitCircle: function (cx, cy, r, bx, by, bw, bh) { var nx = Math.max(bx, Math.min(cx, bx + bw)), ny = Math.max(by, Math.min(cy, by + bh)), dx = cx - nx, dy = cy - ny; return dx * dx + dy * dy <= r * r; },
    rand: function (n) { return Math.floor(Math.random() * n); },
    mouseX: function () { return mouse.x; }, mouseY: function () { return mouse.y; }, mouseDown: function () { return mouse.d; }, mousePressed: function () { return mouse.d && !mouse.wd; }
  };
  $rt.init = function (snap) { applyInput(snap); };
  return $rt;
}

/* ========================= API ========================= */
var AsyncFunction = Object.getPrototypeOf(async function () { }).constructor;
function runCompiled(js, host, opts) {                    // returns a Promise: {exit, stopped, exception, internal}
  var $rt = __ddsRuntime(host, opts || {}); $rt.init(host.initialInput ? host.initialInput() : null);
  var fn;
  try { fn = new AsyncFunction('$rt', js); } catch (e) { return Promise.resolve({ exit: 1, internal: true, error: 'engine produced invalid code: ' + e.message }); }
  return fn($rt).then(function () { $rt.flush(); return { exit: 0 }; }, function (e) {
    e = $rt.wrap(e); try { $rt.flush(); } catch (x) { }
    if (e instanceof $rt.$Exit) return { exit: e.code };
    if (e instanceof $rt.$Stop) return { stopped: true };
    if (e instanceof $rt.X.Throwable) { host.err('Exception in thread "main" ' + e.toString$() + '\n'); return { exit: 1, exception: e.toString$() }; }
    host.err('DDS Live internal error: ' + (e && e.stack ? e.stack.split('\n')[0] : e) + '\n'); return { exit: 1, internal: true, error: String(e) };
  });
}
function supports(src) { var r = compileJava(src); if (r.ok) return { ok: true, usesDds: r.usesDds, warnings: r.warnings }; return { ok: false, usesDds: r.usesDds, diags: r.diags, unsupported: r.diags.some(function (d) { return d.kind === 'unsupported'; }) }; }

/* ========================= LIVE HOST (worker + canvas + controls) ========================= */
function startLive(o) {
  /* o: { js, mount (DOM element), draw(ctx, gfx, idx), onEnd(info), padDefault } -> controller */
  var doc = document, mount = o.mount; mount.textContent = '';
  function el(tag, css, text) { var e = doc.createElement(tag); if (css) e.setAttribute('style', css); if (text != null) e.textContent = text; return e; }
  function dec(s) { try { return decodeURIComponent(String(s).replace(/%(?![0-9a-fA-F]{2})/g, '%25')); } catch (e) { return String(s); } }
  function palette(s) { var r = {}; String(s).split(',').forEach(function (kv) { var a = kv.split('='); if (a[0] && a[1]) r[a[0].trim()] = a[1].trim(); }); return r; }
  var btn = 'background:var(--nv1,#1b2330);color:#dfe8f3;border:1px solid var(--nvl,#33415a);border-radius:10px;padding:10px 14px;font:600 14px sans-serif;min-height:44px;touch-action:manipulation';
  var box = el('div', 'background:var(--nv0,#0b0f14);border:1px solid var(--nvl,#2a3340);border-radius:12px;padding:8px;margin:8px 0');
  var head = el('div', 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:12px sans-serif;color:var(--dim,#8fa3bd);margin-bottom:6px');
  var stateEl = el('span', 'font-weight:700;color:#7ee787', 'Preparing…'), fpsEl = el('span', 'margin-left:auto;font-family:monospace', '');
  head.appendChild(stateEl); head.appendChild(fpsEl);
  var cv = el('canvas', 'display:block;margin:0 auto;max-width:100%;background:#000;touch-action:none;border-radius:6px'); cv.width = 360; cv.height = 640;
  var ctx = cv.getContext('2d');
  var bar = el('div', 'display:flex;gap:8px;margin-top:8px'), stopB = el('button', btn + ';flex:1', '■ Stop'), restartB = el('button', btn + ';flex:1', '↻ Restart'), padB = el('button', btn + ';flex:1', 'Controls');
  bar.appendChild(stopB); bar.appendChild(restartB); bar.appendChild(padB);
  var pad = el('div', 'display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px;user-select:none;-webkit-user-select:none');
  var keysDown = {}, mouse = { x: 0, y: 0, d: false };
  function setKey(k, v) { keysDown[k] = v; }
  function padBtn(label, key, extra) {
    var b = el('button', btn + ';min-width:50px;touch-action:none;-webkit-touch-callout:none;' + (extra || ''), label);
    var dn = function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } setKey(key, true); unlockAudio(); }, up = function (e) { e.preventDefault(); setKey(key, false); };
    b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return b;
  }
  var dp = el('div', 'display:flex;gap:6px'); dp.appendChild(padBtn('◀', 'LEFT')); dp.appendChild(padBtn('▲', 'UP')); dp.appendChild(padBtn('▼', 'DOWN')); dp.appendChild(padBtn('▶', 'RIGHT'));
  var ab = el('div', 'display:flex;gap:6px'); ab.appendChild(padBtn('B', 'B')); ab.appendChild(padBtn('A', 'A'));
  pad.appendChild(dp); pad.appendChild(ab);
  var padOn = true; try { padOn = localStorage.getItem('ddsLivePad') !== '0'; } catch (e) { }
  function showPad() { pad.style.display = padOn ? 'flex' : 'none'; padB.textContent = padOn ? 'Hide controls' : 'Show controls'; }
  padB.onclick = function () { padOn = !padOn; try { localStorage.setItem('ddsLivePad', padOn ? '1' : '0'); } catch (e) { } showPad(); }; showPad();
  var con = el('pre', 'display:none;margin:8px 0 0;max-height:30vh;overflow:auto;white-space:pre-wrap;font:12px/1.4 monospace;color:#cdd9e5;background:#05080c;border:1px solid #263041;border-radius:8px;padding:8px;user-select:text;-webkit-user-select:text');
  var note = el('div', 'color:var(--dim,#6f819b);font:11px sans-serif;margin-top:6px', 'DDS Live runs your Java in this device, offline. It supports a practical subset of Java, not the full JDK.');
  [head, cv, bar, pad, con, note].forEach(function (x) { box.appendChild(x); }); mount.appendChild(box);

  /* ----- keyboard / pointer input ----- */
  var KM = { ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', ArrowUp: 'UP', ArrowDown: 'DOWN', a: 'LEFT', d: 'RIGHT', w: 'UP', s: 'DOWN', ' ': 'A', z: 'A', x: 'B', Enter: 'A' };
  function typing(e) { var t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); }
  function kd(e) { if (typing(e) || !running) return; var k = KM[e.key]; if (k) { e.preventDefault(); setKey(k, true); unlockAudio(); } }
  function ku(e) { var k = KM[e.key]; if (k) setKey(k, false); }
  doc.addEventListener('keydown', kd); doc.addEventListener('keyup', ku);
  function pos(e) { var r = cv.getBoundingClientRect(); mouse.x = Math.round((e.clientX - r.left) * cv.width / r.width); mouse.y = Math.round((e.clientY - r.top) * cv.height / r.height); }
  cv.addEventListener('pointerdown', function (e) { pos(e); mouse.d = true; unlockAudio(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
  cv.addEventListener('pointermove', function (e) { pos(e); });
  var mup = function (e) { pos(e); mouse.d = false; }; cv.addEventListener('pointerup', mup); cv.addEventListener('pointercancel', mup);

  /* ----- audio (beeps are commands in the frame) ----- */
  var actx = null; function unlockAudio() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { } }
  function beep(hz, ms) { if (!actx) return; try { var os = actx.createOscillator(), g = actx.createGain(); os.frequency.value = hz; g.gain.value = 0.05; os.connect(g); g.connect(actx.destination); os.start(); os.stop(actx.currentTime + ms / 1000); } catch (e) { } }

  /* ----- state ----- */
  var gfx = { w: 360, h: 640, fps: 30, sprites: {}, frames: [{ cmds: [] }] }, worker = null, blobUrl = null, running = false, paused = false, ended = false;
  var frames = 0, winStart = 0, winFrames = 0, lastTick = 0, pendingTimer = null, startedAt = 0, outLen = 0, shownFps = 0, frameMs = 0;
  function setState(txt, color) { stateEl.textContent = txt; stateEl.style.color = color || '#7ee787'; }
  function say(s, err) { if (!s) return; con.style.display = 'block'; var sp = el('span', err ? 'color:#ff7b72' : '', s); con.appendChild(sp); outLen += s.length; while (outLen > 30000 && con.firstChild) { outLen -= con.firstChild.textContent.length; con.removeChild(con.firstChild); } con.scrollTop = con.scrollHeight; }
  function finish(info) {
    if (ended) return; ended = true; running = false; clearTimeout(pendingTimer); keysDown = {};
    if (worker) { try { worker.terminate(); } catch (e) { } worker = null; } if (blobUrl) { try { URL.revokeObjectURL(blobUrl); } catch (e) { } blobUrl = null; }
    doc.removeEventListener('keydown', kd); doc.removeEventListener('keyup', ku); doc.removeEventListener('visibilitychange', vis);
    try { stopB.textContent = '▶ Play'; } catch (e) { } if (info.stopped) setState('Stopped', '#d29922'); else if (info.exception || info.internal) setState('Runtime error', '#ff7b72'); else if (info.exit) setState('Ended: exit code ' + info.exit, '#d29922'); else setState(frames ? 'Completed (' + frames + ' frames)' : 'Completed', '#7ee787');
    fpsEl.textContent = frames ? frames + ' frames · ' + ((Date.now() - startedAt) / 1000).toFixed(1) + ' s' : '';
    if (o.onEnd) o.onEnd(info);
  }
  function snapshot() { return { keys: Object.assign({}, keysDown), mx: mouse.x, my: mouse.y, md: mouse.d }; }
  function render(cmds) {
    if (cv.width !== gfx.w || cv.height !== gfx.h) { cv.width = gfx.w; cv.height = gfx.h; }
    gfx.frames[0].cmds = cmds.map(function (c) { return c.split(','); }); o.draw(ctx, gfx, 0);
    for (var i = 0; i < cmds.length; i++) if (cmds[i].charCodeAt(0) === 98 && cmds[i].charCodeAt(1) === 44) { var p = cmds[i].split(','); beep(+p[1], +p[2]); }
  }
  function sendTick() { if (!worker || ended) return; if (paused || userPaused) { pendingTimer = setTimeout(sendTick, 100); return; } worker.postMessage({ t: 'tick', snap: snapshot() }); }
  function onMsg(e) {
    var m = e.data;
    switch (m.t) {
      case 'out': say(m.s, false); break; case 'err': say(m.s, true); break;
      case 'setup': gfx.w = m.w; gfx.h = m.h; gfx.fps = m.fps; break;
      case 'sprite': gfx.sprites[dec(m.id)] = { rows: String(m.rows).split('/').map(dec), pal: palette(dec(m.pal)) }; break;
      case 'frame': {
        var t0 = performance.now(); render(m.cmds); frameMs = frameMs * 0.9 + (performance.now() - t0) * 0.1; frames++; winFrames++;
        var now = performance.now(); if (!winStart) winStart = now; if (now - winStart >= 1000) { shownFps = Math.round(winFrames * 1000 / (now - winStart)); winFrames = 0; winStart = now; fpsEl.textContent = shownFps + ' fps · draw ' + frameMs.toFixed(1) + ' ms'; }
        var due = lastTick + 1000 / gfx.fps, wait = Math.max(0, due - now); lastTick = Math.max(now, due); clearTimeout(pendingTimer); pendingTimer = setTimeout(sendTick, wait); break;
      }
      case 'end': finish(m.res || {}); break;
    }
  }
  function vis() { if (ended) return; paused = doc.hidden; if (paused) setState('Paused (app in background)', '#d29922'); else { setState('Running interactively'); lastTick = performance.now(); } }
  doc.addEventListener('visibilitychange', vis);
  var userPaused = false; stopB.onclick = function () { if (ended) { restartB.onclick(); return; } userPaused = !userPaused; stopB.textContent = userPaused ? '▶ Continue' : '■ Stop'; setState(userPaused ? 'Stopped' : 'Running interactively', userPaused ? '#d29922' : '#7ee787'); };
  restartB.onclick = function () { if (!ended) finish({ stopped: true }); cleanup(); var c = startLive(o); mount.__ddsCleanup = c.stop; mount.__live = c; };
  function cleanup() { doc.removeEventListener('keydown', kd); doc.removeEventListener('keyup', ku); doc.removeEventListener('visibilitychange', vis); }

  /* ----- worker ----- */
  var src = '"use strict";\nvar AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;\n' + __ddsRuntime.toString() + '\n' + runCompiled.toString() + '\n' +
    'var __resolve=null;var __host={out:function(s){postMessage({t:"out",s:s})},err:function(s){postMessage({t:"err",s:s})},setup:function(o){postMessage({t:"setup",w:o.w,h:o.h,fps:o.fps})},sprite:function(i,r,p){postMessage({t:"sprite",id:i,rows:r,pal:p})},frame:function(c,f){postMessage({t:"frame",cmds:c,f:f});return new Promise(function(r){__resolve=r})},initialInput:function(){return{}}};\n' +
    'onmessage=function(e){var m=e.data;if(m.t==="tick"&&__resolve){var r=__resolve;__resolve=null;r(m.snap)}};\n' +
    'runCompiled(' + JSON.stringify(o.js) + ',__host,{}).then(function(res){postMessage({t:"end",res:res})});\n';
  var started = false;
  try { blobUrl = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); worker = new Worker(blobUrl); worker.onmessage = onMsg; worker.onerror = function (e) { say('Worker error: ' + (e.message || 'unknown') + '\n', true); finish({ internal: true, error: e.message }); }; started = true; }
  catch (err) { setState('Cannot start', '#ff7b72'); say('DDS Live needs background workers (Web Worker), which are not available here: ' + err.message + '\n', true); finish({ internal: true, error: 'no worker' }); }
  if (started) { running = true; startedAt = Date.now(); lastTick = performance.now(); setState('Running interactively'); }
  var ctrl = { stop: function () { if (!ended) finish({ stopped: true }); cleanup(); }, isRunning: function () { return running; }, stats: function () { return { frames: frames, fps: shownFps, drawMs: frameMs }; }, press: function (k, v) { setKey(k, v); }, canvas: cv };
  mount.__ddsCleanup = ctrl.stop; mount.__live = ctrl; return ctrl;
}

root.DDSJVM = { compile: compileJava, supports: supports, runCompiled: runCompiled, runtimeFactory: __ddsRuntime, startLive: startLive };
})(typeof window !== 'undefined' ? window : (typeof self !== 'undefined' ? self : globalThis));


;
/* ===== DDS Swing: lexer + parser (Java subset, loose types) ===== */
var SW = {};
(function(SW){
function JErr(msg,line,kind){var e=new Error(msg);e.line=line;e.kind=kind||'error';e.isDiag=true;return e}
SW.JErr=JErr;
var OPS=['>>>=','<<=','>>=','>>>','...','->','::','++','--','&&','||','==','!=','<=','>=','+=','-=','*=','/=','%=','&=','|=','^=','<<','>>'];
var PRIMS=Object.assign(Object.create(null),{int:1,long:1,double:1,float:1,boolean:1,char:1,byte:1,short:1});
SW.PRIMS=PRIMS;
function lex(src){
  var t=[],i=0,n=src.length,line=1,c;
  function isId0(c){return /[A-Za-z_$\u00c0-\uffff]/.test(c)}
  function isId(c){return /[A-Za-z0-9_$\u00c0-\uffff]/.test(c)}
  var ESC={n:'\n',t:'\t',r:'\r',b:'\b',f:'\f','0':'\0','\\':'\\','\'':'\'','"':'"',s:' '};
  function readEsc(){ /* at backslash */
    i++; var e=src[i];
    if(e==='u'){while(src[i]==='u')i++;var h=src.substr(i,4);i+=4;return String.fromCharCode(parseInt(h,16))}
    if(/[0-7]/.test(e)){var o=e;i++;while(o.length<3&&/[0-7]/.test(src[i])){o+=src[i];i++}return String.fromCharCode(parseInt(o,8))}
    i++; return ESC[e]!==undefined?ESC[e]:e;
  }
  while(i<n){
    c=src[i];
    if(c==='\n'){line++;i++;continue}
    if(/\s/.test(c)){i++;continue}
    if(c==='/'&&src[i+1]==='/'){while(i<n&&src[i]!=='\n')i++;continue}
    if(c==='/'&&src[i+1]==='*'){i+=2;while(i<n&&!(src[i]==='*'&&src[i+1]==='/')){if(src[i]==='\n')line++;i++}i+=2;continue}
    if(c==='"'){
      if(src.substr(i,3)==='"""'){ /* text block */
        i+=3;while(src[i]!=='\n'&&i<n)i++;i++;line++;var raw='';
        while(i<n&&src.substr(i,3)!=='"""'){if(src[i]==='\\'){raw+=readEsc()}else{if(src[i]==='\n')line++;raw+=src[i];i++}}
        i+=3;var lines=raw.split('\n'),ind=1e9;lines.forEach(function(l,k){if(l.trim()||k===lines.length-1){var m=l.match(/^\s*/)[0].length;if(m<ind)ind=m}});
        t.push({t:'str',v:lines.map(function(l){return l.slice(Math.min(ind,l.length)).replace(/\s+$/,'')}).join('\n'),line:line});continue}
      var s='';i++;
      while(i<n&&src[i]!=='"'){ if(src[i]==='\n')throw JErr('unclosed string literal',line);
        if(src[i]==='\\')s+=readEsc();else{s+=src[i];i++} }
      if(i>=n)throw JErr('unclosed string literal',line);
      i++;t.push({t:'str',v:s,line:line});continue}
    if(c==="'"){
      var ch;i++;if(src[i]==='\\')ch=readEsc();else{ch=src[i];i++}
      if(src[i]!=="'")throw JErr('unclosed character literal',line);
      i++;t.push({t:'chr',v:ch.charCodeAt(0),line:line});continue}
    if(/[0-9]/.test(c)||(c==='.'&&/[0-9]/.test(src[i+1]||''))){
      var j=i,isF=false,ty='int',val;
      if(c==='0'&&/[xX]/.test(src[i+1])){j=i+2;while(/[0-9a-fA-F_]/.test(src[j]||''))j++;val=parseInt(src.slice(i+2,j).replace(/_/g,''),16);
        if(/[lL]/.test(src[j]||'')){ty='long';j++}else if(val>2147483647)val=val-4294967296}
      else if(c==='0'&&/[bB]/.test(src[i+1])){j=i+2;while(/[01_]/.test(src[j]||''))j++;val=parseInt(src.slice(i+2,j).replace(/_/g,''),2);if(/[lL]/.test(src[j]||'')){ty='long';j++}}
      else{
        while(/[0-9_]/.test(src[j]||''))j++;
        if(src[j]==='.'&&/[0-9]/.test(src[j+1]||'')||(src[j]==='.'&&!/[A-Za-z_]/.test(src[j+1]||'')&&src[j+1]!=='.')){isF=true;j++;while(/[0-9_]/.test(src[j]||''))j++}
        if(/[eE]/.test(src[j]||'')&&/[0-9+\-]/.test(src[j+1]||'')){isF=true;j++;if(/[+\-]/.test(src[j]))j++;while(/[0-9]/.test(src[j]||''))j++}
        var txt=src.slice(i,j).replace(/_/g,'');val=parseFloat(txt);
        if(/[fF]/.test(src[j]||'')){ty='float';j++}else if(/[dD]/.test(src[j]||'')){ty='double';j++}else if(/[lL]/.test(src[j]||'')&&!isF){ty='long';j++}else ty=isF?'double':'int';
        if(ty==='int'&&val>2147483648)throw JErr('integer number too large',line);
      }
      i=j;t.push({t:'num',v:val,ty:ty,line:line});continue}
    if(isId0(c)){var j2=i+1;while(j2<n&&isId(src[j2]))j2++;t.push({t:'id',v:src.slice(i,j2),line:line});i=j2;continue}
    var op=null;for(var k=0;k<OPS.length;k++)if(src.substr(i,OPS[k].length)===OPS[k]){op=OPS[k];break}
    if(!op)op=c;
    t.push({t:'op',v:op,line:line});i+=op.length;
  }
  t.push({t:'eof',v:'<eof>',line:line});return t;
}
SW.lex=lex;

function Parser(toks){this.t=toks;this.p=0;this.steps=0;this.lim=200000+toks.length*80}
var P=Parser.prototype;
P.peek=function(k){if(++this.steps>this.lim){this.steps=0;throw JErr('This does not look like Java the parser can read',(this.t[Math.min(this.p,this.t.length-1)]||{}).line||1)}return this.t[Math.min(this.p+(k||0),this.t.length-1)]};
P.next=function(){var x=this.t[this.p];if(this.p<this.t.length-1)this.p++;return x};
P.isV=function(v,k){var x=this.peek(k);return (x.t==='op'||x.t==='id')&&x.v===v};
P.accept=function(v){if(this.isV(v)){this.next();return true}return false};
P.fail=function(m,kind){throw JErr(m,this.peek().line,kind)};
P.expect=function(v){if(!this.accept(v))this.fail("'"+v+"' expected but found '"+this.peek().v+"'")};
P.ident=function(){var x=this.peek();if(x.t!=='id')this.fail('<identifier> expected but found '+x.v);this.next();return x.v};
var KW=Object.assign(Object.create(null),{'abstract':1,'assert':1,'break':1,'case':1,'catch':1,'class':1,'continue':1,'default':1,'do':1,'else':1,'enum':1,'extends':1,'final':1,'finally':1,'for':1,'if':1,'implements':1,'import':1,'instanceof':1,'interface':1,'new':1,'package':1,'return':1,'static':1,'super':1,'switch':1,'synchronized':1,'this':1,'throw':1,'throws':1,'try':1,'void':1,'volatile':1,'while':1,'true':1,'false':1,'null':1,'private':1,'public':1,'protected':1,'transient':1,'native':1,'strictfp':1,'goto':1,'const':1,'int':1,'long':1,'double':1,'float':1,'boolean':1,'char':1,'byte':1,'short':1});
P.isName=function(k){var x=this.peek(k);return x.t==='id'&&!KW[x.v]};
P.ident2=function(){var x=this.peek();if(x.t!=='id'||KW[x.v])this.fail('<identifier> expected but found '+x.v);this.next();return x.v};

P.expectGt=function(){var x=this.peek();if(x.t==='op'&&x.v==='>'){this.next();return}
  if(x.t==='op'&&(x.v==='>>'||x.v==='>>>'||x.v==='>='||x.v==='>>=')){x.v=x.v.slice(1);return}this.fail("'>' expected")};
P.typeArgs=function(){ /* at '<' */
  var args=[];this.next();
  if(this.isV('>')){this.next();return args}
  do{ if(this.isV('?')){this.next();if(this.accept('extends')||this.accept('super'))args.push(this.parseType());else args.push({n:'Object',args:null,dims:0})}
      else args.push(this.parseType()); }while(this.accept(','));
  this.expectGt();return args;
};
P.parseType=function(){
  var x=this.peek(),line=x.line,name;
  if(x.t==='id'&&(PRIMS[x.v]||x.v==='void')){this.next();name=x.v}
  else if(x.t==='id'&&!KW[x.v]){name=this.ident();var args=null;
    if(this.isV('<'))args=this.typeArgs();
    while(this.isV('.')&&this.isName(1)){this.next();name+='.'+this.ident();if(this.isV('<'))args=this.typeArgs()}
    var dims=0;while(this.isV('[')&&this.isV(']',1)){this.next();this.next();dims++}
    return{n:name,args:args,dims:dims,line:line};
  }else this.fail('<identifier> expected but found '+x.v);
  var d=0;while(this.isV('[')&&this.isV(']',1)){this.next();this.next();d++}
  return{n:name,args:null,dims:d,line:line};
};
P.tryParse=function(fn){var s=this.p,sv=this.t.map(function(z){return z.v});try{return fn.call(this)}catch(e){if(!e.isDiag)throw e;this.p=s;for(var i=0;i<sv.length;i++)this.t[i].v=sv[i];return null}};
P.restore=function(s,sv){this.p=s;for(var i=0;i<sv.length;i++)this.t[i].v=sv[i]};

P.parseUnit=function(){
  var cls=[];
  while(this.isV('package')||this.isV('import')){while(!this.isV(';'))this.next();this.next()}
  while(this.peek().t!=='eof'){if(this.accept(';'))continue;var m=this.parseMods();cls.push(this.parseTypeDecl(m,null))}
  return cls;
};
P.parseMods=function(){
  var m={static:false,final:false,abstract:false,def:false};
  for(;;){var x=this.peek();
    if(x.t==='op'&&x.v==='@'&&!(this.isV('interface',1))){this.next();this.ident();while(this.accept('.'))this.ident();if(this.isV('(')){var d=0;do{if(this.isV('('))d++;if(this.isV(')'))d--;this.next()}while(d>0)}continue}
    if(x.t!=='id')break;
    if(x.v==='static')m.static=true;else if(x.v==='final')m.final=true;else if(x.v==='abstract')m.abstract=true;
    else if(x.v==='default'&&!this.isV(':',1)&&!this.isV('->',1))m.def=true;
    else if('public private protected synchronized volatile transient native strictfp sealed'.split(' ').indexOf(x.v)<0)break;
    this.next();
  }
  return m;
};
P.skipTypeParams=function(){ if(this.isV('<')){var d=0;do{if(this.isV('<'))d++;else if(this.isV('>'))d--;else if(this.isV('>>'))d-=2;else if(this.isV('>>>'))d-=3;this.next()}while(d>0)} };
P.parseTypeDecl=function(mods,outer){
  var x=this.peek(),line=x.line,kind=(x.v==='class'||x.v==='interface'||x.v==='enum'||x.v==='record')?x.v:null;
  if(!kind||x.t!=='id')this.fail('class, interface, or enum expected');
  this.next();var name=this.ident2();this.skipTypeParams();
  var c={k:'class',kind:kind,name:name,ext:null,impls:[],members:[],mods:mods,line:line,outer:outer,enumConsts:[]};
  if(kind==='record'){c.recParams=this.parseParams();}
  if(this.accept('extends')){if(kind==='interface'){do{c.impls.push(this.parseType().n)}while(this.accept(','))}else c.ext=this.parseType().n}
  if(this.accept('implements')){do{c.impls.push(this.parseType().n)}while(this.accept(','))}
  if(this.accept('permits')){do{this.parseType()}while(this.accept(','))}
  this.parseClassBody(c);return c;
};
P.parseClassBody=function(c){
  this.expect('{');
  if(c.kind==='enum'){
    while(this.isName()){var cl=this.peek().line,cn=this.ident(),args=[],body=null;
      if(this.isV('('))args=this.parseArgs();
      if(this.isV('{')){body={k:'class',kind:'class',name:c.name+'$'+cn,ext:c.name,impls:[],members:[],mods:{},line:cl,outer:c,enumConsts:[]};this.parseClassBody(body)}
      c.enumConsts.push({name:cn,args:args,body:body,line:cl});if(!this.accept(','))break}
    this.accept(';');
  }
  while(!this.isV('}')){if(this.peek().t==='eof')this.fail('reached end of file while parsing');this.parseMember(c)}
  this.expect('}');
};
P.parseMember=function(c){
  if(this.accept(';'))return;
  var mods=this.parseMods(),x=this.peek(),line=x.line;
  if(x.t==='id'&&(x.v==='class'||x.v==='interface'||x.v==='enum'||x.v==='record'&&this.isName(1)&&this.isV('(',2)||x.v==='record'&&this.isName(1)&&this.isV('<',2)||(x.v==='@'))){c.members.push({m:'class',decl:this.parseTypeDecl(mods,c)});return}
  if(x.t==='op'&&x.v==='@'){this.next();c.members.push({m:'class',decl:this.parseTypeDecl(mods,c)});return}
  if(this.isV('{')){c.members.push({m:'init',static:mods.static,body:this.parseBlock()});return}
  this.skipTypeParams();
  x=this.peek();
  if(x.t==='id'&&x.v===c.name&&this.isV('(',1)){this.next();var ps=this.parseParams();this.skipThrows();c.members.push({m:'ctor',params:ps,body:this.parseBlock(),line:line});return}
  if(c.kind==='record'&&x.t==='id'&&x.v===c.name&&this.isV('{',1)){this.next();c.members.push({m:'compactctor',body:this.parseBlock(),line:line});return}
  var type=this.parseType(),name=this.ident2();
  if(this.isV('(')){
    var params=this.parseParams();while(this.isV('[')){this.next();this.expect(']')}this.skipThrows();var body=null;
    if(this.isV('{'))body=this.parseBlock();else this.expect(';');
    c.members.push({m:'method',name:name,ret:type,params:params,body:body,static:mods.static,abstract:body===null,line:line});return}
  for(;;){
    var t2=type,ex=0;while(this.isV('[')&&this.isV(']',1)){this.next();this.next();ex++}
    if(ex)t2={n:type.n,args:type.args,dims:type.dims+ex,line:type.line};
    var init=null;if(this.accept('='))init=this.isV('{')?this.parseArrayInit(t2):this.parseExpr();
    c.members.push({m:'field',name:name,type:t2,static:mods.static||c.kind==='interface',final:mods.final,init:init,line:line});
    if(this.accept(',')){name=this.ident2();continue}break}
  this.expect(';');
};
P.skipThrows=function(){if(this.accept('throws')){do{this.parseType()}while(this.accept(','))}};
P.parseParams=function(){
  this.expect('(');var ps=[];
  if(!this.isV(')'))do{this.parseMods();var t=this.parseType(),va=false;if(this.accept('...')){va=true;t={n:t.n,args:t.args,dims:t.dims+1,line:t.line}}
    var n=this.ident2(),ex=0;while(this.isV('[')&&this.isV(']',1)){this.next();this.next();ex++}if(ex)t={n:t.n,args:t.args,dims:t.dims+ex,line:t.line};
    ps.push({name:n,type:t,varargs:va})}while(this.accept(','));
  this.expect(')');return ps;
};
P.parseArrayInit=function(type){
  var line=this.peek().line;this.expect('{');var el=[],et=type&&type.dims>0?{n:type.n,args:type.args,dims:type.dims-1,line:line}:null;
  while(!this.isV('}')){el.push(this.isV('{')?this.parseArrayInit(et):this.parseExpr());if(!this.accept(','))break}
  this.expect('}');return{k:'arrinit',elems:el,type:type,line:line};
};
/* ---------- statements ---------- */
P.parseBlock=function(){
  var line=this.peek().line;this.expect('{');var s=[];
  while(!this.isV('}')){if(this.peek().t==='eof')this.fail('reached end of file while parsing');s.push(this.parseStmt())}
  this.expect('}');return{k:'block',stmts:s,line:line};
};
P.looksLikeDecl=function(){
  var x=this.peek();
  if(x.t!=='id')return false;
  if(PRIMS[x.v])return !this.isV('.',1);
  if(x.v==='final')return true;
  if(KW[x.v])return false;
  var s=this.p,sv=this.t.map(function(q){return q.v}),ok=false;
  var r=this.tryParse(function(){this.parseType();return true});
  if(r){var y=this.peek(),z=this.peek(1);ok=y.t==='id'&&!KW[y.v]&&z.t==='op'&&(z.v==='='||z.v===';'||z.v===','||z.v===':'||z.v==='[')}
  this.restore(s,sv);return ok;
};
P.parseLocalDecl=function(noSemi){
  var line=this.peek().line;this.parseMods();var type=this.parseType();
  if(type.n==='var'&&!type.args&&!type.dims)type=null;
  var decls=[];
  do{var n=this.ident2(),ex=0;while(this.isV('[')&&this.isV(']',1)){this.next();this.next();ex++}
    var t2=type&&ex?{n:type.n,args:type.args,dims:type.dims+ex,line:type.line}:type,init=null;
    if(this.accept('='))init=this.isV('{')?this.parseArrayInit(t2):this.parseExpr();
    decls.push({name:n,type:t2,init:init})}while(this.accept(','));
  if(!noSemi)this.expect(';');return{k:'local',decls:decls,line:line};
};
P.parseStmt=function(){
  var x=this.peek(),line=x.line;
  if(x.t==='op'){
    if(x.v==='{')return this.parseBlock();
    if(x.v===';'){this.next();return{k:'empty',line:line}}
  }
  if(x.t==='id'){
    switch(x.v){
      case 'if':{this.next();this.expect('(');var c=this.parseExpr();this.expect(')');var a=this.parseStmt(),b=null;if(this.accept('else'))b=this.parseStmt();return{k:'if',c:c,a:a,b:b,line:line}}
      case 'while':{this.next();this.expect('(');var c2=this.parseExpr();this.expect(')');return{k:'while',c:c2,body:this.parseStmt(),line:line}}
      case 'do':{this.next();var bd=this.parseStmt();this.expect('while');this.expect('(');var c3=this.parseExpr();this.expect(')');this.expect(';');return{k:'do',c:c3,body:bd,line:line}}
      case 'for':return this.parseFor();
      case 'return':{this.next();var e=null;if(!this.isV(';'))e=this.parseExpr();this.expect(';');return{k:'ret',e:e,line:line}}
      case 'break':{this.next();var l=null;if(this.isName())l=this.ident();this.expect(';');return{k:'brk',label:l,line:line}}
      case 'continue':{this.next();var l2=null;if(this.isName())l2=this.ident();this.expect(';');return{k:'cont',label:l2,line:line}}
      case 'throw':{this.next();var te=this.parseExpr();this.expect(';');return{k:'throw',e:te,line:line}}
      case 'try':return this.parseTry();
      case 'switch':return this.parseSwitch();
      case 'synchronized':{this.next();this.expect('(');this.parseExpr();this.expect(')');return this.parseBlock()}
      case 'assert':{this.next();this.parseExpr();if(this.accept(':'))this.parseExpr();this.expect(';');return{k:'empty',line:line}}
      case 'class':case 'interface':case 'enum':{return{k:'localclass',decl:this.parseTypeDecl({},null),line:line}}
      case 'abstract':case 'static':if(this.isV('class',1)){var m=this.parseMods();return{k:'localclass',decl:this.parseTypeDecl(m,null),line:line}}break;
    }
    if(x.v==='final'&&(this.isV('class',1))){var m2=this.parseMods();return{k:'localclass',decl:this.parseTypeDecl(m2,null),line:line}}
    if(this.isName()&&this.isV(':',1)&&!this.isV(':',2)){var lb=this.ident();this.next();return{k:'labeled',label:lb,s:this.parseStmt(),line:line}}
    if(this.looksLikeDecl())return this.parseLocalDecl();
  }
  var ex=this.parseExpr();this.expect(';');return{k:'expr',e:ex,line:line};
};
P.parseFor=function(){
  var line=this.peek().line;this.next();this.expect('(');
  if(this.looksLikeDecl()){
    var s=this.p,sv=this.t.map(function(q){return q.v});
    this.parseMods();var ty=this.parseType();
    if(this.isName()&&this.isV(':',1)){var nm=this.ident();this.next();var it=this.parseExpr();this.expect(')');if(ty.n==='var'&&!ty.dims)ty=null;return{k:'foreach',type:ty,name:nm,e:it,body:this.parseStmt(),line:line}}
    this.restore(s,sv);
  }
  var init=[];
  if(!this.isV(';')){if(this.looksLikeDecl())init.push(this.parseLocalDecl(true));else{do{init.push({k:'expr',e:this.parseExpr()})}while(this.accept(','))}}
  this.expect(';');var c=null;if(!this.isV(';'))c=this.parseExpr();this.expect(';');
  var upd=[];if(!this.isV(')')){do{upd.push(this.parseExpr())}while(this.accept(','))}
  this.expect(')');return{k:'for',init:init,c:c,upd:upd,body:this.parseStmt(),line:line};
};
P.parseTry=function(){
  var line=this.peek().line;this.next();var res=[];
  if(this.accept('(')){while(!this.isV(')')){if(this.looksLikeDecl())res.push(this.parseLocalDecl(true));else res.push({k:'expr',e:this.parseExpr()});if(!this.accept(';'))break}this.expect(')')}
  var body=this.parseBlock(),catches=[],fin=null;
  while(this.isV('catch')){this.next();this.expect('(');this.parseMods();var ts=[this.parseType().n];while(this.accept('|'))ts.push(this.parseType().n);var n=this.ident2();this.expect(')');catches.push({types:ts,name:n,body:this.parseBlock()})}
  if(this.accept('finally'))fin=this.parseBlock();
  if(!catches.length&&!fin&&!res.length)this.fail("'try' without 'catch', 'finally' or resource declarations");
  return{k:'try',res:res,body:body,catches:catches,fin:fin,line:line};
};
P.parseSwitch=function(){
  var line=this.peek().line;this.next();this.expect('(');var e=this.parseExpr();this.expect(')');this.expect('{');var cases=[],arrow=false;
  while(!this.isV('}')){
    var labels=[],isDef=false;
    for(;;){
      if(this.accept('default')){isDef=true}else{this.expect('case');do{labels.push(this.parseTernary())}while(this.accept(','))}
      if(this.isV('->')){arrow=true;break}
      this.expect(':');
      if(!(this.isV('case')||this.isV('default')))break;
    }
    var body=[];
    if(this.accept('->')){
      if(this.isV('{'))body=[this.parseBlock()];
      else if(this.isV('throw'))body=[this.parseStmt()];
      else{var ex2=this.parseExpr();this.expect(';');body=[{k:'expr',e:ex2,line:line}]}
    }else{while(!this.isV('case')&&!this.isV('default')&&!this.isV('}'))body.push(this.parseStmt())}
    cases.push({labels:labels,isDef:isDef,body:body});
  }
  this.expect('}');return{k:'switch',e:e,cases:cases,arrow:arrow,line:line};
};
/* ---------- expressions ---------- */
P.parseArgs=function(){this.expect('(');var a=[];if(!this.isV(')')){do{a.push(this.parseExpr())}while(this.accept(','))}this.expect(')');return a};
P.parseExpr=function(){return this.parseAssign()};
var ASSIGN={'=':1,'+=':1,'-=':1,'*=':1,'/=':1,'%=':1,'&=':1,'|=':1,'^=':1,'<<=':1,'>>=':1,'>>>=':1};
P.isLambdaAhead=function(){
  var x=this.peek();
  if(x.t==='id'&&!KW[x.v]&&this.isV('->',1))return true;
  if(this.isV('(')){var d=0,i=0;for(;;){var y=this.peek(i);if(y.t==='eof')return false;if(y.t==='op'&&y.v==='(')d++;else if(y.t==='op'&&y.v===')'){d--;if(d===0)return this.isV('->',i+1)}i++}}
  return false;
};
P.parseLambda=function(){
  var line=this.peek().line,ps=[];
  if(this.isName()){ps.push({name:this.ident()})}
  else{this.expect('(');if(!this.isV(')')){do{this.parseMods();
      if(this.isName()&&(this.isV(',',1)||this.isV(')',1)))ps.push({name:this.ident()});
      else{var t=this.parseType();ps.push({name:this.ident2(),type:t})}}while(this.accept(','))}this.expect(')')}
  this.expect('->');
  var body=this.isV('{')?this.parseBlock():this.parseExpr();
  return{k:'lambda',params:ps,body:body,line:line};
};
P.parseAssign=function(){
  if(this.isLambdaAhead())return this.parseLambda();
  var l=this.parseTernary(),x=this.peek();
  if(x.t==='op'&&ASSIGN[x.v]){this.next();var r=this.parseAssign();return{k:'assign',op:x.v,l:l,r:r,line:x.line}}
  return l;
};
P.parseTernary=function(){
  var c=this.parseBin(0);
  if(this.isV('?')){var line=this.peek().line;this.next();var a=this.isLambdaAhead()?this.parseLambda():this.parseTernary();this.expect(':');var b=this.isLambdaAhead()?this.parseLambda():this.parseTernary();return{k:'cond',c:c,a:a,b:b,line:line}}
  return c;
};
var BIN=[['||'],['&&'],['|'],['^'],['&'],['==','!='],['<','>','<=','>=','instanceof'],['<<','>>','>>>'],['+','-'],['*','/','%']];
P.parseBin=function(lv){
  if(lv>=BIN.length)return this.parseUnary();
  var l=this.parseBin(lv+1);
  for(;;){
    var x=this.peek();
    if((x.t==='op'||x.t==='id')&&BIN[lv].indexOf(x.v)>=0){
      this.next();
      if(x.v==='instanceof'){this.accept('final');var ty=this.parseType(),bind=null;if(this.isName()&&!this.isV('->',1)&&!this.isV('&&',1)||this.isName()&&(this.isV('&&',1)||this.isV(')',1)||this.isV('?',1)))bind=this.ident();l={k:'inst',e:l,type:ty,bind:bind,line:x.line};continue}
      var r=this.parseBin(lv+1);l={k:'bin',op:x.v,l:l,r:r,line:x.line};
    }else break;
  }
  return l;
};
P.isCastAhead=function(){
  if(!this.isV('('))return false;
  var x=this.peek(1);
  if(x.t==='id'&&PRIMS[x.v]){var s=this.p;var j=1;while(this.peek(j).t==='id'||this.isV('[',j)||this.isV(']',j))j++;return this.isV(')',j)&&!this.isV('.',1)}
  if(x.t!=='id'||KW[x.v])return false;
  var s2=this.p,sv=this.t.map(function(z){return z.v}),ok=false;
  this.next();
  var r=this.tryParse(function(){this.parseType();while(this.accept('&'))this.parseType();return this.isV(')')});
  if(r){this.next();var y=this.peek();ok=(y.t==='id'&&(!KW[y.v]||y.v==='this'||y.v==='new'||y.v==='super'||y.v==='true'||y.v==='false'||y.v==='null'||PRIMS[y.v]&&false))||y.t==='num'||y.t==='str'||y.t==='chr'||(y.t==='op'&&(y.v==='('||y.v==='!'||y.v==='~'))}
  this.restore(s2,sv);return ok;
};
P.parseUnary=function(){
  var x=this.peek(),line=x.line;
  if(x.t==='op'){
    if(x.v==='+'||x.v==='-'||x.v==='!'||x.v==='~'){this.next();
      if(x.v==='-'&&this.peek().t==='num'){var nt=this.peek();this.next();var lit={k:'lit',ty:nt.ty,v:-nt.v,line:line};return this.parsePostfix(lit)}
      return{k:'un',op:x.v,e:this.parseUnary(),line:line}}
    if(x.v==='++'||x.v==='--'){this.next();return{k:'pre',op:x.v,e:this.parseUnary(),line:line}}
    if(x.v==='('&&this.isCastAhead()){this.next();var ty=this.parseType();while(this.accept('&'))this.parseType();this.expect(')');
      var e=this.isLambdaAhead()?this.parseLambda():this.parseUnary();return{k:'cast',type:ty,e:e,line:line}}
  }
  return this.parsePostfix(this.parsePrimary());
};
P.parsePostfix=function(e){
  for(;;){
    var x=this.peek();
    if(x.t==='op'&&x.v==='.'){
      this.next();
      if(this.isV('new')){this.next();var ty=this.parseType();var args=this.parseArgs();var body=null;if(this.isV('{'))body=this.parseAnonBody(ty);e={k:'new',type:ty,args:args,body:body,outer:e,line:x.line};continue}
      if(this.isV('<')){this.typeArgs()}
      var n;var y=this.peek();
      if(y.t==='id'){n=y.v;this.next()}else this.fail('<identifier> expected');
      if(n==='class'){e={k:'classlit',e:e,line:x.line};continue}
      if(this.isV('(')){e={k:'call',o:e,n:n,args:this.parseArgs(),line:x.line}}
      else e={k:'field',o:e,n:n,line:x.line};
      continue}
    if(x.t==='op'&&x.v==='['){this.next();var ix=this.parseExpr();this.expect(']');e={k:'idx',o:e,i:ix,line:x.line};continue}
    if(x.t==='op'&&(x.v==='++'||x.v==='--')){this.next();e={k:'post',op:x.v,e:e,line:x.line};continue}
    if(x.t==='op'&&x.v==='::'){this.next();var mn=this.isV('new')?(this.next(),'new'):this.ident();e={k:'mref',o:e,n:mn,line:x.line};continue}
    break;
  }
  return e;
};
P.parseAnonBody=function(ty){
  var c={k:'class',kind:'class',name:'',ext:ty.n,impls:[],members:[],mods:{},line:this.peek().line,outer:null,enumConsts:[],anon:true};
  this.parseClassBody(c);return c;
};
P.parsePrimary=function(){
  var x=this.peek(),line=x.line;
  if(x.t==='num'){this.next();return{k:'lit',ty:x.ty,v:x.v,line:line}}
  if(x.t==='str'){this.next();return{k:'lit',ty:'String',v:x.v,line:line}}
  if(x.t==='chr'){this.next();return{k:'lit',ty:'char',v:x.v,line:line}}
  if(x.t==='op'&&x.v==='('){this.next();var e=this.parseExpr();this.expect(')');return{k:'paren',e:e,line:line}}
  if(x.t==='op'&&x.v==='{'){this.fail('illegal start of expression')}
  if(x.t==='id'){
    switch(x.v){
      case 'true':this.next();return{k:'lit',ty:'boolean',v:true,line:line};
      case 'false':this.next();return{k:'lit',ty:'boolean',v:false,line:line};
      case 'null':this.next();return{k:'lit',ty:'null',v:null,line:line};
      case 'this':this.next();if(this.isV('(')){return{k:'ctorcall',sup:false,args:this.parseArgs(),line:line}}return{k:'this',line:line};
      case 'super':this.next();if(this.isV('(')){return{k:'ctorcall',sup:true,args:this.parseArgs(),line:line}}
        if(this.accept('::')){var mm=this.ident();return{k:'mref',o:{k:'super',line:line},n:mm,line:line}}
        this.expect('.');var n=this.ident();if(this.isV('('))return{k:'call',o:{k:'super',line:line},n:n,args:this.parseArgs(),line:line};return{k:'field',o:{k:'this',line:line},n:n,line:line};
      case 'new':return this.parseNew();
      case 'switch':{this.fail('switch expressions are not supported by DDS Swing yet','unsupported')}
    }
    if(PRIMS[x.v]||x.v==='void'){ /* int.class or int[]::new */ var ty=this.parseType();if(this.accept('.')){this.ident();return{k:'classlit',line:line}}if(this.accept('::')){this.next();return{k:'mref',o:{k:'type',type:ty},n:'new',line:line}}this.fail('illegal start of expression')}
    if(KW[x.v])this.fail('illegal start of expression');
    this.next();
    if(this.isV('(')){return{k:'call',o:null,n:x.v,args:this.parseArgs(),line:line}}
    /* generic type followed by :: or array type e.g. int[]::new, Foo[]::new */
    if(this.isV('[')&&this.isV(']',1)){var d=0;while(this.isV('[')&&this.isV(']',1)){this.next();this.next();d++}if(this.accept('::')){this.next();return{k:'mref',o:{k:'type',type:{n:x.v,dims:d}},n:'new',line:line}}if(this.accept('.')){this.ident();return{k:'classlit',line:line}}this.fail('illegal start of expression')}
    return{k:'name',n:x.v,line:line};
  }
  this.fail('illegal start of expression');
};
P.parseNew=function(){
  var line=this.peek().line;this.expect('new');
  var x=this.peek(),name,args=null;
  if(x.t==='id'&&PRIMS[x.v]){this.next();name=x.v}
  else{name=this.ident2();if(this.isV('<'))args=this.typeArgs();while(this.isV('.')&&this.isName(1)){this.next();name+='.'+this.ident();if(this.isV('<'))args=this.typeArgs()}}
  var ty={n:name,args:args,dims:0,line:line};
  if(this.isV('[')){
    var dimsE=[],extra=0;
    while(this.isV('[')){this.next();if(this.isV(']')){this.next();extra++}else{if(extra)this.fail("']' expected");dimsE.push(this.parseExpr());this.expect(']')}}
    var init=null;if(this.isV('{')){var full={n:name,args:args,dims:extra,line:line};init=this.parseArrayInit(full)}
    return{k:'newarr',type:ty,dimsE:dimsE,extra:extra,init:init,line:line};
  }
  var a=this.parseArgs(),body=null;
  if(this.isV('{'))body=this.parseAnonBody(ty);
  return{k:'new',type:ty,args:a,body:body,outer:null,line:line};
};
SW.parse=function(src){var toks=lex(src),p=new Parser(toks);return p.parseUnit()};
})(SW);
/* ===== DDS Swing: translator (Java AST -> JavaScript) ===== */
(function(SW){
var JErr=SW.JErr,PRIMS=SW.PRIMS;
var LIBN={};('JObject JEnum Throwable Exception RuntimeException Error IllegalArgumentException IllegalStateException ArithmeticException NullPointerException IndexOutOfBoundsException ArrayIndexOutOfBoundsException StringIndexOutOfBoundsException NumberFormatException UnsupportedOperationException ClassCastException InterruptedException IOException ConcurrentModificationException NoSuchElementException NegativeArraySizeException StackOverflowError OutOfMemoryError CloneNotSupportedException '+
'Math StrictMath Integer Long Double Float Short Byte Boolean Character Number String StringBuilder StringBuffer System Object Thread Runnable Objects Arrays Collections List ArrayList LinkedList Map HashMap LinkedHashMap TreeMap Set HashSet LinkedHashSet TreeSet Queue Deque ArrayDeque Stack Iterator Iterable Collection Random Comparator Comparable CharSequence Function BiFunction Supplier Consumer BiConsumer Predicate BiPredicate UnaryOperator BinaryOperator Callable Cloneable Serializable AutoCloseable '+
'KeyStroke InputMap ActionMap AbstractAction Action Color Graphics Graphics2D Font FontMetrics BasicStroke Stroke Paint GradientPaint LinearGradientPaint RadialGradientPaint MultipleGradientPaint AlphaComposite Composite RenderingHints AffineTransform Shape Line2D Rectangle2D Ellipse2D Arc2D RoundRectangle2D Path2D GeneralPath Polygon Rectangle Point Point2D Dimension Insets BufferedImage Image Toolkit Timer SwingUtilities EventQueue JFrame JPanel JComponent Canvas Component Container Window WindowConstants BorderLayout FlowLayout GridLayout LayoutManager KeyEvent MouseEvent MouseWheelEvent ActionEvent WindowEvent ComponentEvent EventObject InputEvent MouseAdapter MouseMotionAdapter KeyAdapter WindowAdapter ComponentAdapter MouseListener MouseMotionListener KeyListener MouseWheelListener ActionListener WindowListener ComponentListener ImageObserver Cursor').split(' ').forEach(function(n){LIBN[n]=1});
var WIDGETS={};('JButton JLabel JTextField JTextArea JScrollPane JComboBox JCheckBox JRadioButton JSlider JMenuBar JMenu JMenuItem JOptionPane JDialog JList JTable JTabbedPane JSpinner JProgressBar JToggleButton JPasswordField JEditorPane JSplitPane JToolBar JFileChooser JColorChooser Box BoxLayout GridBagLayout GridBagConstraints CardLayout ImageIcon ImageIO File Scanner BufferedReader FileReader InputStreamReader PrintWriter Files Paths Path URL HttpURLConnection AudioSystem Clip ExecutorService Executors CompletableFuture AtomicInteger AtomicLong ReentrantLock Semaphore CountDownLatch').split(' ').forEach(function(n){WIDGETS[n]=1});
var RESV={};('break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static implements interface package private protected public await arguments eval undefined NaN Infinity async of').split(' ').forEach(function(n){RESV[n]=1});
var STATRES={name:1,length:1,prototype:1,caller:1,arguments:1,apply:1,call:1,bind:1};
var BOX={Integer:'int',Long:'long',Double:'double',Float:'float',Short:'short',Byte:'byte',Character:'char',Boolean:'boolean'};
var RANK={byte:1,short:2,char:2,int:3,long:4,float:5,double:6};
function U(t){return BOX[t]||t}
function isNum(t){return RANK[U(t)]>0}
function isIntg(t){t=U(t);return t==='int'||t==='long'||t==='short'||t==='byte'||t==='char'}
function isInt32(t){t=U(t);return t==='int'||t==='short'||t==='byte'||t==='char'}
function isFlt(t){t=U(t);return t==='double'||t==='float'}
function isArr(t){return t.slice(-2)==='[]'}
function elemOf(t){return t.slice(0,-2)}
function baseOf(t){var i=t.indexOf('<');return i<0?t:t.slice(0,i)}
function gargs(t){var i=t.indexOf('<');if(i<0)return[];var s=t.slice(i+1,-1),d=0,cur='',o=[];for(var k=0;k<s.length;k++){var ch=s[k];if(ch==='<')d++;if(ch==='>')d--;if(ch===','&&d===0){o.push(cur);cur=''}else cur+=ch}if(cur)o.push(cur);return o}
function promote(a,b){a=U(a);b=U(b);if(!RANK[a]||!RANK[b])return 'dyn';if(a==='double'||b==='double')return 'double';if(a==='float'||b==='float')return 'float';if(a==='long'||b==='long')return 'long';return 'int'}
function jsid(n){return RESV[n]?n+'$':n}
var LIBRET={getWidth:'int',getHeight:'int',getX:'int',getY:'int',getKeyCode:'int',getButton:'int',getClickCount:'int',size:'int',ordinal:'int',hashCode:'int',intValue:'int',getRed:'int',getGreen:'int',getBlue:'int',getAlpha:'int',getRGB:'int',stringWidth:'int',getAscent:'int',getDescent:'int',getLeading:'int',getWheelRotation:'int',getModifiersEx:'int',getDelay:'int',indexOf:'int',lastIndexOf:'int',compareTo:'int',compare:'int',length:'int',nextInt:'int',charAt:'char',getKeyChar:'char',nextDouble:'double',nextGaussian:'double',doubleValue:'double',floatValue:'float',nextFloat:'float',nextLong:'long',longValue:'long',getPreciseWheelRotation:'double',
getMessage:'String',toString:'String',getName:'String',name:'String',substring:'String',trim:'String',toUpperCase:'String',toLowerCase:'String',replace:'String',concat:'String',getSimpleName:'String',repeat:'String',strip:'String',
isEmpty:'boolean',contains:'boolean',equals:'boolean',startsWith:'boolean',endsWith:'boolean',isRunning:'boolean',nextBoolean:'boolean',hasNext:'boolean',containsKey:'boolean',equalsIgnoreCase:'boolean',isShiftDown:'boolean',isControlDown:'boolean',
getFont:'Font',getColor:'Color',brighter:'Color',darker:'Color',create:'Graphics2D',createGraphics:'Graphics2D',getFontMetrics:'FontMetrics',deriveFont:'Font'};
var MATHRET={sqrt:'double',sin:'double',cos:'double',tan:'double',atan:'double',atan2:'double',asin:'double',acos:'double',pow:'double',floor:'double',ceil:'double',random:'double',exp:'double',log:'double',log10:'double',toRadians:'double',toDegrees:'double',hypot:'double',cbrt:'double',signum:'double',rint:'double',round:'long',floorMod:'int',floorDiv:'int'};
var STATRET={'System.nanoTime':'long','System.currentTimeMillis':'long','Integer.parseInt':'int','Integer.valueOf':'int','Integer.compare':'int','Integer.bitCount':'int','Integer.signum':'int','Double.parseDouble':'double','Double.valueOf':'double','Double.compare':'int','Long.parseLong':'long','String.valueOf':'String','String.format':'String','String.join':'String','Integer.toString':'String','Double.toString':'String','Integer.toBinaryString':'String','Integer.toHexString':'String','Character.isDigit':'boolean','Character.isLetter':'boolean','Character.toUpperCase':'char','Character.toLowerCase':'char','Color.getHSBColor':'Color','Color.decode':'Color','Character.getNumericValue':'int','Boolean.parseBoolean':'boolean','Objects.hash':'int','Objects.equals':'boolean','Arrays.toString':'String','Arrays.deepToString':'String','Float.parseFloat':'float','Integer.parseInt':'int','Long.valueOf':'long'};
var STATFLD={'Integer.MAX_VALUE':'int','Integer.MIN_VALUE':'int','Long.MAX_VALUE':'long','Long.MIN_VALUE':'long','Double.MAX_VALUE':'double','Double.MIN_VALUE':'double','Float.MAX_VALUE':'float','Math.PI':'double','Math.E':'double','Double.POSITIVE_INFINITY':'double','Double.NEGATIVE_INFINITY':'double','Double.NaN':'double','Character.MAX_VALUE':'char'};
var STATFLDPFX={'KeyEvent.':'int','JFrame.':'int','BasicStroke.':'int','Font.':'int','BufferedImage.':'int','MouseEvent.':'int','InputEvent.':'int','WindowConstants.':'int','AffineTransform.':'int','Cursor.':'int','Arc2D.':'int','AlphaComposite.':'int','JComponent.':'int','KeyStroke.':'dyn'};
var NONCOMP={MouseAdapter:1,MouseMotionAdapter:1,KeyAdapter:1,WindowAdapter:1,ComponentAdapter:1,Object:1,Thread:1,Timer:1,Random:1};
function NP(o){return Object.assign(Object.create(null),o)}
LIBN=NP(LIBN);WIDGETS=NP(WIDGETS);RESV=NP(RESV);STATRES=NP(STATRES);BOX=NP(BOX);RANK=NP(RANK);LIBRET=NP(LIBRET);MATHRET=NP(MATHRET);STATRET=NP(STATRET);STATFLD=NP(STATFLD);STATFLDPFX=NP(STATFLDPFX);
function Comp(ast){this.ast=ast;this.classes=Object.create(null);this.order=[];this.uid=0;this.diags=[];this.out=[];this.statics=[];this.clash={};this.ovl={};this.mainCls=null;this.usesTimer=false}
var C=Comp.prototype;
C.err=function(node,msg,kind){throw JErr(msg,node&&node.line,kind)};
C.tstr=function(tn){
  if(!tn)return 'dyn';
  var n=tn.n,s;
  if(n.indexOf('.')>=0){var seg=n.split('.');while(seg.length>1&&/^[a-z]/.test(seg[0]))seg.shift();
    var last=seg[seg.length-1];
    if(this.classes[last]&&!(LIBN[seg[0]]&&!this.classes[seg[0]]))n=last;else n=seg.join('.')}
  if(n==='var')n='dyn';
  if(WIDGETS[n]&&!this.classes[n])this.err(tn,n+' is not supported by DDS Swing yet (only drawing with JPanel/Graphics2D, Timer and mouse/keyboard events)','unsupported');
  s=n;
  if(tn.args&&tn.args.length&&/^(List|ArrayList|LinkedList|Set|HashSet|Map|HashMap|TreeMap|LinkedHashMap|Queue|Deque|ArrayDeque|Stack|Iterator|Collection)$/.test(n)&&!this.classes[n])s=n+'<'+tn.args.map(function(a){return this.tstr(a)},this).join(',')+'>';
  for(var i=0;i<tn.dims;i++)s+='[]';
  return s;
};
C.isClass=function(n){return !!this.classes[n]};
C.isIface=function(n){var c=this.classes[n];return c&&c.kind==='interface'};
/* ---------- class registry ---------- */
C.register=function(node,outer,opts){
  opts=opts||{};
  var info={name:node.name,node:node,kind:node.kind,ext:node.ext,impls:node.impls||[],fields:Object.create(null),methods:Object.create(null),ctors:[],outer:outer||null,
    isStatic:!outer||!!(node.mods&&node.mods.static)||node.kind!=='class'||(outer&&outer.kind==='interface'),anon:!!node.anon,local:!!opts.local,oVar:opts.oVar||null,enumNames:[],emitted:false,uid:++this.uid};
  if(opts.staticCtx)info.isStatic=true;
  if(this.classes[info.name]&&!node.anon)this.err(node,'duplicate class: '+info.name);
  this.classes[info.name]=info;
  var self=this;
  node.members.forEach(function(m){
    if(m.m==='class'){self.register(m.decl,info)}
  });
  return info;
};
C.fillMembers=function(info){
  var self=this,node=info.node;
  if(info.kind==='enum')node.enumConsts.forEach(function(k){info.fields[k.name]={name:k.name,type:info.name,static:true,enumConst:true};info.enumNames.push(k.name)});
  if(info.kind==='record'){node.recParams.forEach(function(p){info.fields[p.name]={name:p.name,type:self.tstr(p.type),static:false,node:null};(info.methods[p.name]=info.methods[p.name]||[]).push({name:p.name,params:[],ret:self.tstr(p.type),static:false,cls:info.name,varargs:false,acc:true})})}
  node.members.forEach(function(m){
    if(m.m==='field'){info.fields[m.name]={name:m.name,type:self.tstr(m.type),static:m.static,node:m}}
    else if(m.m==='method'){
      var ps=m.params.map(function(p){return self.tstr(p.type)});
      var mi={name:m.name,params:ps,ret:self.tstr(m.ret),static:m.static,cls:info.name,node:m,varargs:m.params.length>0&&m.params[m.params.length-1].varargs,abstract:m.abstract};
      (info.methods[m.name]=info.methods[m.name]||[]).push(mi);
    }else if(m.m==='ctor'){info.ctors.push({params:m.params.map(function(p){return self.tstr(p.type)}),node:m,varargs:m.params.length>0&&m.params[m.params.length-1].varargs,idx:info.ctors.length})}
  });
  if(info.kind==='record'){info.ctors.push({params:node.recParams.map(function(p){return self.tstr(p.type)}),node:null,rec:true,idx:info.ctors.length})}
  if(!info.ctors.length&&info.kind!=='interface')info.ctors.push({params:[],node:null,implicit:true,idx:0});
};
C.allInfos=function(){var o=[],self=this;Object.keys(this.classes).forEach(function(k){o.push(self.classes[k])});return o};
C.superInfo=function(info){return info.ext&&this.classes[info.ext]||null};
C.libSuper=function(info){var c=info,g=0;while(c&&g++<50){if(c.ext&&!this.classes[c.ext]&&c.ext!=='Object')return c.ext;c=c.ext&&this.classes[c.ext]}return null};
C.isSub=function(a,b){if(a===b||b==='Object'||b==='dyn')return true;var g=0,cur=a;while(cur&&g++<60){if(cur===b)return true;var ci=this.classes[cur];if(ci){for(var i=0;i<ci.impls.length;i++)if(this.isSub(ci.impls[i],b))return true;cur=ci.ext}else break}return false};
C.findField=function(info,name){
  var g=0,c=info;
  while(c&&g++<50){if(c.fields[name])return{f:c.fields[name],cls:c};
    for(var i=0;i<c.impls.length;i++){var ic=this.classes[c.impls[i]];if(ic){var r=this.findField(ic,name);if(r)return r}}
    c=c.ext&&this.classes[c.ext]}
  return null;
};
C.findMethods=function(info,name){
  var out=[],g=0,seen={};
  (function walk(c,self){if(!c||g++>200||seen[c.name])return;seen[c.name]=1;
    (c.methods[name]||[]).forEach(function(m){out.push(m)});
    walk(c.ext&&self.classes[c.ext],self);c.impls.forEach(function(i){walk(self.classes[i],self)})})(info,this);
  return out;
};
C.assignScore=function(from,to){
  if(from===to)return 0;
  if(to==='dyn'||from==='dyn')return 1;
  if(to==='Object')return 4;
  var uf=U(from),ut=U(to);
  if(RANK[uf]&&RANK[ut]){if(uf===ut)return 1;if(uf==='char')return RANK[ut]>=3?1+RANK[ut]-2:-1;if(ut==='char')return -1;return RANK[uf]<RANK[ut]?1+(RANK[ut]-RANK[uf])*.1:-1}
  if(uf==='boolean'&&ut==='boolean')return 1;
  if(from==='null')return RANK[to]||to==='boolean'?-1:1;
  if(isArr(from)||isArr(to))return isArr(from)&&isArr(to)?(elemOf(from)===elemOf(to)?0:2):-1;
  var bf=baseOf(from),bt=baseOf(to);
  if(bf===bt)return 0.5;
  if(this.classes[bf]||this.classes[bt]){return this.isSub(bf,bt)?2:-1}
  if(RANK[uf]&&!RANK[ut])return (to==='Number'||to==='Comparable')?3:(LIBN[to]?3:-1);
  if(bf==='String'&&bt!=='String')return (bt==='CharSequence'||bt==='Comparable')?2:(LIBN[bt]?-1:-1);
  if(RANK[ut]&&!RANK[uf]&&LIBN[bf]&&bf!=='Object'&&bf!=='Number')return -1;
  return 2;
};
C.pick=function(cands,argTypes,node){
  var best=null,bs=1e9;
  for(var i=0;i<cands.length;i++){
    var m=cands[i],ps=m.params,sc=0,ok=true;
    if(m.varargs){
      if(argTypes.length<ps.length-1)continue;
      for(var j=0;j<ps.length-1;j++){var s=this.assignScore(argTypes[j],ps[j]);if(s<0){ok=false;break}sc+=s}
      if(!ok)continue;
      if(argTypes.length===ps.length&&(isArr(argTypes[ps.length-1])||argTypes[ps.length-1]==='null')){m.$va=false}else{m.$va=true}
      sc+=5;
    }else{
      if(ps.length!==argTypes.length)continue;
      for(var k=0;k<ps.length;k++){var s2=this.assignScore(argTypes[k],ps[k]);if(s2<0){ok=false;break}sc+=s2}
      if(!ok)continue;
    }
    if(sc<bs){bs=sc;best=m}
  }
  return best;
};
C.mjs=function(m){ /* JS name of a user method */
  var n=jsid(m.name);
  if(this.ovl[m.name]){n=m.name+'$'+m.params.length;if(this.ovl[m.name]===2)n+='$'+m.params.map(function(p){return p.replace(/[^A-Za-z0-9]/g,'_')}).join('_')}
  return n;
};
C.fjs=function(name,isStatic){
  if(this.clash[name])return '$f_'+name;
  if(isStatic&&STATRES[name])return '$s_'+name;
  return jsid(name);
};
/* ---------- scopes ---------- */
function Scope(parent,info,isStatic,fn){this.vars=Object.create(null);this.parent=parent;this.info=info||(parent&&parent.info);this.isStatic=isStatic===undefined?(parent&&parent.isStatic):isStatic;this.fn=fn||(parent&&parent.fn)||null}
Scope.prototype.find=function(n){var s=this;while(s){if(s.vars[n])return s.vars[n];s=s.parent}return null};
Scope.prototype.declare=function(n,t){this.vars[n]={t:t,js:jsid(n)};return this.vars[n]};
/* ---------- type of string conversion ---------- */
C.strOf=function(x){ /* x:{c,t} -> JS expr producing a Java-style string */
  var t=x.t;
  if(t==='String')return '$A.nstr('+x.c+')';
  if(t==='char')return 'String.fromCharCode('+x.c+')';
  if(isFlt(t))return '$A.dstr('+x.c+')';
  if(isIntg(t)||t==='boolean')return '(""+'+x.c+')';
  return '$A.str('+x.c+')';
};
/* ---------- expressions ---------- */
C.ex=function(n,sc){
  var f=this['e_'+n.k];
  if(!f)this.err(n,'unsupported expression: '+n.k,'unsupported');
  return f.call(this,n,sc);
};
C.e_paren=function(n,sc){var r=this.ex(n.e,sc);return{c:'('+r.c+')',t:r.t}};
C.e_lit=function(n){
  if(n.ty==='String')return{c:JSON.stringify(n.v).split(String.fromCharCode(8232)).join('\\u2028').split(String.fromCharCode(8233)).join('\\u2029'),t:'String'};
  if(n.ty==='boolean')return{c:String(n.v),t:'boolean'};
  if(n.ty==='null')return{c:'null',t:'null'};
  var v=n.v;
  return{c:(v<0?'('+v+')':String(v)),t:n.ty};
};
C.e_this=function(n,sc){if(sc.isStatic)this.err(n,'non-static variable this cannot be referenced from a static context');return{c:'this',t:sc.info.name}};
C.e_classlit=function(){return{c:'$A.classLit()',t:'dyn'}};
C.thisFor=function(sc,pred){ /* instance expr for the lexically enclosing class matching pred */
  var e='this',c=sc.info,stat=sc.isStatic;
  while(c){
    if(pred(c)){if(stat&&c===sc.info)return null;return e}
    if(c.isStatic&&!c.anon&&!c.local)return null;
    if(c.anon||c.local){if(!c.oVar||c.oVar==='null')return null;e=c.oVar}else e=e+'.$o';
    c=c.outer;stat=false;
  }
  return null;
};
C.lookupName=function(n,sc){ /* returns {kind:'local'|'field'|'class'|'lib', ...} */
  var v=sc.find(n);if(v)return{kind:'local',v:v};
  var c=sc.info,stat=sc.isStatic;
  while(c){
    var r=this.findField(c,n);
    if(r){return{kind:'field',f:r.f,cls:r.cls,from:c}}
    c=c.outer;
  }
  if(this.classes[n])return{kind:'class',info:this.classes[n]};
  if(LIBN[n])return{kind:'lib',n:n};
  if(WIDGETS[n])this.err(null,n+' is not supported by DDS Swing yet','unsupported');
  return null;
};
C.fieldAccess=function(r,sc,node){
  var f=r.f,js=this.fjs(f.name,f.static);
  if(f.static){return{c:jsid(r.cls.name)+'.'+js,t:f.type}}
  var pred=function(ci){return ci===r.from};
  var th=this.thisFor(sc,pred);
  if(th===null){if(sc.isStatic&&sc.info===r.from)this.err(node,'non-static variable '+f.name+' cannot be referenced from a static context');th='this'}
  return{c:th+'.'+js,t:f.type};
};
C.e_name=function(n,sc){
  var r=this.lookupName(n.n,sc);
  if(!r){
    /* inherited field of a library superclass (e.g. width of Canvas) */
    var c=sc.info,lib=null;while(c&&!lib){lib=this.libSuper(c);if(lib&&NONCOMP[lib])lib=null;c=c.outer}
    if(lib&&n.n==='WHEN_FOCUSED')return{c:'0',t:'int'};if(lib&&n.n==='WHEN_ANCESTOR_OF_FOCUSED_COMPONENT')return{c:'1',t:'int'};if(lib&&n.n==='WHEN_IN_FOCUSED_WINDOW')return{c:'2',t:'int'};
    if(lib&&!/^[A-Z]/.test(n.n)){return{c:(sc.isStatic?'':'this.')+jsid(n.n),t:'dyn'}}
    this.err(n,'cannot find symbol: variable '+n.n);
  }
  if(r.kind==='local')return{c:r.v.js,t:r.v.t};
  if(r.kind==='field')return this.fieldAccess(r,sc,n);
  if(r.kind==='class')return{c:jsid(r.info.name),t:'$class:'+r.info.name};
  return{c:'$A.'+r.n,t:'$lib:'+r.n};
};
C.pkgChain=function(n){ /* java.awt.Color -> 'Color' (a field chain starting at a lowercase unknown name) */
  var parts=[],x=n;
  while(x&&x.k==='field'){parts.unshift(x.n);x=x.o}
  if(x&&x.k==='name'){parts.unshift(x.n);return parts}
  return null;
};
C.e_field=function(n,sc){
  /* package-qualified names */
  var ch=this.pkgChain(n);
  if(ch&&/^(java|javax)$/.test(ch[0])&&!sc.find(ch[0])){
    var k=0;while(k<ch.length&&/^[a-z]/.test(ch[k]))k++;
    if(k<ch.length){var cn=ch[k];var node={k:'name',n:cn,line:n.line};var cur=node;for(var q=k+1;q<ch.length;q++)cur={k:'field',o:cur,n:ch[q],line:n.line};return this.ex(cur,sc)}
  }
  var o=this.ex(n.o,sc);
  if(o.t.indexOf('$class:')===0){
    var ci=this.classes[o.t.slice(7)];
    var r=this.findField(ci,n.n);
    if(r){if(!r.f.static)this.err(n,'non-static variable '+n.n+' cannot be referenced from a static context');return{c:jsid(r.cls.name)+'.'+this.fjs(n.n,true),t:r.f.type}}
    if(this.classes[n.n]&&this.classes[n.n].outer===ci)return{c:jsid(n.n),t:'$class:'+n.n};
    if(n.n==='length')this.err(n,'cannot find symbol: variable length');
    this.err(n,'cannot find symbol: variable '+n.n);
  }
  if(o.t.indexOf('$lib:')===0){
    var ln=o.t.slice(5),key=ln+'.'+n.n,t=STATFLD[key]||'dyn';
    if(t==='dyn')for(var p in STATFLDPFX)if(key.indexOf(p)===0&&/^[A-Z_0-9]+$/.test(n.n))t=STATFLDPFX[p];
    if(LIBN[n.n]&&/^[A-Z]/.test(n.n)&&!/^[A-Z_0-9]+$/.test(n.n)){return{c:o.c+'.'+n.n,t:'$lib:'+ln+'.'+n.n}}
    if(ln==='System'&&(n.n==='out'||n.n==='err'||n.n==='in'))return{c:'$A.System.'+n.n,t:'$sysout'};
    return{c:o.c+'.'+n.n,t:t};
  }
  if(isArr(o.t)){if(n.n==='length')return{c:o.c+'.length',t:'int'};this.err(n,'cannot find symbol: variable '+n.n)}
  var bt=baseOf(o.t);
  if(this.classes[bt]){var rr=this.findField(this.classes[bt],n.n);if(rr)return{c:o.c+'.'+this.fjs(n.n,rr.f.static),t:rr.f.type}}
  if(n.n==='length'&&o.t==='dyn')return{c:o.c+'.length',t:'int'};
  var ft='dyn';if(/^(x|y|width|height)$/.test(n.n)&&/^(Point|Dimension|Rectangle|Point2D\.|Insets)/.test(bt))ft=/^(Point2D|Rectangle2D)/.test(bt)?'double':'int';
  if(o.t==='dyn'&&this.clash[n.n])return{c:o.c+'.$f_'+n.n,t:'dyn'};
  return{c:o.c+'.'+n.n,t:ft};
};
C.e_idx=function(n,sc){
  var o=this.ex(n.o,sc),i=this.ex(n.i,sc);
  var ic=/^[\w$.]+$/.test(o.c)?'$A.ck('+o.c+','+i.c+')':i.c;
  return{c:o.c+'['+ic+']',t:isArr(o.t)?elemOf(o.t):'dyn'};
};
C.e_un=function(n,sc){
  var e=this.ex(n.e,sc);
  if(n.op==='!')return{c:'!'+e.c,t:'boolean'};
  if(n.op==='-')return{c:'(-'+e.c+')',t:RANK[U(e.t)]?(isInt32(e.t)?'int':U(e.t)):'dyn'};
  if(n.op==='+')return{c:'(+'+e.c+')',t:RANK[U(e.t)]?(isInt32(e.t)?'int':U(e.t)):'dyn'};
  return{c:'(~'+e.c+')',t:U(e.t)==='long'?'long':'int'};
};
C.e_pre=function(n,sc){var e=this.ex(n.e,sc);if(U(e.t)==='int'&&/^[\w$.]+$/.test(e.c))return{c:'('+e.c+'=('+e.c+(n.op==='++'?'+':'-')+'1)|0)',t:e.t};return{c:'('+n.op+e.c+')',t:e.t}};
C.e_post=function(n,sc){var e=this.ex(n.e,sc);if(U(e.t)==='int'&&/^[\w$.]+$/.test(e.c)){var u=n.op==='++';return{c:'(('+e.c+'=('+e.c+(u?'+':'-')+'1)|0)'+(u?'-':'+')+'1|0)',t:e.t}}return{c:'('+e.c+n.op+')',t:e.t}};
C.e_cond=function(n,sc){
  var c=this.ex(n.c,sc),a=this.ex(n.a,sc),b=this.ex(n.b,sc),t=a.t;
  if(isNum(a.t)&&isNum(b.t)){t=promote(a.t,b.t);if(a.t==='char'&&b.t==='char')t='char'}
  else if(a.t==='null')t=b.t;else if(a.t!==b.t&&b.t!=='null')t=(a.t==='String'&&b.t==='String')?'String':(this.isSub(a.t,b.t)?b.t:(this.isSub(b.t,a.t)?a.t:'dyn'));
  return{c:'('+c.c+'?'+a.c+':'+b.c+')',t:t};
};
C.e_inst=function(n,sc){
  var e=this.ex(n.e,sc),t=this.tstr(n.type),c;
  c='$A.inst('+e.c+','+this.classRef(t)+')';
  if(n.bind){var v=sc.declare(n.bind,t);if(sc.fn)sc.fn.hoist.push(v.js);return{c:'('+c+'&&(('+v.js+'='+e.c+'),true))',t:'boolean'}}
  return{c:c,t:'boolean'};
};
C.classRef=function(t){
  t=baseOf(t);
  if(isArr(t))return '"array"';
  if(this.classes[t])return jsid(t);
  if(t==='String'||t==='Integer'||t==='Double'||t==='Long'||t==='Float'||t==='Boolean'||t==='Character'||t==='Number'||t==='Short'||t==='Byte'||t==='Object')return '"'+t+'"';
  return '$A.'+t;
};
C.e_cast=function(n,sc){
  var e=this.ex(n.e,sc),t=this.tstr(n.type);
  if(n.e.k==='lambda')return{c:e.c,t:t};
  var from=U(e.t);
  switch(t){
    case 'int':return{c:(isInt32(from)?e.c:(from==='long'?'('+e.c+'|0)':'$A.d2i('+e.c+')')),t:'int'};
    case 'long':return{c:(isIntg(from)?e.c:'$A.d2l('+e.c+')'),t:'long'};
    case 'short':return{c:'(('+(isIntg(from)?e.c:'$A.d2i('+e.c+')')+')<<16>>16)',t:'short'};
    case 'byte':return{c:'(('+(isIntg(from)?e.c:'$A.d2i('+e.c+')')+')<<24>>24)',t:'byte'};
    case 'char':return{c:'(('+(isIntg(from)?e.c:'$A.d2i('+e.c+')')+')&65535)',t:'char'};
    case 'double':case 'float':case 'Double':case 'Float':return{c:e.c,t:U(t)};
    case 'boolean':case 'Boolean':return{c:e.c,t:'boolean'};
  }
  return{c:e.c,t:t};
};
C.e_bin=function(n,sc){
  var op=n.op,l=this.ex(n.l,sc),r=this.ex(n.r,sc);
  if(op==='&&'||op==='||')return{c:'('+l.c+op+r.c+')',t:'boolean'};
  if(op==='+'&&(l.t==='String'||r.t==='String'))return{c:'('+this.strOf(l)+'+'+this.strOf(r)+')',t:'String'};
  if(op==='+'&&(l.t==='dyn'||r.t==='dyn')&&!isNum(l.t)&&!isNum(r.t)){return{c:'$A.add('+l.c+','+r.c+')',t:'dyn'}}
  if(op==='+'&&(l.t==='dyn'&&isNum(r.t)||r.t==='dyn'&&isNum(l.t))){return{c:'$A.add('+l.c+','+r.c+')',t:isFlt(r.t)||isFlt(l.t)?'double':'dyn'}}
  if(op==='=='||op==='!='){
    var jo=(l.t==='null'||r.t==='null')?op:op+'=';
    return{c:'('+l.c+jo+r.c+')',t:'boolean'};
  }
  if(op==='<'||op==='>'||op==='<='||op==='>=')return{c:'('+l.c+op+r.c+')',t:'boolean'};
  if((op==='&'||op==='|'||op==='^')&&U(l.t)==='boolean')return{c:'(!!('+l.c+op+r.c+'))',t:'boolean'};
  var t=promote(l.t,r.t);
  if(t==='dyn'){if(isFlt(l.t)||isFlt(r.t))t='double'}
  if(op==='<<'||op==='>>'||op==='>>>'){return{c:'('+l.c+op+r.c+')',t:U(l.t)==='long'?'long':'int'}}
  if(op==='/'){
    if(isIntg(l.t)&&isIntg(r.t))return{c:'$A.idiv('+l.c+','+r.c+')',t:t};
    return{c:'('+l.c+'/'+r.c+')',t:t};
  }
  if(op==='%'){
    if(isIntg(l.t)&&isIntg(r.t))return{c:'$A.imod('+l.c+','+r.c+')',t:t};
    return{c:'('+l.c+'%'+r.c+')',t:t};
  }
  if(t==='int'&&(op==='+'||op==='-'))return{c:'(('+l.c+op+r.c+')|0)',t:'int'};
  if(t==='int'&&op==='*')return{c:'Math.imul('+l.c+','+r.c+')',t:'int'};
  return{c:'('+l.c+op+r.c+')',t:t};
};
C.e_assign=function(n,sc){
  var op=n.op,l=this.ex(n.l,sc),r;
  if(n.r.k==='arrinit'){r=this.e_arrinit(n.r,sc,l.t)}else r=this.ex(n.r,sc,l.t);
  if(op==='='){
    return{c:'('+l.c+'='+this.coerce(r,l.t)+')',t:l.t};
  }
  var bop=op.slice(0,-1),lt=U(l.t),simple=/^[A-Za-z_$][\w$.]*$/.test(l.c);
  if(bop==='+'&&l.t==='String')return{c:'('+l.c+'='+'$A.nstr('+l.c+')+'+this.strOf(r)+')',t:'String'};
  if(RANK[lt]&&simple){
    var rb=bop==='/'&&isIntg(lt)&&isIntg(r.t)?'$A.idiv('+l.c+','+r.c+')':'('+l.c+bop+r.c+')';
    if(isIntg(lt)&&!(bop==='/'&&isIntg(r.t))){
      if(isInt32(lt)&&(isFlt(r.t)||r.t==='dyn'))rb='$A.d2i('+rb+')';
      else if(lt==='int'&&isIntg(r.t)&&(bop==='+'||bop==='-'))rb='('+rb+'|0)';
      else if(lt==='int'&&bop==='*'&&isIntg(r.t))rb='Math.imul('+l.c+','+r.c+')';
      else if(lt==='long'&&(isFlt(r.t)||r.t==='dyn'))rb='$A.d2l('+rb+')';
      else if(lt==='char')rb='('+rb+'&65535)';
      else if(lt==='short')rb='('+rb+'<<16>>16)';
      else if(lt==='byte')rb='('+rb+'<<24>>24)';
    }
    if(bop==='%'&&isIntg(lt)&&isIntg(r.t))rb='$A.imod('+l.c+','+r.c+')';
    return{c:'('+l.c+'='+rb+')',t:l.t};
  }
  if(U(l.t)==='boolean'&&(bop==='&'||bop==='|'||bop==='^')&&simple)return{c:'('+l.c+'=!!('+l.c+bop+r.c+'))',t:'boolean'};
  return{c:'('+l.c+op+r.c+')',t:l.t};
};
C.coerce=function(r,to){ /* implicit widening conversions (char/int->double no-op); int division stays */
  return r.c;
};
C.e_arrinit=function(n,sc,hint){
  var t=n.type?this.tstr(n.type):(hint||'dyn[]'),et=isArr(t)?elemOf(t):'dyn',self=this;
  return{c:'['+n.elems.map(function(e){var x=e.k==='arrinit'?self.e_arrinit(e,sc,et):self.ex(e,sc);return x.c}).join(',')+']',t:t};
};
C.e_newarr=function(n,sc){
  var et=this.tstr({n:n.type.n,args:n.type.args,dims:0,line:n.line}),total=n.dimsE.length+n.extra,self=this;
  var full=et;for(var i=0;i<total;i++)full+='[]';
  if(n.init){return{c:this.e_arrinit(n.init,sc,full).c,t:full}}
  var dims=n.dimsE.map(function(d){return self.ex(d,sc).c});
  var leaf=n.extra>0?'null':(PRIMS[et]?(et==='boolean'?'false':'0'):'null');
  if(PRIMS[et]&&n.extra===0&&dims.length===1&&et!=='boolean'&&et!=='long'&&et!=='char')return{c:'$A.newArr1('+dims[0]+','+leaf+')',t:full};
  return{c:'$A.newArr(['+dims.join(',')+'],'+leaf+')',t:full};
};
C.e_lambda=function(n,sc){
  var s=new Scope(sc,sc.info,sc.isStatic,{hoist:[],lambda:true}),self=this;
  var ps=n.params.map(function(p){var v=s.declare(p.name,p.type?self.tstr(p.type):'dyn');return v.js});
  var body;
  if(n.body.k==='block'){var b=this.block(n.body,s,true);body='{'+(s.fn.hoist.length?'let '+s.fn.hoist.join(',')+';':'')+b+'}'}
  else{var e=this.ex(n.body,s);body='('+e.c+')';if(s.fn.hoist.length)body='{let '+s.fn.hoist.join(',')+';return '+e.c+'}'}
  return{c:'(('+ps.join(',')+')=>'+body+')',t:'$lambda'};
};
C.e_mref=function(n,sc){
  var self=this;
  if(n.o.k==='super')return{c:'((...a)=>super.'+jsid(n.n)+'(...a))',t:'$lambda'};
  if(n.o.k==='type'){return{c:'((n)=>$A.newArr1(n,null))',t:'$lambda'}}
  var o=this.ex(n.o,sc);
  if(o.t.indexOf('$class:')===0){
    var nm=o.t.slice(7);
    if(n.n==='new')return{c:'((...a)=>new '+jsid(nm)+'().$c0(...a))',t:'$lambda'};
    var ms=this.findMethods(this.classes[nm],n.n);
    if(ms.length&&ms[0].static)return{c:jsid(nm)+'.'+this.mjs(ms[0]),t:'$lambda'};
    return{c:'((o,...a)=>o.'+(ms.length?this.mjs(ms[0]):jsid(n.n))+'(...a))',t:'$lambda'};
  }
  if(o.t.indexOf('$lib:')===0){return{c:'$A.mref('+o.c+',"'+n.n+'")',t:'$lambda'}}
  return{c:'((...a)=>$A.m('+o.c+',"'+n.n+'",...a))',t:'$lambda'};
};
C.args=function(args,sc){var self=this,as=args.map(function(a){return self.ex(a,sc)});return as};
C.mapArgs=function(m,as){ /* apply varargs packing */
  var cs=as.map(function(a){return a.c});
  if(m&&m.varargs&&m.$va){var k=m.params.length-1;cs=cs.slice(0,k).concat(['['+cs.slice(k).join(',')+']'])}
  return cs.join(',');
};
C.e_new=function(n,sc){
  var t=this.tstr(n.type),bt=baseOf(t),as=this.args(n.args,sc),self=this;
  if(n.body){return this.anon(n,t,as,sc)}
  var ci=this.classes[bt];
  if(ci){
    if(ci.kind==='interface'||ci.node.mods.abstract)this.err(n,ci.name+' is abstract; cannot be instantiated');
    var ctor=this.pick(ci.ctors,as.map(function(a){return a.t}),n);
    if(!ctor)this.err(n,'constructor '+ci.name+' in class '+ci.name+' cannot be applied to given types');
    var outerArg='';
    if(!ci.isStatic){
      if(n.outer){outerArg=this.ex(n.outer,sc).c}
      else{var th=this.thisFor(sc,function(c){return c===ci.outer||self.isSub(c.name,ci.outer.name)});outerArg=th===null?'null':th}
    }
    if(ci.local&&ci.oVar){}
    return{c:'new '+jsid(ci.name)+'('+outerArg+').$c'+ctor.idx+'('+this.mapArgs(ctor,as)+')',t:t};
  }
  if(WIDGETS[bt])this.err(n,bt+' is not supported by DDS Swing yet','unsupported');
  if(!LIBN[bt]&&bt.indexOf('.')<0)this.err(n,'cannot find symbol: class '+bt);
  var lib=bt;
  if(lib==='Color'&&as.some(function(a){return a.t==='float'}))return{c:'$A.Color.fromFloat('+as.map(function(a){return a.c}).join(',')+')',t:'Color'};
  if(lib==='Timer')this.usesTimer=true;
  var path=lib.split('.').map(function(p,i){return i===0?'$A.'+p:'.'+p}).join('');
  var ty=t;if(lib==='Random'||lib==='Color'||lib==='Font'||lib==='Point'||lib==='Dimension')ty=lib;
  return{c:'new '+path+'('+as.map(function(a){return a.c}).join(',')+')',t:ty};
};
/* anonymous classes: build a class expression inside an IIFE */
C.anon=function(n,t,as,sc){
  var bt=baseOf(t),node=n.body,id=++this.uid,name='$Anon'+id,oVar='$o'+id;
  node.name=name;node.ext=bt;
  var isIf=this.isIface(bt)||(!this.classes[bt]&&/^(Runnable|Comparable|Comparator|Callable|Iterator|Iterable|Function|BiFunction|Supplier|Consumer|BiConsumer|Predicate|BiPredicate|UnaryOperator|BinaryOperator|ActionListener|MouseListener|MouseMotionListener|KeyListener|MouseWheelListener|WindowListener|ComponentListener|Cloneable|Serializable|AutoCloseable|Shape|Stroke|Paint|Composite|LayoutManager|ImageObserver)$/.test(bt));
  if(isIf){node.ext=null;node.impls=[bt]}
  var info=this.register(node,sc.info,{local:true,oVar:oVar,staticCtx:sc.isStatic});
  info.anon=true;info.isStatic=!!sc.isStatic;if(sc.isStatic)info.oVar='null';
  this.fillMembers(info);
  var code=this.classCode(info,sc,{anonArgs:as,anonSuperCtor:true});
  var superCtor='';
  return{c:'(()=>{const '+oVar+'='+(sc.isStatic?'null':'this')+';'+code.decl+code.stat+'return new '+name+'('+(sc.isStatic?'null':'this')+').$ca('+as.map(function(a){return a.c}).join(',')+')})()',t:isIf?bt:bt};
};
/* ---------- calls ---------- */
C.e_call=function(n,sc){
  var self=this,name=n.n;
  if(n.o&&n.o.k==='super'){
    var as0=this.args(n.args,sc),sup=this.superInfo(sc.info),m0=null;
    if(sup){var ms=this.findMethods(sup,name);m0=this.pick(ms,as0.map(function(a){return a.t}),n)}
    var jn=m0?this.mjs(m0):jsid(name);
    if(!m0&&!sup&&sc.info.impls.length){/* interface default */}
    return{c:'super.'+jn+'('+(m0?this.mapArgs(m0,as0):as0.map(function(a){return a.c}).join(','))+')',t:m0?m0.ret:(name==='toString'?'String':(name==='hashCode'?'int':(name==='equals'?'boolean':'dyn')))};
  }
  if(!n.o){ /* unqualified */
    var c=sc.info;
    var as=this.args(n.args,sc),found=null,from=null;
    var cc=c;
    while(cc){
      var ms2=this.findMethods(cc,name);
      if(ms2.length){var pm=this.pick(ms2,as.map(function(a){return a.t}),n);if(!pm)this.err(n,'method '+name+' cannot be applied to given types');found=pm;from=cc;break}
      cc=cc.outer;
    }
    if(found){
      var js=this.mjs(found),args=this.mapArgs(found,as);
      if(found.static){var owner=found.cls;return{c:jsid(owner)+'.'+js+'('+args+')',t:found.ret}}
      var th=this.thisFor(sc,function(ci){return ci===from});
      if(th===null){this.err(n,'non-static method '+name+'('+found.params.join(',')+') cannot be referenced from a static context')}
      return{c:th+'.'+js+'('+args+')',t:found.ret};
    }
    /* inherited library method (JPanel.setPreferredSize etc.) */
    var c2=sc.info,lib=null,st=sc.isStatic;while(c2&&!lib){lib=this.libSuper(c2);if(lib&&NONCOMP[lib])lib=null;if(!lib)c2=c2.outer}
    if(lib||(sc.info&&sc.info.anon&&false)){
      var th2=this.thisFor(sc,function(ci){return ci===c2});
      var rt=LIBRET[name]||'dyn';
      return{c:(th2===null?'this':th2)+'.'+jsid(name)+'('+as.map(function(a){return a.c}).join(',')+')',t:rt};
    }
    if(['getClass','hashCode','toString','equals'].indexOf(name)>=0&&!sc.isStatic){return{c:'this.'+name+'('+as.map(function(a){return a.c}).join(',')+')',t:LIBRET[name]||'dyn'}}
    this.err(n,'cannot find symbol: method '+name+'('+as.map(function(a){return a.t}).join(',')+')');
  }
  /* qualified */
  var o=this.ex(n.o,sc),as1=this.args(n.args,sc),ac=as1.map(function(a){return a.c}).join(',');
  if(o.t.indexOf('$class:')===0){
    var ci=this.classes[o.t.slice(7)],ms3=this.findMethods(ci,name);
    if(ci.kind==='enum'&&(name==='values'||name==='valueOf')&&!ms3.length)return{c:jsid(ci.name)+'.'+name+'('+ac+')',t:name==='values'?ci.name+'[]':ci.name};
    var pm2=this.pick(ms3,as1.map(function(a){return a.t}),n);
    if(!pm2)this.err(n,'cannot find symbol: method '+name+'('+as1.map(function(a){return a.t}).join(',')+')');
    if(!pm2.static)this.err(n,'non-static method '+name+'() cannot be referenced from a static context');
    return{c:jsid(pm2.cls)+'.'+this.mjs(pm2)+'('+this.mapArgs(pm2,as1)+')',t:pm2.ret};
  }
  if(o.t.indexOf('$lib:')===0){
    var ln=o.t.slice(5),key=ln+'.'+name;
    if(ln==='System'){
      if(name==='nanoTime'||name==='currentTimeMillis')return{c:'$A.System.'+name+'()',t:'long'};
    }
    if(ln==='Math'||ln==='StrictMath'){
      var ty=MATHRET[name];
      if(!ty){if(name==='abs'||name==='max'||name==='min'){ty=as1.reduce(function(acc,a){return acc===null?U(a.t):promote(acc,a.t)},null)||'dyn';if(ty==='char'||ty==='short'||ty==='byte')ty='int'}else ty='dyn'}
      if(name==='round'){ty=(as1[0]&&U(as1[0].t)==='float')?'int':'long'}
      if(name==='floorMod'||name==='floorDiv'){ty=as1.length&&U(as1[0].t)==='long'?'long':'int'}
      return{c:'$A.Math.'+name+'('+ac+')',t:ty};
    }
    if(ln==='String'&&name==='valueOf'&&as1.length===1)return{c:this.strOf(as1[0]),t:'String'};
    if(ln==='Color'&&name==='getHSBColor')return{c:'$A.Color.getHSBColor('+ac+')',t:'Color'};
    if(ln==='Arrays'&&(name==='toString')&&as1.length===1&&/^(double|float)\[\]$/.test(as1[0].t))return{c:'$A.Arrays.toStringD('+ac+')',t:'String'};
    if(ln==='Thread'&&name==='sleep')this.err(n,'Thread.sleep() game loops are not supported by DDS Swing yet. Use a javax.swing.Timer to animate instead.','unsupported');
    if(ln.indexOf('.')<0&&!LIBN[ln])this.err(n,'cannot find symbol: '+ln);
    var rt2=STATRET[key]||'dyn';
    if(/^(Integer|Long|Double|Float|Short|Byte|Character|Boolean)$/.test(ln)&&name==='valueOf')rt2=U(ln);
    var lp=ln.split('.').map(function(p,i){return i===0?'$A.'+p:'.'+p}).join('');
    return{c:lp+'.'+jsid(name)+'('+ac+')',t:rt2};
  }
  if(o.t==='$sysout'){
    var which=(n.o.n==='err')?'err':'out';
    if(name==='println'){return{c:'$A.System.'+which+'.println('+(as1.length?this.strOf(as1[0]):'""')+')',t:'void'}}
    if(name==='print'){return{c:'$A.System.'+which+'.print('+(as1.length?this.strOf(as1[0]):'""')+')',t:'void'}}
    return{c:'$A.System.'+which+'.'+name+'('+ac+')',t:'void'};
  }
  /* instance call */
  var bt=baseOf(o.t);
  if(isArr(o.t)){
    if(name==='clone')return{c:o.c+'.slice()',t:o.t};
    if(name==='length')this.err(n,'cannot find symbol: method length()');
    return{c:'$A.m('+o.c+',"'+name+'"'+(ac?','+ac:'')+')',t:'dyn'};
  }
  var ci2=this.classes[bt];
  if(ci2){
    var ms4=this.findMethods(ci2,name);
    if(ms4.length){
      var pm3=this.pick(ms4,as1.map(function(a){return a.t}),n);
      if(!pm3)this.err(n,'method '+name+' in class '+ci2.name+' cannot be applied to given types');
      var viaM=ci2.kind==='interface';
      if(pm3.static)return{c:jsid(pm3.cls)+'.'+this.mjs(pm3)+'('+this.mapArgs(pm3,as1)+')',t:pm3.ret};
      if(viaM)return{c:'$A.m('+o.c+',"'+this.mjs(pm3)+'"'+(as1.length?','+this.mapArgs(pm3,as1):'')+')',t:pm3.ret};
      return{c:o.c+'.'+this.mjs(pm3)+'('+this.mapArgs(pm3,as1)+')',t:pm3.ret};
    }
    if(ci2.kind==='enum'){
      if(name==='ordinal')return{c:o.c+'.ordinal()',t:'int'};if(name==='name'||name==='toString')return{c:o.c+'.'+name+'()',t:'String'};
      if(name==='compareTo')return{c:o.c+'.compareTo('+ac+')',t:'int'};
    }
    var lib2=this.libSuper(ci2);
    if(!lib2&&['equals','hashCode','toString','getClass'].indexOf(name)<0&&ci2.kind!=='interface'&&!(ci2.kind==='enum'))this.err(n,'cannot find symbol: method '+name+'('+as1.map(function(a){return a.t}).join(',')+')');
    return{c:o.c+'.'+jsid(name)+'('+ac+')',t:LIBRET[name]||'dyn'};
  }
  /* String fast paths */
  if(o.t==='String'){
    if(name==='length'&&!as1.length)return{c:o.c+'.length',t:'int'};
    if(name==='charAt')return{c:o.c+'.charCodeAt('+ac+')',t:'char'};
    if(name==='equals'&&as1.length===1)return{c:'('+o.c+'==='+as1[0].c+')',t:'boolean'};
  }
  var rt=LIBRET[name]||'dyn';
  if(bt==='String'&&(name==='indexOf'||name==='lastIndexOf'||name==='compareTo'||name==='length'))rt='int';
  if(/^(ArrayList|List|LinkedList|Stack|Queue|Deque|ArrayDeque|Collection)$/.test(bt)){var ga=gargs(o.t);if(ga.length&&(name==='get'||name==='remove'&&as1[0]&&isIntg(as1[0].t)||name==='getFirst'||name==='getLast'||name==='peek'||name==='poll'||name==='pop'||name==='removeFirst'||name==='removeLast'||name==='peekFirst'||name==='peekLast'||name==='pollFirst'||name==='pollLast'||name==='element'))rt=ga[0];if(name==='get'&&!ga.length)rt='dyn'}
  if(/^(Map|HashMap|TreeMap|LinkedHashMap)$/.test(bt)){var gm=gargs(o.t);if(gm.length===2&&(name==='get'||name==='getOrDefault'||name==='put'||name==='remove'))rt=gm[1]}
  if(bt==='Random'&&name==='nextInt')rt='int';
  if(this.classes[bt]===undefined&&(bt==='Color'||bt==='Graphics2D'||bt==='Graphics'||LIBN[bt]&&bt!=='Object'&&bt!=='String'&&!/^(Integer|Double|Long|Float|Short|Byte|Character|Boolean|Number|Runnable|Comparable|Comparator|Function|BiFunction|Supplier|Consumer|BiConsumer|Predicate|BiPredicate|UnaryOperator|BinaryOperator|Callable|Iterator|Iterable|CharSequence|ActionListener|MouseListener|MouseMotionListener|KeyListener|MouseWheelListener|WindowListener|ComponentListener|Collection|List|ArrayList|Map|HashMap|Set|HashSet|Stack|Queue|Deque|LinkedList|ArrayDeque|TreeMap|LinkedHashMap|TreeSet|LinkedHashSet|StringBuilder|StringBuffer|Shape|Paint|Stroke|Composite)$/.test(bt))){
    return{c:o.c+'.'+jsid(name)+'('+ac+')',t:rt};
  }
  if(name==='equals'&&as1.length===1&&o.t!=='dyn'&&isNum(o.t)===false&&false){}
  return{c:'$A.m('+o.c+',"'+name+'"'+(ac?','+ac:'')+')',t:rt};
};
/* ---------- statements ---------- */
C.block=function(b,sc,noScope){
  var s=noScope?sc:new Scope(sc),self=this,out=[];
  b.stmts.forEach(function(st){out.push(self.stmt(st,s))});
  return out.join('');
};
C.defVal=function(t){if(t==='boolean')return 'false';if(RANK[t])return '0';return 'null'};
C.stmt=function(n,sc){
  var f=this['s_'+n.k];
  if(!f)this.err(n,'unsupported statement: '+n.k,'unsupported');
  return f.call(this,n,sc);
};
C.s_empty=function(){return ';'};
C.s_block=function(n,sc){return '{'+this.block(n,sc)+'}'};
C.s_expr=function(n,sc){
  if(n.e.k==='ctorcall')this.err(n,'call to '+(n.e.sup?'super':'this')+' must be first statement in constructor');
  var e=this.ex(n.e,sc);return e.c+';';
};
C.s_local=function(n,sc){
  var self=this,out=[];
  n.decls.forEach(function(d){
    var t=d.type?self.tstr(d.type):null,init='';
    if(d.init){
      var r=d.init.k==='arrinit'?self.e_arrinit(d.init,sc,t):self.ex(d.init,sc);
      if(!t){t=r.t;if(t==='null'||t==='$lambda'||t.indexOf('$')===0)t='dyn'}
      init='='+self.coerce(r,t);
    }else if(!t)self.err(n,"cannot infer type for local variable "+d.name);
    if(sc.vars[d.name])self.err(n,'variable '+d.name+' is already defined');
    var v=sc.declare(d.name,t);
    out.push('let '+v.js+init+';');
  });
  return out.join('');
};
C.s_if=function(n,sc){
  var c=this.ex(n.c,sc);
  return 'if('+c.c+')'+this.sub(n.a,sc)+(n.b?'else '+this.sub(n.b,sc):'');
};
C.sub=function(st,sc){var s=new Scope(sc);var c=this.stmt(st,s);return st.k==='block'?c:'{'+c+'}'};
C.s_while=function(n,sc){return 'while('+this.ex(n.c,sc).c+')'+this.sub(n.body,sc)};
C.s_do=function(n,sc){var b=this.sub(n.body,sc);return 'do'+b+'while('+this.ex(n.c,sc).c+');'};
C.s_for=function(n,sc){
  var s=new Scope(sc),self=this,init='';
  if(n.init.length){
    if(n.init[0].k==='local'){var l=this.s_local(n.init[0],s);init=l.replace(/;$/,'').replace(/;let /g,',')}
    else init=n.init.map(function(x){return self.ex(x.e,s).c}).join(',');
  }
  var c=n.c?this.ex(n.c,s).c:'',u=n.upd.map(function(x){return self.ex(x,s).c}).join(',');
  return 'for('+init+';'+c+';'+u+')'+this.sub(n.body,s);
};
C.s_foreach=function(n,sc){
  var s=new Scope(sc),e=this.ex(n.e,sc),t=n.type?this.tstr(n.type):null;
  if(!t){t=isArr(e.t)?elemOf(e.t):(gargs(e.t)[0]||'dyn')}
  var v=s.declare(n.name,t);
  var it=isArr(e.t)?e.c:'$A.iter('+e.c+')';
  return 'for(let '+v.js+' of '+it+')'+this.sub(n.body,s);
};
C.s_ret=function(n,sc){return n.e?'return '+this.ex(n.e,sc).c+';':'return;'};
C.s_brk=function(n){return n.label?'break '+n.label+';':'break;'};
C.s_cont=function(n){return n.label?'continue '+n.label+';':'continue;'};
C.s_throw=function(n,sc){return 'throw '+this.ex(n.e,sc).c+';'};
C.s_labeled=function(n,sc){return n.label+':'+this.stmt(n.s,sc)};
C.s_localclass=function(n,sc){
  var id=++this.uid,oVar='$o'+id,d=n.decl;
  var info=this.register(d,sc.info,{local:true,oVar:oVar,staticCtx:sc.isStatic});
  info.isStatic=!!sc.isStatic;if(sc.isStatic)info.oVar='null';
  var self=this;
  (function walk(i){i.node.members.forEach(function(m){if(m.m==='class'){var ci=self.classes[m.decl.name];if(ci){walk(ci)}}})})(info);
  this.fillMembers(info);
  Object.keys(this.classes).forEach(function(k){var c=self.classes[k];if(c.outer===info&&!c.filled){c.filled=1;self.fillMembers(c)}});
  var code=this.classCode(info,sc,{});
  var nested='';
  return 'const '+oVar+'='+(sc.isStatic?'null':'this')+';'+code.decl+code.stat;
};
C.s_try=function(n,sc){
  var self=this,s=new Scope(sc),pre='',post='';
  n.res.forEach(function(r){if(r.k==='local'){pre+=self.s_local(r,s);post+='try{'+r.decls.map(function(d){var v=s.find(d.name);return 'if('+v.js+'&&'+v.js+'.close)'+v.js+'.close();'}).join('')+'}catch($x){}'}});
  var body=this.block(n.body,s),out='try{'+body+'}';
  if(n.catches.length){
    var cs='catch($e){$e=$A.wrap($e);',first=true;
    n.catches.forEach(function(c){
      var cs2=new Scope(sc);
      var v=cs2.declare(c.name,c.types.length===1?self.tstr({n:c.types[0],dims:0}):'Throwable');
      var cond=c.types.map(function(t){var tt=self.tstr({n:t,dims:0});return '$e instanceof '+(self.classes[baseOf(tt)]?jsid(baseOf(tt)):'$A.'+(LIBN[baseOf(tt)]?baseOf(tt):(function(){self.err(n,'cannot find symbol: class '+t)})()))}).join('||');
      if(c.types.some(function(t){return t==='Throwable'}))cond='true';
      cs+=(first?'':'else ')+'if('+cond+'){let '+v.js+'=$e;'+self.block(c.body,cs2,true)+'}';first=false});
    cs+='else throw $e;}';
    out+=cs;
  }
  if(n.fin)out+='finally{'+this.block(n.fin,new Scope(sc),true)+(post?'':'')+'}';
  else if(post)out+='finally{'+post+'}';
  return pre?('{'+pre+out+(n.fin&&post?'':'')+'}'):out;
};
C.s_switch=function(n,sc){
  var self=this,e=this.ex(n.e,sc),s=new Scope(sc),out='switch('+e.c+'){';
  var enumCls=this.classes[baseOf(e.t)]&&this.classes[baseOf(e.t)].kind==='enum'?this.classes[baseOf(e.t)]:null;
  n.cases.forEach(function(c){
    var labs=c.labels.map(function(l){
      if(l.k==='name'&&(enumCls||!sc.find(l.n))){
        var ec=enumCls;
        if(!ec){Object.keys(self.classes).forEach(function(k){var ci=self.classes[k];if(ci.kind==='enum'&&ci.enumNames.indexOf(l.n)>=0&&!ec)ec=ci})}
        if(ec&&ec.enumNames.indexOf(l.n)>=0)return jsid(ec.name)+'.'+l.n;
      }
      return self.ex(l,s).c;
    });
    labs.forEach(function(l){out+='case '+l+':'});
    if(c.isDef)out+='default:';
    var body=c.body.map(function(b){return self.stmt(b,s)}).join('');
    if(n.arrow)out+='{'+body+'break;}';else out+=body;
  });
  return out+'}';
};
/* ---------- classes ---------- */
C.mkScope=function(info,isStatic,encl){
  var fn={hoist:[]};
  var s=encl?new Scope(encl,info,isStatic,fn):new Scope(null,info,isStatic,fn);
  s.fn=fn;s.info=info;s.isStatic=isStatic;
  return s;
};
C.ctorBody=function(info,ctor,encl,opts){
  var self=this,node=ctor.node,body='';
  var sc=this.mkScope(info,false,encl),ps=[];
  if(node){node.params.forEach(function(p,i){ps.push(sc.declare(p.name,ctor.params[i]).js)})}
  var stmts=node?node.body.stmts.slice():[],first=stmts[0],call=null,skipFi=false;
  if(first&&first.k==='expr'&&first.e.k==='ctorcall'){call=first.e;stmts.shift()}
  var sup=this.superInfo(info),pre='';
  if(call&&!call.sup){
    var as=this.args(call.args,sc),pm=this.pick(info.ctors,as.map(function(a){return a.t}),call);
    if(!pm)this.err(call,'constructor '+info.name+' cannot be applied to given types');
    pre='this.$c'+pm.idx+'('+this.mapArgs(pm,as)+');';skipFi=true;
  }else{
    var as2=call?this.args(call.args,sc):[];
    if(sup){
      var sp=this.pick(sup.ctors,as2.map(function(a){return a.t}),call||node||info.node);
      if(!sp)this.err(call||node||info.node,'constructor '+sup.name+' in class '+sup.name+' cannot be applied to given types');
      pre='super.$c'+sp.idx+'('+this.mapArgs(sp,as2)+');';
    }else pre='this.$super('+as2.map(function(a){return a.c}).join(',')+');';
  }
  var fi=skipFi?'':'this.$fi_'+info.name.replace(/[^\w$]/g,'_')+'();';
  var out=[];stmts.forEach(function(st){out.push(self.stmt(st,sc))});
  var rec='';
  if(ctor.rec){rec=info.node.recParams.map(function(p){return 'this.'+self.fjs(p.name,false)+'='+jsid(p.name)+';'}).join('');ps=info.node.recParams.map(function(p){return jsid(p.name)})}
  var hoist=sc.fn.hoist.length?'let '+sc.fn.hoist.join(',')+';':'';
  return '('+ps.join(',')+'){'+hoist+pre+rec+fi+out.join('')+'return this;}';
};
C.classCode=function(info,encl,opts){
  opts=opts||{};
  var self=this,node=info.node,jn=jsid(info.name),isEnum=info.kind==='enum',stat=[],body=[],extra='';
  var base;
  if(info.kind==='interface')base='$A.JObject';
  else if(isEnum)base='$A.JEnum';
  else if(info.ext){
    if(this.classes[info.ext])base=jsid(info.ext);
    else if(WIDGETS[info.ext])this.err(node,info.ext+' is not supported by DDS Swing yet','unsupported');
    else if(info.ext==='Thread')this.err(node,'threads are not supported by DDS Swing yet','unsupported');
    else if(LIBN[info.ext])base='$A.'+info.ext;
    else this.err(node,'cannot find symbol: class '+info.ext);
  }else base='$A.JObject';
  var sid=info.name.replace(/[^\w$]/g,'_');
  body.push('constructor($o){super($o);'+(!info.isStatic&&!info.anon&&!info.local?'this.$o=$o;':'')+'}');
  /* field initialisers */
  var fiDef=[],fiInit=[];
  node.members.forEach(function(m){
    if(m.m==='field'&&!m.static)fiDef.push('this.'+self.fjs(m.name,false)+'='+self.defVal(self.tstr(m.type))+';');
  });
  if(info.kind==='record')node.recParams.forEach(function(p){fiDef.push('this.'+self.fjs(p.name,false)+'='+self.defVal(self.tstr(p.type))+';')});
  var fsc=this.mkScope(info,false,encl);
  node.members.forEach(function(m){
    if(m.m==='field'&&!m.static&&m.init){
      var t=self.tstr(m.type),r=m.init.k==='arrinit'?self.e_arrinit(m.init,fsc,t):self.ex(m.init,fsc);
      fiInit.push('this.'+self.fjs(m.name,false)+'='+self.coerce(r,t)+';');
    }else if(m.m==='init'&&!m.static){fiInit.push('{'+self.block(m.body,fsc)+'}')}
  });
  var fh=fsc.fn.hoist.length?'let '+fsc.fn.hoist.join(',')+';':'';
  body.push('$fi_'+sid+'(){'+fh+fiDef.join('')+fiInit.join('')+'}');
  /* constructors */
  if(info.kind!=='interface'&&!opts.noCtors){
    info.ctors.forEach(function(c){body.push('$c'+c.idx+self.ctorBody(info,c,encl,opts))});
    if(info.anon){
      var sup=this.superInfo(info),as=opts.anonArgs||[],sp=null,call;
      if(sup){sp=this.pick(sup.ctors,as.map(function(a){return a.t}),node);if(!sp)this.err(node,'constructor '+sup.name+' cannot be applied to given types');call='super.$c'+sp.idx+'(...a);'}
      else call='this.$super(...a);';
      body.push('$ca(...a){'+call+'this.$fi_'+sid+'();return this;}');
    }
  }else if(opts.noCtors){}
  /* methods */
  node.members.forEach(function(m){
    if(m.m!=='method')return;
    if(!m.body)return;
    var mi=info.methods[m.name].filter(function(x){return x.node===m})[0];
    var sc=self.mkScope(info,m.static,encl);
    var ps=m.params.map(function(p,i){return sc.declare(p.name,mi.params[i]).js});
    var b=self.block(m.body,sc,true),h=sc.fn.hoist.length?'let '+sc.fn.hoist.join(',')+';':'';
    body.push((m.static?'static ':'')+self.mjs(mi)+'('+ps.join(',')+'){'+h+b+'}');
  });
  if(info.kind==='record'){
    var rp=node.recParams;
    rp.forEach(function(p){if(!(info.methods[p.name]||[]).some(function(m){return m.node}))body.push(jsid(p.name)+'(){return this.'+self.fjs(p.name,false)+'}')});
    if(!node.members.some(function(m){return m.m==='method'&&m.name==='toString'}))body.push('toString(){return "'+info.name+'["+'+(rp.length?rp.map(function(p){return '"'+p.name+'="+$A.str(this.'+self.fjs(p.name,false)+')'}).join('+", "+'):'""')+'+"]"}');
    body.push('equals(o){return o instanceof '+jn+(rp.length?'&&'+rp.map(function(p){return '$A.eq(this.'+self.fjs(p.name,false)+',o.'+self.fjs(p.name,false)+')'}).join('&&'):'')+'}');
    body.push('hashCode(){return $A.hash(['+rp.map(function(p){return 'this.'+self.fjs(p.name,false)}).join(',')+'])}');
  }
  if(isEnum){
    body.push('static values(){return '+jn+'.$VALUES.slice()}');
    body.push('static valueOf(s){var r='+jn+'.$VALUES.filter(function(x){return x.name()===s})[0];if(!r)throw new $A.IllegalArgumentException("No enum constant '+info.name+'."+s);return r}');
  }
  var decl='class '+jn+' extends '+base+'{'+body.join('\n')+'}\n';
  /* statics */
  var ssc=this.mkScope(info,true,encl);
  node.members.forEach(function(m){
    if(m.m==='field'&&m.static){stat.push(jn+'.'+self.fjs(m.name,true)+'='+self.defVal(self.tstr(m.type))+';')}
  });
  if(isEnum){
    var vals=[];
    node.enumConsts.forEach(function(k,i){
      var as=self.args(k.args,ssc),pm=self.pick(info.ctors,as.map(function(a){return a.t}),k);
      if(!pm)self.err(k,'constructor '+info.name+' cannot be applied to given types');
      var cls=jn;
      if(k.body){
        var bi=self.register(k.body,info,{});bi.isStatic=true;bi.ext=info.name;bi.kind='class';self.fillMembers(bi);bi.ctors=[];
        var bc=self.classCode(bi,encl,{noCtors:true});decl+=bc.decl;stat.push(bc.stat);cls=jsid(bi.name);
      }
      stat.push(jn+'.'+self.fjs(k.name,true)+'=new '+cls+'().$e("'+k.name+'",'+i+').$c'+pm.idx+'('+self.mapArgs(pm,as)+')'+(k.body?'.$fi_'+bi.name.replace(/[^\w$]/g,'_')+'()':'')+';');
      vals.push(jn+'.'+self.fjs(k.name,true));
    });
    stat.push(jn+'.$VALUES=['+vals.join(',')+'];');
  }
  node.members.forEach(function(m){
    if(m.m==='field'&&m.static&&m.init){
      var t=self.tstr(m.type),r=m.init.k==='arrinit'?self.e_arrinit(m.init,ssc,t):self.ex(m.init,ssc);
      stat.push(jn+'.'+self.fjs(m.name,true)+'='+self.coerce(r,t)+';');
    }else if(m.m==='init'&&m.static){stat.push('{'+self.block(m.body,ssc)+'}')}
  });
  if(ssc.fn.hoist.length)stat.unshift('let '+ssc.fn.hoist.join(',')+';');
  var impls=info.impls.filter(function(i){return self.classes[i]&&self.classes[i].kind==='interface'}).map(jsid);
  var st='';
  if(impls.length)st+='$A.impl('+jn+',['+impls.join(',')+']);';
  var ilib=info.impls.filter(function(i){return !self.classes[i]}).map(function(i){return '"'+i+'"'});
  if(ilib.length)st+=jn+'.$ifs=['+ilib.join(',')+'];';
  st+=stat.join('');
  if(info.kind==='interface'){/* interface statics only */}
  if(info.anon||info.local)return{decl:decl,stat:(info.anon||info.local?'{'+st+'}':st)};
  return{decl:decl,stat:st};
};
/* ---------- driver ---------- */
C.run=function(){
  var self=this;
  this.ast.forEach(function(c){self.register(c,null)});
  var infos=this.allInfos();
  infos.forEach(function(i){self.fillMembers(i)});
  /* overload / clash tables */
  var methodNames={},fieldNames={};
  infos.forEach(function(i){
    Object.keys(i.methods).forEach(function(n){methodNames[n]=1;var ms=i.methods[n];if(ms.length>1){var ar={},dup=false;ms.forEach(function(m){var k=m.params.length;if(ar[k])dup=true;ar[k]=1});self.ovl[n]=dup?2:Math.max(self.ovl[n]||0,1)}});
    Object.keys(i.fields).forEach(function(n){fieldNames[n]=1});
  });
  Object.keys(fieldNames).forEach(function(n){if(methodNames[n])self.clash[n]=1});
  /* order: supers/interfaces first */
  var done={},ord=[];
  (function visit(i){if(done[i.name])return;done[i.name]=1;
    if(i.ext&&self.classes[i.ext])visit(self.classes[i.ext]);
    i.impls.forEach(function(n){if(self.classes[n])visit(self.classes[n])});
    ord.push(i)})
  ;
  infos.forEach(function(i){(function v(i){if(done[i.name])return;done[i.name]=1;if(i.ext&&self.classes[i.ext])v(self.classes[i.ext]);i.impls.forEach(function(n){if(self.classes[n])v(self.classes[n])});ord.push(i)})(i)});
  var decls=[],stats=[];
  ord.forEach(function(i){var code=self.classCode(i,null,{});decls.push(code.decl);stats.push(code.stat)});
  /* main */
  var mainC=null;
  ord.forEach(function(i){if(mainC)return;(i.methods.main||[]).forEach(function(m){if(m.static&&m.params.length<=1&&!mainC)mainC=i})});
  if(!mainC)throw JErr('no main method found: DDS Swing needs a class with public static void main(String[] args)',1);
  var mm=mainC.methods.main.filter(function(m){return m.static})[0];
  this.mainCls=mainC.name;
  var js='"use strict";\n'+decls.join('')+stats.join('\n')+'\n$A.start(function(){'+jsid(mainC.name)+'.'+this.mjs(mm)+'('+(mm.params.length?'[]':'')+')});';
  return js;
};
SW.compile=function(src){
  var c=null;
  try{
    var ast=SW.parse(src);
    c=new Comp(ast);
    var js=c.run();
    return{ok:true,js:js,main:c.mainCls};
  }catch(e){
    if(e&&e.isDiag)return{ok:false,diags:[{line:e.line||0,msg:e.message,kind:e.kind||'error'}]};
    return{ok:false,diags:[{line:0,msg:'DDS Swing internal error: '+(e&&e.message),kind:'error'}],internal:true,stack:e&&e.stack};
  }
};
})(SW);
/* ===== DDS Swing runtime part 1: core, lang, collections (self-contained; stringified into a Worker) ===== */
function __ddsSwingRT(self){
'use strict';
var $A={};
var hashSeq=1;
function hex(n){return (n>>>0).toString(16)}
function JObject(){}
JObject.prototype.$super=function(){return this};
JObject.prototype.toString=function(){return (this.constructor.$jn||this.constructor.name)+'@'+hex(this.hashCode())};
JObject.prototype.hashCode=function(){if(!this.$h)this.$h=(hashSeq++*2654435761)>>>0&0x7fffffff;return this.$h};
JObject.prototype.equals=function(o){return this===o};
JObject.prototype.getClass=function(){var c=this.constructor;return{getSimpleName:function(){return c.name},getName:function(){return c.$jn||c.name},toString:function(){return 'class '+(c.$jn||c.name)},hashCode:function(){return 1},equals:function(o){return o===this}}};
$A.JObject=JObject;
function lib(n,base,jn){var c=({[n]:class extends (base||JObject){}})[n];if(jn)c.$jn=jn;$A[n]=c;return c}
/* ---------- exceptions ---------- */
$A.ck=function(a,i){if(a==null)throw new $A.NullPointerException('Cannot load from array because value is null');if(i>>>0!==i||i>=a.length)throw new $A.ArrayIndexOutOfBoundsException('Index '+i+' out of bounds for length '+a.length);return i};
class Throwable extends Error{
  constructor(m,c){super();this.message=null;this.$cause=null;if(m!==undefined||c!==undefined)this.$super(m,c)}
  $super(m,c){if(typeof m==='string'||m==null)this.message=m==null?null:m;else if(m instanceof Throwable){this.$cause=m;this.message=m.toString()}if(c)this.$cause=c;return this}
  $c0(m,c){return this.$super(m,c)}
  getMessage(){return this.message}getLocalizedMessage(){return this.message}getCause(){return this.$cause}
  toString(){var n=this.constructor.$jn||this.constructor.name;return this.message!=null?n+': '+this.message:n}
  printStackTrace(){$A.System.err.println(this.toString())}
  getStackTrace(){return[]}initCause(c){this.$cause=c;return this}addSuppressed(){}
}
['equals','hashCode','getClass'].forEach(function(k){Throwable.prototype[k]=JObject.prototype[k]});
$A.Throwable=Throwable;Throwable.$jn='java.lang.Throwable';
Throwable.prototype.$c1=Throwable.prototype.$c0;Throwable.prototype.$c2=Throwable.prototype.$c0;
function exc(n,base,pkg){var b=base||Throwable;var c=({[n]:class extends b{}})[n];c.$jn=(pkg||'java.lang')+'.'+n;$A[n]=c;return c}
exc('Exception');exc('Error');exc('RuntimeException',$A.Exception);
['IllegalArgumentException','IllegalStateException','ArithmeticException','NullPointerException','IndexOutOfBoundsException','UnsupportedOperationException','ClassCastException','NegativeArraySizeException'].forEach(function(n){exc(n,$A.RuntimeException)});
exc('ArrayIndexOutOfBoundsException',$A.IndexOutOfBoundsException);exc('StringIndexOutOfBoundsException',$A.IndexOutOfBoundsException);
exc('NumberFormatException',$A.IllegalArgumentException);exc('InterruptedException',$A.Exception);exc('CloneNotSupportedException',$A.Exception);
exc('IOException',$A.Exception,'java.io');exc('ConcurrentModificationException',$A.RuntimeException,'java.util');exc('NoSuchElementException',$A.RuntimeException,'java.util');
exc('StackOverflowError',$A.Error);exc('OutOfMemoryError',$A.Error);
$A.wrap=function(e){
  if(e instanceof Throwable)return e;
  if(e instanceof TypeError){var x=new $A.NullPointerException();x.message=String(e.message);return x}
  if(e instanceof RangeError){var y=/call stack/i.test(e.message)?new $A.StackOverflowError():new $A.OutOfMemoryError();return y}
  if(e&&e.$exit)return e;
  var z=new $A.RuntimeException();z.message=String(e&&e.message||e);return z;
};
/* ---------- numbers / strings ---------- */
function dstr(x){
  if(x!==x)return 'NaN';if(x===Infinity)return 'Infinity';if(x===-Infinity)return '-Infinity';
  if(x===0)return (1/x<0)?'-0.0':'0.0';
  var a=Math.abs(x);
  if(a>=1e-3&&a<1e7){var s=String(x);return s.indexOf('.')<0&&s.indexOf('e')<0?s+'.0':s}
  var m=x.toExponential().split('e'),mant=m[0];if(mant.indexOf('.')<0)mant+='.0';return mant+'E'+parseInt(m[1],10);
}
function str(x){
  if(x==null)return 'null';
  switch(typeof x){case 'string':return x;case 'number':return Number.isInteger(x)?String(x):dstr(x);case 'boolean':return String(x);case 'function':return 'Lambda$'+hex(1)}
  if(Array.isArray(x))return '[Ljava.lang.Object;@'+hex(7);
  return x.toString();
}
$A.str=str;$A.dstr=dstr;$A.nstr=function(s){return s==null?'null':s};
$A.add=function(a,b){if(typeof a==='string'||typeof b==='string')return str(a)+str(b);return a+b};
$A.idiv=function(a,b){if(b===0)throw new $A.ArithmeticException('/ by zero');var r=Math.trunc(a/b);return r===0?0:r};
$A.imod=function(a,b){if(b===0)throw new $A.ArithmeticException('/ by zero');var r=a%b;return r===0?0:r};
$A.d2i=function(x){if(x!==x)return 0;if(x>=2147483647)return 2147483647;if(x<=-2147483648)return -2147483648;return Math.trunc(x)};
$A.d2l=function(x){if(x!==x)return 0;return Math.trunc(x)};
$A.newArr1=function(n,v){if(n<0)throw new $A.NegativeArraySizeException(String(n));var a=new Array(n);for(var i=0;i<n;i++)a[i]=v;return a};
$A.newArr=function(dims,leaf){
  function mk(k){var n=dims[k];if(n<0)throw new $A.NegativeArraySizeException(String(n));var a=new Array(n);
    if(k===dims.length-1){for(var i=0;i<n;i++)a[i]=leaf}else{for(var j=0;j<n;j++)a[j]=mk(k+1)}return a}
  return mk(0);
};
$A.eq=function(a,b){if(a==null||b==null)return a===b;if(typeof a==='object'&&a.equals)return a.equals(b);return a===b};
$A.hash=function(arr){var h=1;arr.forEach(function(x){h=(Math.imul(h,31)+$A.hashOf(x))|0});return h};
$A.hashOf=function(x){if(x==null)return 0;if(typeof x==='number')return Number.isInteger(x)?x|0:(function(){var b=new DataView(new ArrayBuffer(8));b.setFloat64(0,x);return (b.getInt32(0)^b.getInt32(4))|0})();if(typeof x==='string'){var h=0;for(var i=0;i<x.length;i++)h=(Math.imul(h,31)+x.charCodeAt(i))|0;return h}if(typeof x==='boolean')return x?1231:1237;if(x.hashCode)return x.hashCode();return 0};
$A.classLit=function(){return{getSimpleName:function(){return 'Class'},getName:function(){return 'Class'}}};
$A.inst=function(o,C){
  if(o==null)return false;
  if(typeof C==='string'){
    switch(C){case 'String':return typeof o==='string';case 'Integer':case 'Short':case 'Byte':case 'Long':return typeof o==='number'&&Number.isInteger(o);case 'Double':case 'Float':case 'Number':return typeof o==='number';case 'Boolean':return typeof o==='boolean';case 'Character':return typeof o==='number';case 'Object':return true;case 'array':return Array.isArray(o)}
    return false}
  if(typeof o==='function')return !!(C&&C.$iface);
  if(o instanceof C)return true;
  var k=o.constructor;
  while(k&&k!==Function.prototype){
    if(k.$impls){for(var i=0;i<k.$impls.length;i++){if(k.$impls[i]===C||subI(k.$impls[i],C))return true}}
    if(k.$ifs&&C&&k.$ifs.indexOf(C.name)>=0)return true;
    k=Object.getPrototypeOf(k);
  }
  return false;
};
function subI(a,b){if(a===b)return true;if(a.$impls)for(var i=0;i<a.$impls.length;i++)if(subI(a.$impls[i],b))return true;return false}
$A.impl=function(C,ifs){
  C.$impls=(C.$impls||[]).concat(ifs);
  ifs.forEach(function(I){
    I.$iface=true;
    var seen=[];(function cp(J){Object.getOwnPropertyNames(J.prototype).forEach(function(k){if(k==='constructor'||k.indexOf('$fi_')===0||k[0]==='$')return;if(!(k in C.prototype)||C.prototype[k]===JObject.prototype[k]&&false)Object.defineProperty(C.prototype,k,{value:J.prototype[k],writable:true,configurable:true})});
      (J.$impls||[]).forEach(cp)})(I);
  });
};
$A.mref=function(C,n){
  var f=C&&C[n];
  if(typeof f==='function')return function(){return f.apply(C,arguments)};
  return function(o){var r=Array.prototype.slice.call(arguments,1);return $A.m.apply(null,[o,n].concat(r))};
};
/* ---------- string / number methods through $A.m ---------- */
function jsplit(s,re,lim){
  var r;try{r=new RegExp(re)}catch(e){r=new RegExp(re.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))}
  var parts=s.split(typeof re==='string'&&re.length===1&&!/[.$|()\[\]{}^?*+\\]/.test(re)?re:r);
  if(lim===undefined||lim===0){while(parts.length>1&&parts[parts.length-1]==='')parts.pop()}
  if(parts.length===1&&parts[0]===''&&s!=='')return[''];
  return parts;
}
function chs(x){return typeof x==='number'?String.fromCharCode(x):x}
var STR={
  length:function(s){return s.length},charAt:function(s,i){if(i<0||i>=s.length)throw new $A.StringIndexOutOfBoundsException('Index '+i+' out of bounds for length '+s.length);return s.charCodeAt(i)},
  substring:function(s,a,b){if(a<0||a>s.length||(b!==undefined&&(b>s.length||b<a)))throw new $A.StringIndexOutOfBoundsException('begin '+a+', end '+b+', length '+s.length);return b===undefined?s.slice(a):s.slice(a,b)},
  indexOf:function(s,x,f){return s.indexOf(chs(x),f)},lastIndexOf:function(s,x,f){return f===undefined?s.lastIndexOf(chs(x)):s.lastIndexOf(chs(x),f)},
  equals:function(s,o){return s===o},equalsIgnoreCase:function(s,o){return o!=null&&s.toLowerCase()===String(o).toLowerCase()},
  compareTo:function(s,o){var n=Math.min(s.length,o.length);for(var i=0;i<n;i++){var d=s.charCodeAt(i)-o.charCodeAt(i);if(d)return d}return s.length-o.length},
  compareToIgnoreCase:function(s,o){return STR.compareTo(s.toLowerCase(),o.toLowerCase())},
  contains:function(s,x){return s.indexOf(str(x))>=0},startsWith:function(s,x,o){return s.startsWith(x,o)},endsWith:function(s,x){return s.endsWith(x)},
  isEmpty:function(s){return s.length===0},isBlank:function(s){return s.trim().length===0},trim:function(s){return s.trim()},strip:function(s){return s.trim()},
  toUpperCase:function(s){return s.toUpperCase()},toLowerCase:function(s){return s.toLowerCase()},
  replace:function(s,a,b){return s.split(chs(a)).join(chs(b))},replaceAll:function(s,a,b){return s.replace(new RegExp(a,'g'),b.replace(/\$(\d)/g,'$$$1'))},replaceFirst:function(s,a,b){return s.replace(new RegExp(a),b)},
  split:function(s,re,l){return jsplit(s,re,l)},toCharArray:function(s){var a=new Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a},
  concat:function(s,o){return s+o},repeat:function(s,n){return s.repeat(n)},matches:function(s,re){return new RegExp('^(?:'+re+')$').test(s)},
  hashCode:function(s){return $A.hashOf(s)},toString:function(s){return s},intern:function(s){return s},format:function(s){return $A.String.format.apply(null,[s].concat([].slice.call(arguments,1)))},
  chars:function(s){return STR.toCharArray(s)},getClass:function(){return{getSimpleName:function(){return 'String'},getName:function(){return 'java.lang.String'}}}
};
var NUM={
  intValue:function(n){return $A.d2i(n)},longValue:function(n){return Math.trunc(n)},doubleValue:function(n){return n},floatValue:function(n){return n},shortValue:function(n){return n<<16>>16},byteValue:function(n){return n<<24>>24},
  equals:function(n,o){return n===o},hashCode:function(n){return $A.hashOf(n)},toString:function(n){return str(n)},compareTo:function(n,o){return n<o?-1:n>o?1:0},isNaN:function(n){return n!==n},isInfinite:function(n){return n===Infinity||n===-Infinity},
  charValue:function(n){return n},getClass:function(){return{getSimpleName:function(){return 'Number'},getName:function(){return 'java.lang.Number'}}}
};
var BOOL={booleanValue:function(b){return b},equals:function(b,o){return b===o},toString:function(b){return String(b)},hashCode:function(b){return b?1231:1237},compareTo:function(a,b){return a===b?0:a?1:-1}};
$A.m=function(o,n){
  var a=[].slice.call(arguments,2);
  if(o==null)throw new $A.NullPointerException('Cannot invoke "'+n+'()" because value is null');
  switch(typeof o){
    case 'string':{var f=STR[n];if(f)return f.apply(null,[o].concat(a));break}
    case 'number':{var g=NUM[n];if(g)return g.apply(null,[o].concat(a));break}
    case 'boolean':{var h=BOOL[n];if(h)return h.apply(null,[o].concat(a));break}
    case 'function':{if(n==='equals')return o===a[0];if(n==='hashCode')return 1;if(n==='toString')return 'Lambda';return o.apply(null,a)}
  }
  var fn=o[n];if(typeof fn==='function')return fn.apply(o,a);
  if(Array.isArray(o)){if(n==='clone')return o.slice();if(n==='equals')return o===a[0];if(n==='hashCode')return 7;if(n==='toString')return str(o);if(n==='getClass')return{getSimpleName:function(){return 'Object[]'},getName:function(){return '[Ljava.lang.Object;'}}}
  if(n==='equals')return o===a[0];if(n==='hashCode')return JObject.prototype.hashCode.call(o);if(n==='toString')return o.toString();
  throw new $A.RuntimeException('cannot find method '+n+' on '+(o.constructor&&o.constructor.name));
};
$A.iter=function(x){
  if(x==null)throw new $A.NullPointerException('Cannot iterate over null');
  if(Array.isArray(x)||typeof x==='string')return x;
  if(x[Symbol.iterator])return x;
  if(x.iterator){var it=x.iterator();return {[Symbol.iterator]:function(){return{next:function(){return it.hasNext()?{value:it.next(),done:false}:{value:undefined,done:true}}}}}}
  throw new $A.RuntimeException('not iterable');
};
/* ---------- Math & wrappers ---------- */
$A.Math={PI:Math.PI,E:Math.E,abs:Math.abs,max:Math.max,min:Math.min,pow:Math.pow,sqrt:Math.sqrt,cbrt:Math.cbrt,floor:Math.floor,ceil:Math.ceil,sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,atan2:Math.atan2,exp:Math.exp,log:Math.log,log10:Math.log10,hypot:Math.hypot,signum:Math.sign,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,random:Math.random,
  round:function(x){return x!==x?0:Math.floor(x+0.5)},rint:function(x){var r=Math.round(x);return (Math.abs(x%1)===0.5&&r%2!==0)?r-1:r},toRadians:function(d){return d/180*Math.PI},toDegrees:function(r){return r*180/Math.PI},
  floorMod:function(a,b){if(b===0)throw new $A.ArithmeticException('/ by zero');return ((a%b)+b)%b},floorDiv:function(a,b){if(b===0)throw new $A.ArithmeticException('/ by zero');return Math.floor(a/b)},
  clamp:function(v,lo,hi){return Math.min(hi,Math.max(lo,v))},addExact:function(a,b){return a+b},multiplyExact:function(a,b){return a*b},toIntExact:function(a){return a},log1p:Math.log1p,expm1:Math.expm1};
$A.StrictMath=$A.Math;
function nfe(s){return new $A.NumberFormatException('For input string: "'+s+'"')}
$A.Integer={MAX_VALUE:2147483647,MIN_VALUE:-2147483648,parseInt:function(s,r){if(s==null)throw new $A.NumberFormatException('Cannot parse null string');r=r||10;var t=String(s).trim();if(t===''||!(r===10?/^[+-]?\d+$/:/^[+-]?[0-9a-zA-Z]+$/).test(t)&&true)throw nfe(s);var v=parseInt(t,r);if(v!==v||v>2147483647||v<-2147483648)throw nfe(s);return v},
  valueOf:function(s){return typeof s==='string'?$A.Integer.parseInt(s):s},toString:function(i,r){return r?i.toString(r):String(i)},toBinaryString:function(i){return (i>>>0).toString(2)},toHexString:function(i){return (i>>>0).toString(16)},toOctalString:function(i){return (i>>>0).toString(8)},
  compare:function(a,b){return a<b?-1:a>b?1:0},signum:function(a){return Math.sign(a)},bitCount:function(i){var c=0;i=i>>>0;while(i){c+=i&1;i>>>=1}return c},sum:function(a,b){return (a+b)|0},max:Math.max,min:Math.min,abs:Math.abs,reverse:function(i){var r=0;for(var k=0;k<32;k++){r=(r<<1)|(i&1);i>>>=1}return r|0},hashCode:function(i){return i},parseUnsignedInt:function(s){return parseInt(s,10)}};
$A.Long={MAX_VALUE:9223372036854775807,MIN_VALUE:-9223372036854775808,parseLong:function(s){var t=String(s).trim();if(!/^[+-]?\d+$/.test(t))throw nfe(s);return parseInt(t,10)},valueOf:function(s){return typeof s==='string'?$A.Long.parseLong(s):s},toString:function(i,r){return r?i.toString(r):String(i)},compare:$A.Integer.compare,max:Math.max,min:Math.min,sum:function(a,b){return a+b},signum:Math.sign,abs:Math.abs,hashCode:function(i){return i|0}};
$A.Double={MAX_VALUE:Number.MAX_VALUE,MIN_VALUE:5e-324,POSITIVE_INFINITY:Infinity,NEGATIVE_INFINITY:-Infinity,NaN:NaN,parseDouble:function(s){var t=String(s).trim();if(t===''||isNaN(Number(t)))throw nfe(s);return Number(t)},valueOf:function(s){return typeof s==='string'?$A.Double.parseDouble(s):s},toString:function(d){return dstr(d)},compare:$A.Integer.compare,isNaN:function(d){return d!==d},isInfinite:function(d){return d===Infinity||d===-Infinity},max:Math.max,min:Math.min,sum:function(a,b){return a+b},isFinite:isFinite,hashCode:$A.hashOf};
$A.Float={MAX_VALUE:3.4028235e38,MIN_VALUE:1.4e-45,POSITIVE_INFINITY:Infinity,NEGATIVE_INFINITY:-Infinity,NaN:NaN,parseFloat:$A.Double.parseDouble,valueOf:$A.Double.valueOf,toString:$A.Double.toString,compare:$A.Integer.compare,isNaN:$A.Double.isNaN,max:Math.max,min:Math.min,sum:function(a,b){return a+b}};
$A.Short={MAX_VALUE:32767,MIN_VALUE:-32768,parseShort:$A.Integer.parseInt,valueOf:$A.Integer.valueOf,toString:$A.Integer.toString};
$A.Byte={MAX_VALUE:127,MIN_VALUE:-128,parseByte:$A.Integer.parseInt,valueOf:$A.Integer.valueOf,toString:$A.Integer.toString};
$A.Boolean={TRUE:true,FALSE:false,parseBoolean:function(s){return String(s).toLowerCase()==='true'},valueOf:function(s){return typeof s==='string'?s.toLowerCase()==='true':s},toString:function(b){return String(b)},compare:function(a,b){return a===b?0:a?1:-1}};
function cc(c){return typeof c==='number'?String.fromCharCode(c):c}
$A.Character={MAX_VALUE:65535,MIN_VALUE:0,isDigit:function(c){return /[0-9]/.test(cc(c))},isLetter:function(c){return /\p{L}/u.test(cc(c))},isLetterOrDigit:function(c){return /[\p{L}0-9]/u.test(cc(c))},isAlphabetic:function(c){return /\p{L}/u.test(cc(c))},isUpperCase:function(c){var s=cc(c);return s!==s.toLowerCase()},isLowerCase:function(c){var s=cc(c);return s!==s.toUpperCase()},isWhitespace:function(c){return /\s/.test(cc(c))},
  toUpperCase:function(c){var r=cc(c).toUpperCase();return typeof c==='number'?r.charCodeAt(0):r},toLowerCase:function(c){var r=cc(c).toLowerCase();return typeof c==='number'?r.charCodeAt(0):r},getNumericValue:function(c){var s=cc(c);return /[0-9]/.test(s)?+s:(/[a-zA-Z]/.test(s)?s.toLowerCase().charCodeAt(0)-87:-1)},valueOf:function(c){return c},toString:function(c){return cc(c)},compare:function(a,b){return a-b},digit:function(c,r){var v=$A.Character.getNumericValue(c);return v<r?v:-1},forDigit:function(d,r){return d.toString(r).charCodeAt(0)}};
$A.Number=class extends JObject{};
$A.Object=JObject;
$A.String={valueOf:function(x){return str(x)},copyValueOf:function(a){return String.fromCharCode.apply(null,a)},join:function(d){var a=[].slice.call(arguments,1);if(a.length===1&&typeof a[0]!=='string')a=Array.from($A.iter(a[0]));return a.map(str).join(d)},format:function(f){return fmt(f,[].slice.call(arguments,1))},CASE_INSENSITIVE_ORDER:function(a,b){return STR.compareToIgnoreCase(a,b)}};
function fmt(f,args){
  var i=0;
  if(args.length===1&&Array.isArray(args[0])&&/%/.test(f))args=args[0];
  return f.replace(/%(\d+\$)?([-#+ 0,(]*)(\d+)?(\.\d+)?([a-zA-Z%])/g,function(m,pos,flags,w,p,c){
    if(c==='%')return '%';if(c==='n')return '\n';
    var v=args[pos?parseInt(pos)-1:i++],s;
    if(c==='d'){if(v==null)s='null';else{s=String(Math.trunc(v));if(flags.indexOf(',')>=0)s=s.replace(/\B(?=(\d{3})+(?!\d))/g,',');if(flags.indexOf('+')>=0&&v>=0)s='+'+s}}
    else if(c==='f'||c==='e'||c==='E'||c==='g'){var pr=p?parseInt(p.slice(1)):6;if(c==='f'){s=Number(v).toFixed(pr);if(flags.indexOf(',')>=0){var pp=s.split('.');pp[0]=pp[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');s=pp.join('.')}}else{s=Number(v).toExponential(pr).replace(/e([+-])(\d)$/,'e$10$2');if(c==='E')s=s.toUpperCase()}if(flags.indexOf('+')>=0&&v>=0)s='+'+s}
    else if(c==='s'||c==='S'){s=str(v);if(p)s=s.slice(0,parseInt(p.slice(1)));if(c==='S')s=s.toUpperCase()}
    else if(c==='c')s=typeof v==='number'?String.fromCharCode(v):str(v);
    else if(c==='b'||c==='B')s=String(!!v&&v!==null);
    else if(c==='x'||c==='X'){s=(v>>>0).toString(16);if(v<0&&Math.abs(v)>4294967295)s=Math.abs(v).toString(16);if(c==='X')s=s.toUpperCase()}
    else if(c==='o')s=(v>>>0).toString(8);
    else s=str(v);
    if(w){var wn=parseInt(w);if(flags.indexOf('-')>=0)s=s.padEnd(wn,' ');else if(flags.indexOf('0')>=0&&c!=='s')s=(/^[+-]/.test(s)?s[0]+s.slice(1).padStart(wn-1,'0'):s.padStart(wn,'0'));else s=s.padStart(wn,' ')}
    return s;
  });
}
$A.fmt=fmt;
/* ---------- System / output ---------- */
var outBuf='',errBuf='',flushT=null,outLen=0;
function flushOut(){flushT=null;if(outBuf){self.postMessage({t:'out',s:outBuf});outBuf=''}if(errBuf){self.postMessage({t:'err',s:errBuf});errBuf=''}}
function schedFlush(){if(!flushT)flushT=setTimeout(flushOut,30)}
function mkPrint(isErr){
  function w(s){outLen+=s.length;if(outLen>400000){return}if(isErr)errBuf+=s;else outBuf+=s;if((isErr?errBuf:outBuf).length>20000)flushOut();else schedFlush()}
  return{println:function(s){w((s===undefined?'':s)+'\n')},print:function(s){w(s)},printf:function(f){w(fmt(f,[].slice.call(arguments,1)));return this},format:function(f){w(fmt(f,[].slice.call(arguments,1)));return this},flush:function(){},write:function(c){w(String.fromCharCode(c))}};
}
var T0=Date.now();
$A.System={out:mkPrint(false),err:mkPrint(true),in:{},nanoTime:function(){return Math.floor(performance.now()*1e6)},currentTimeMillis:function(){return Date.now()},
  exit:function(c){flushOut();self.postMessage({t:'exit',code:c});var e=new Error('exit');e.$exit=true;throw e},arraycopy:function(s,sp,d,dp,n){if(sp<0||dp<0||n<0||sp+n>s.length||dp+n>d.length)throw new $A.ArrayIndexOutOfBoundsException('arraycopy: last source index '+(sp+n)+' out of bounds for length '+s.length);if(s===d&&sp<dp){for(var i=n-1;i>=0;i--)d[dp+i]=s[sp+i]}else{for(var j=0;j<n;j++)d[dp+j]=s[sp+j]}},
  lineSeparator:function(){return '\n'},getProperty:function(k){return k==='line.separator'?'\n':k==='os.name'?'Android':k==='java.version'?'17':null},identityHashCode:function(o){return o==null?0:JObject.prototype.hashCode.call(o)},gc:function(){},getenv:function(){return null}};
$A.Thread={sleep:function(){throw new $A.UnsupportedOperationException('Thread.sleep is not supported')},currentThread:function(){return{getName:function(){return 'main'},interrupt:function(){},isInterrupted:function(){return false}}}};
/* ---------- Objects / Arrays ---------- */
$A.Objects={equals:function(a,b){return $A.eq(a,b)},hash:function(){return $A.hash([].slice.call(arguments))},hashCode:function(o){return $A.hashOf(o)},toString:function(o,d){return o==null&&d!==undefined?d:str(o)},requireNonNull:function(o,m){if(o==null)throw new $A.NullPointerException(m||null);return o},isNull:function(o){return o==null},nonNull:function(o){return o!=null},requireNonNullElse:function(o,d){return o==null?d:o}};
function cmpDef(a,b){if(typeof a==='number'&&typeof b==='number')return a<b?-1:a>b?1:0;if(typeof a==='string')return STR.compareTo(a,b);if(a&&a.compareTo)return a.compareTo(b);return 0}
function cmpFn(c){if(!c)return cmpDef;return typeof c==='function'?c:function(a,b){return c.compare(a,b)}}
$A.Arrays={toString:function(a){return a==null?'null':'['+a.map(str).join(', ')+']'},toStringD:function(a){return a==null?'null':'['+a.map(dstr).join(', ')+']'},deepToString:function(a){function d(x){return Array.isArray(x)?'['+x.map(d).join(', ')+']':str(x)}return d(a)},
  fill:function(a,x,y,z){if(y===undefined){for(var i=0;i<a.length;i++)a[i]=x}else{for(var j=x;j<y;j++)a[j]=z}},
  sort:function(a,x,y,z){if(typeof x==='number'){var part=a.slice(x,y).sort(cmpFn(z));for(var i=0;i<part.length;i++)a[x+i]=part[i];return}var c=cmpFn(x);if(!x&&a.length&&typeof a[0]==='number')a.sort(function(p,q){return p-q});else a.sort(c)},
  copyOf:function(a,n){var r=a.slice(0,n);var leaf=a.length&&typeof a[0]==='number'?0:(a.length&&typeof a[0]==='boolean'?false:null);while(r.length<n)r.push(leaf);return r},copyOfRange:function(a,f,t){return a.slice(f,t)},
  equals:function(a,b){if(a===b)return true;if(!a||!b||a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(!$A.eq(a[i],b[i]))return false;return true},deepEquals:function(a,b){return JSON.stringify(a)===JSON.stringify(b)},hashCode:function(a){return $A.hash(a)},
  asList:function(){var a=[].slice.call(arguments);if(a.length===1&&Array.isArray(a[0]))a=a[0];var l=new $A.ArrayList();l.a=a.slice();return l},stream:function(a){return a},
  binarySearch:function(a,k){var lo=0,hi=a.length-1;while(lo<=hi){var mid=(lo+hi)>>>1,c=cmpDef(a[mid],k);if(c<0)lo=mid+1;else if(c>0)hi=mid-1;else return mid}return -(lo+1)}};
/* ---------- StringBuilder ---------- */
class StringBuilder extends JObject{
  constructor(s){super();this.s=typeof s==='string'?s:''}
  append(x){this.s+=typeof x==='string'?x:str(x);return this}insert(i,x){this.s=this.s.slice(0,i)+str(x)+this.s.slice(i);return this}
  reverse(){this.s=Array.from(this.s).reverse().join('');return this}toString(){return this.s}length(){return this.s.length}charAt(i){if(i<0||i>=this.s.length)throw new $A.StringIndexOutOfBoundsException('index '+i+',length '+this.s.length);return this.s.charCodeAt(i)}
  setLength(n){this.s=n<=this.s.length?this.s.slice(0,n):this.s+'\0'.repeat(n-this.s.length)}deleteCharAt(i){if(i<0||i>=this.s.length)throw new $A.StringIndexOutOfBoundsException('index '+i+',length '+this.s.length);this.s=this.s.slice(0,i)+this.s.slice(i+1);return this}
  delete(a,b){this.s=this.s.slice(0,a)+this.s.slice(Math.min(b,this.s.length));return this}indexOf(x,f){return this.s.indexOf(x,f)}lastIndexOf(x){return this.s.lastIndexOf(x)}setCharAt(i,c){this.s=this.s.slice(0,i)+chs(c)+this.s.slice(i+1)}isEmpty(){return this.s.length===0}
  replace(a,b,x){this.s=this.s.slice(0,a)+x+this.s.slice(b);return this}substring(a,b){return b===undefined?this.s.slice(a):this.s.slice(a,b)}capacity(){return Math.max(16,this.s.length)}equals(o){return this===o}
}
$A.StringBuilder=StringBuilder;$A.StringBuffer=StringBuilder;
/* ---------- Random (Java LCG) ---------- */
var MASK48=(1n<<48n)-1n;
class Random extends JObject{
  constructor(seed){super();if(seed===undefined)seed=Math.floor(Math.random()*9007199254740991);this.s=(BigInt(Math.trunc(seed))^0x5DEECE66Dn)&MASK48;this.g=null}
  setSeed(seed){this.s=(BigInt(Math.trunc(seed))^0x5DEECE66Dn)&MASK48;this.g=null}
  next(bits){this.s=(this.s*0x5DEECE66Dn+0xBn)&MASK48;return Number(BigInt.asIntN(32,this.s>>(48n-BigInt(bits))))}
  nextInt(a,b){
    if(a===undefined)return this.next(32);
    if(b!==undefined){if(a>=b)throw new $A.IllegalArgumentException('bound must be greater than origin');return a+this.nextInt(b-a)}
    if(a<=0)throw new $A.IllegalArgumentException('bound must be positive');
    if((a&-a)===a)return Number((BigInt(a)*BigInt(this.next(31)))>>31n);
    var bits,val;do{bits=this.next(31);val=bits%a}while(((bits-val+(a-1))|0)<0);return val;
  }
  nextDouble(){return (this.next(26)*134217728+this.next(27))/9007199254740992}
  nextFloat(){return this.next(24)/16777216}nextBoolean(){return this.next(1)!==0}
  nextLong(){return Number((BigInt(this.next(32))<<32n)+BigInt(this.next(32)))}
  nextGaussian(){if(this.g!==null){var r=this.g;this.g=null;return r}var v1,v2,s;do{v1=2*this.nextDouble()-1;v2=2*this.nextDouble()-1;s=v1*v1+v2*v2}while(s>=1||s===0);var m=Math.sqrt(-2*Math.log(s)/s);this.g=v2*m;return v1*m}
  ints(){return[]}
}
$A.Random=Random;
/* ---------- collections ---------- */
function mkIter(arr,onRemove){var i=0;return{hasNext:function(){return i<arr.length},next:function(){if(i>=arr.length)throw new $A.NoSuchElementException();return arr[i++]},remove:function(){if(onRemove)onRemove(arr[--i],i)}}}
class ArrayList extends JObject{
  constructor(x){super();this.a=[];if(x&&x.a)this.a=x.a.slice();else if(x&&x[Symbol.iterator]&&typeof x!=='number')this.a=Array.from(x)}
  [Symbol.iterator](){return this.a[Symbol.iterator]()}
  size(){return this.a.length}isEmpty(){return this.a.length===0}
  chk(i){if(i<0||i>=this.a.length)throw new $A.IndexOutOfBoundsException('Index '+i+' out of bounds for length '+this.a.length)}
  add(i,x){if(arguments.length===1){this.a.push(i);return true}if(i<0||i>this.a.length)throw new $A.IndexOutOfBoundsException('Index: '+i+', Size: '+this.a.length);this.a.splice(i,0,x)}
  get(i){this.chk(i);return this.a[i]}set(i,x){this.chk(i);var o=this.a[i];this.a[i]=x;return o}
  remove(x){if(typeof x==='number'&&Number.isInteger(x)){this.chk(x);return this.a.splice(x,1)[0]}return this.removeObj(x)}
  removeObj(x){var i=this.indexOf(x);if(i>=0){this.a.splice(i,1);return true}return false}
  indexOf(x){for(var i=0;i<this.a.length;i++)if($A.eq(this.a[i],x))return i;return -1}lastIndexOf(x){for(var i=this.a.length-1;i>=0;i--)if($A.eq(this.a[i],x))return i;return -1}
  contains(x){return this.indexOf(x)>=0}clear(){this.a.length=0}
  addAll(i,c){if(c===undefined){Array.prototype.push.apply(this.a,Array.from($A.iter(i)));return true}this.a.splice.apply(this.a,[i,0].concat(Array.from($A.iter(c))));return true}
  removeAll(c){var s=Array.from($A.iter(c)),n=this.a.length;this.a=this.a.filter(function(x){return !s.some(function(y){return $A.eq(x,y)})});return this.a.length!==n}
  retainAll(c){var s=Array.from($A.iter(c)),n=this.a.length;this.a=this.a.filter(function(x){return s.some(function(y){return $A.eq(x,y)})});return this.a.length!==n}
  containsAll(c){var self=this;return Array.from($A.iter(c)).every(function(x){return self.contains(x)})}
  removeIf(p){var n=this.a.length;var f=typeof p==='function'?p:function(x){return p.test(x)};this.a=this.a.filter(function(x){return !f(x)});return this.a.length!==n}
  forEach(f){var g=typeof f==='function'?f:function(x){f.accept(x)};this.a.slice().forEach(function(x){g(x)})}
  sort(c){this.a.sort(cmpFn(c))}replaceAll(f){var g=typeof f==='function'?f:function(x){return f.apply(x)};this.a=this.a.map(function(x){return g(x)})}
  iterator(){var self=this;return mkIter(this.a,function(x,i){self.a.splice(i,1)})}listIterator(){return this.iterator()}
  subList(a,b){var l=new ArrayList();l.a=this.a.slice(a,b);return l}toArray(){return this.a.slice()}
  toString(){return '['+this.a.map(function(x){return x===null?'null':str(x)}).join(', ')+']'}
  equals(o){return o instanceof ArrayList&&o.a.length===this.a.length&&this.a.every(function(x,i){return $A.eq(x,o.a[i])})}hashCode(){return $A.hash(this.a)}
  getFirst(){if(!this.a.length)throw new $A.NoSuchElementException();return this.a[0]}getLast(){if(!this.a.length)throw new $A.NoSuchElementException();return this.a[this.a.length-1]}
  removeFirst(){if(!this.a.length)throw new $A.NoSuchElementException();return this.a.shift()}removeLast(){if(!this.a.length)throw new $A.NoSuchElementException();return this.a.pop()}
  addFirst(x){this.a.unshift(x)}addLast(x){this.a.push(x)}
  stream(){return this.a}ensureCapacity(){}trimToSize(){}
}
$A.ArrayList=ArrayList;
class LinkedList extends ArrayList{
  push(x){this.a.unshift(x)}pop(){if(!this.a.length)throw new $A.NoSuchElementException();return this.a.shift()}peek(){return this.a.length?this.a[0]:null}poll(){return this.a.length?this.a.shift():null}
  offer(x){this.a.push(x);return true}offerFirst(x){this.a.unshift(x);return true}offerLast(x){this.a.push(x);return true}element(){return this.getFirst()}remove(x){if(arguments.length===0)return this.removeFirst();return super.remove(x)}
  peekFirst(){return this.a.length?this.a[0]:null}peekLast(){return this.a.length?this.a[this.a.length-1]:null}pollFirst(){return this.a.length?this.a.shift():null}pollLast(){return this.a.length?this.a.pop():null}
}
$A.LinkedList=LinkedList;$A.ArrayDeque=LinkedList;
class Stack extends ArrayList{
  push(x){this.a.push(x);return x}pop(){if(!this.a.length)throw new $A.RuntimeException('EmptyStackException');return this.a.pop()}peek(){if(!this.a.length)throw new $A.RuntimeException('EmptyStackException');return this.a[this.a.length-1]}empty(){return this.a.length===0}search(x){var i=this.lastIndexOf(x);return i<0?-1:this.a.length-i}
}
$A.Stack=Stack;
['Collection','List','Queue','Deque','Iterable','Iterator','Comparator','Comparable','CharSequence','Runnable','Function','BiFunction','Supplier','Consumer','BiConsumer','Predicate','BiPredicate','UnaryOperator','BinaryOperator','Callable','Cloneable','Serializable','AutoCloseable','Map','Set'].forEach(function(n){var c=lib(n);c.$iface=true});
$A.List.of=function(){var a=[].slice.call(arguments);if(a.length===1&&Array.isArray(a[0]))a=a[0];var l=new ArrayList();l.a=a;return l};$A.List.copyOf=function(c){return new ArrayList(c)};
$A.Comparator.comparingInt=function(f){return function(a,b){return cmpDef(f(a),f(b))}};$A.Comparator.comparingDouble=$A.Comparator.comparingInt;$A.Comparator.comparing=$A.Comparator.comparingInt;$A.Comparator.naturalOrder=function(){return cmpDef};$A.Comparator.reverseOrder=function(){return function(a,b){return cmpDef(b,a)}};
function keyOf(k){
  if(k==null)return 'n:';
  var t=typeof k;
  if(t==='number')return 'd:'+k;if(t==='string')return 's:'+k;if(t==='boolean')return 'b:'+k;
  if(k.hashCode&&k.hashCode!==JObject.prototype.hashCode)return 'h:'+k.hashCode();
  return 'o:'+JObject.prototype.hashCode.call(k);
}
class Entry extends JObject{constructor(k,v,m){super();this.k=k;this.v=v;this.m=m}getKey(){return this.k}getValue(){return this.v}setValue(v){var o=this.v;this.v=v;if(this.m)this.m.put(this.k,v);return o}toString(){return str(this.k)+'='+str(this.v)}equals(o){return o instanceof Entry&&$A.eq(this.k,o.k)&&$A.eq(this.v,o.v)}hashCode(){return $A.hashOf(this.k)^$A.hashOf(this.v)}}
class HashMap extends JObject{
  constructor(x){super();this.m=new Map();this.sorted=false;if(x&&x.m)x.m.forEach(function(e,k){})}
  $ents(){var o=[];this.m.forEach(function(b){b.forEach(function(e){o.push(e)})});if(this.sorted)o.sort(function(a,b){return cmpFn(this.cmp)(a.k,b.k)}.bind(this));return o}
  $find(k){var b=this.m.get(keyOf(k));if(!b)return null;for(var i=0;i<b.length;i++)if($A.eq(b[i].k,k)||b[i].k===k)return b[i];return null}
  put(k,v){var e=this.$find(k);if(e){var o=e.v;e.v=v;return o}var kk=keyOf(k),b=this.m.get(kk);if(!b){b=[];this.m.set(kk,b)}b.push(new Entry(k,v,this));this.n=(this.n||0)+1;return null}
  get(k){var e=this.$find(k);return e?e.v:null}getOrDefault(k,d){var e=this.$find(k);return e?e.v:d}containsKey(k){return !!this.$find(k)}
  containsValue(v){return this.$ents().some(function(e){return $A.eq(e.v,v)})}
  remove(k){var kk=keyOf(k),b=this.m.get(kk);if(!b)return null;for(var i=0;i<b.length;i++)if($A.eq(b[i].k,k)){var o=b.splice(i,1)[0];if(!b.length)this.m.delete(kk);this.n--;return o.v}return null}
  size(){return this.n||0}isEmpty(){return !this.n}clear(){this.m.clear();this.n=0}
  keySet(){var s=new LinkedHashSet();this.$ents().forEach(function(e){s.add(e.k)});return s}
  values(){var l=new ArrayList();l.a=this.$ents().map(function(e){return e.v});return l}
  entrySet(){var s=new LinkedHashSet();s.a=this.$ents();s.$ent=true;return s}
  putAll(o){var self=this;o.$ents().forEach(function(e){self.put(e.k,e.v)})}putIfAbsent(k,v){var e=this.$find(k);if(e&&e.v!=null)return e.v;this.put(k,v);return null}
  computeIfAbsent(k,f){var e=this.$find(k);if(e&&e.v!=null)return e.v;var v=(typeof f==='function'?f:function(x){return f.apply(x)})(k);this.put(k,v);return v}
  computeIfPresent(k,f){var e=this.$find(k);if(!e)return null;var v=f(k,e.v);if(v==null)this.remove(k);else e.v=v;return v}
  compute(k,f){var e=this.$find(k);var v=f(k,e?e.v:null);if(v==null)this.remove(k);else this.put(k,v);return v}
  merge(k,v,f){var e=this.$find(k);if(!e||e.v==null){this.put(k,v);return v}var nv=f(e.v,v);if(nv==null)this.remove(k);else e.v=nv;return nv}
  forEach(f){this.$ents().forEach(function(e){f(e.k,e.v)})}
  toString(){return '{'+this.$ents().map(function(e){return str(e.k)+'='+str(e.v)}).join(', ')+'}'}
  equals(o){return o instanceof HashMap&&o.size()===this.size()&&this.$ents().every(function(e){return o.containsKey(e.k)&&$A.eq(o.get(e.k),e.v)})}hashCode(){return this.$ents().reduce(function(h,e){return (h+(e.hashCode()))|0},0)}
  firstKey(){return this.$ents()[0].k}lastKey(){var e=this.$ents();return e[e.length-1].k}firstEntry(){return this.$ents()[0]||null}lastEntry(){var e=this.$ents();return e[e.length-1]||null}
}
$A.HashMap=HashMap;$A.LinkedHashMap=HashMap;
class TreeMap extends HashMap{constructor(c){super();this.sorted=true;this.cmp=c}}
$A.TreeMap=TreeMap;
class LinkedHashSet extends JObject{
  constructor(x){super();this.a=[];this.keys=new Set();if(x&&x[Symbol.iterator]&&typeof x!=='number'){var self=this;Array.from($A.iter(x)).forEach(function(v){self.add(v)})}}
  $k(x){return keyOf(x)}
  add(x){var k=this.$k(x);if(this.keys.has(k))return false;this.keys.add(k);this.a.push(x);if(this.sorted)this.a.sort(cmpFn(this.cmp));return true}
  contains(x){return this.keys.has(this.$k(x))}remove(x){var k=this.$k(x);if(!this.keys.has(k))return false;this.keys.delete(k);var i=this.a.findIndex(function(y){return keyOf(y)===k});this.a.splice(i,1);return true}
  size(){return this.a.length}isEmpty(){return !this.a.length}clear(){this.a=[];this.keys.clear()}
  [Symbol.iterator](){return this.a.slice()[Symbol.iterator]()}iterator(){var self=this;return mkIter(this.a.slice(),function(x){self.remove(x)})}
  addAll(c){var self=this,ch=false;Array.from($A.iter(c)).forEach(function(x){if(self.add(x))ch=true});return ch}
  removeAll(c){var self=this,ch=false;Array.from($A.iter(c)).forEach(function(x){if(self.remove(x))ch=true});return ch}
  retainAll(c){var o=Array.from($A.iter(c)).map(keyOf),self=this;this.a.slice().forEach(function(x){if(o.indexOf(keyOf(x))<0)self.remove(x)});return true}
  containsAll(c){var self=this;return Array.from($A.iter(c)).every(function(x){return self.contains(x)})}
  removeIf(p){var self=this,ch=false;this.a.slice().forEach(function(x){if(p(x)){self.remove(x);ch=true}});return ch}
  forEach(f){this.a.slice().forEach(function(x){f(x)})}toArray(){return this.a.slice()}stream(){return this.a}
  toString(){return '['+this.a.map(str).join(', ')+']'}equals(o){return o instanceof LinkedHashSet&&o.size()===this.size()&&this.a.every(function(x){return o.contains(x)})}hashCode(){return this.a.reduce(function(h,x){return (h+$A.hashOf(x))|0},0)}
  first(){return this.a[0]}last(){return this.a[this.a.length-1]}
}
$A.LinkedHashSet=LinkedHashSet;$A.HashSet=LinkedHashSet;
class TreeSet extends LinkedHashSet{constructor(x){super();this.sorted=true;if(typeof x==='function'||x&&x.compare)this.cmp=x;else if(x&&x[Symbol.iterator])this.addAll(x)}}
$A.TreeSet=TreeSet;
$A.Collections={sort:function(l,c){l.sort(c)},reverse:function(l){l.a.reverse()},shuffle:function(l,r){var a=l.a;r=r||new Random();for(var i=a.length;i>1;i--){var j=r.nextInt(i),t=a[i-1];a[i-1]=a[j];a[j]=t}},max:function(c,cm){var a=Array.from($A.iter(c)),f=cmpFn(cm);return a.reduce(function(x,y){return f(x,y)>=0?x:y})},min:function(c,cm){var a=Array.from($A.iter(c)),f=cmpFn(cm);return a.reduce(function(x,y){return f(x,y)<=0?x:y})},
  unmodifiableList:function(l){return l},unmodifiableSet:function(l){return l},unmodifiableMap:function(l){return l},emptyList:function(){return new ArrayList()},swap:function(l,i,j){var t=l.a[i];l.a[i]=l.a[j];l.a[j]=t},reverseOrder:function(){return function(a,b){return cmpDef(b,a)}},frequency:function(c,x){return Array.from($A.iter(c)).filter(function(y){return $A.eq(y,x)}).length},addAll:function(c){for(var i=1;i<arguments.length;i++)c.add(arguments[i]);return true},nCopies:function(n,x){var l=new ArrayList();for(var i=0;i<n;i++)l.a.push(x);return l},singletonList:function(x){var l=new ArrayList();l.a=[x];return l}};
$A.Set.of=function(){var s=new LinkedHashSet();[].slice.call(arguments).forEach(function(x){s.add(x)});return s};
$A.Map.of=function(){var m=new HashMap(),a=arguments;for(var i=0;i<a.length;i+=2)m.put(a[i],a[i+1]);return m};
$A.Map.entry=function(k,v){return new Entry(k,v)};
/* ---------- enums ---------- */
class JEnum extends JObject{
  $e(n,o){this.$name=n;this.$ord=o;return this}name(){return this.$name}ordinal(){return this.$ord}toString(){return this.$name}
  compareTo(o){return this.$ord-o.$ord}equals(o){return this===o}hashCode(){return $A.hashOf(this.$name)}getDeclaringClass(){return this.constructor}
}
$A.JEnum=JEnum;
/* ---------- AWT: geometry ---------- */
class Point2D extends JObject{}$A.Point2D=Point2D;
class Pt extends Point2D{constructor(x,y){super();if(x&&typeof x==='object'){this.x=x.x;this.y=x.y}else{this.x=x||0;this.y=y||0}}
  getX(){return this.x}getY(){return this.y}setLocation(x,y){if(typeof x==='object'){this.x=x.x;this.y=x.y}else{this.x=x;this.y=y}}move(x,y){this.x=x;this.y=y}translate(dx,dy){this.x+=dx;this.y+=dy}distance(a,b){var dx=this.x-(typeof a==='object'?a.x:a),dy=this.y-(typeof a==='object'?a.y:b);return Math.sqrt(dx*dx+dy*dy)}
  equals(o){return o&&o.x===this.x&&o.y===this.y}hashCode(){return $A.hash([this.x,this.y])}toString(){return 'java.awt.Point[x='+this.x+',y='+this.y+']'}clone(){return new this.constructor(this.x,this.y)}}
$A.Point=Pt;$A.Point2D.Double=class extends Pt{};$A.Point2D.Float=class extends Pt{};
class Dimension extends JObject{constructor(w,h){super();if(w&&typeof w==='object'){this.width=w.width;this.height=w.height}else{this.width=w||0;this.height=h||0}}getWidth(){return this.width}getHeight(){return this.height}setSize(w,h){if(typeof w==='object'){this.width=w.width;this.height=w.height}else{this.width=w;this.height=h}}equals(o){return o&&o.width===this.width&&o.height===this.height}toString(){return 'java.awt.Dimension[width='+this.width+',height='+this.height+']'}}
$A.Dimension=Dimension;
class Insets extends JObject{constructor(t,l,b,r){super();this.top=t||0;this.left=l||0;this.bottom=b||0;this.right=r||0}}$A.Insets=Insets;
function Shape(){}$A.Shape=class extends JObject{};$A.Shape.$iface=true;
class RectLike extends JObject{
  constructor(x,y,w,h){super();if(x&&typeof x==='object'&&!(typeof x.x!=='number')){this.x=x.x;this.y=x.y;this.width=x.width;this.height=x.height}else if(x&&typeof x==='object'){this.x=0;this.y=0;this.width=x.width;this.height=x.height}else{this.x=x||0;this.y=y||0;this.width=w||0;this.height=h||0}}
  getX(){return this.x}getY(){return this.y}getWidth(){return this.width}getHeight(){return this.height}getCenterX(){return this.x+this.width/2}getCenterY(){return this.y+this.height/2}getMinX(){return this.x}getMinY(){return this.y}getMaxX(){return this.x+this.width}getMaxY(){return this.y+this.height}
  setRect(x,y,w,h){if(typeof x==='object'){this.x=x.x;this.y=x.y;this.width=x.width;this.height=x.height}else{this.x=x;this.y=y;this.width=w;this.height=h}}setBounds(x,y,w,h){this.setRect(x,y,w,h)}setFrame(x,y,w,h){this.setRect(x,y,w,h)}setLocation(x,y){if(typeof x==='object'){this.x=x.x;this.y=x.y}else{this.x=x;this.y=y}}setSize(w,h){this.width=w;this.height=h}translate(dx,dy){this.x+=dx;this.y+=dy}grow(h,v){this.x-=h;this.y-=v;this.width+=2*h;this.height+=2*v}
  isEmpty(){return this.width<=0||this.height<=0}getBounds(){return new Rect(this.x,this.y,this.width,this.height)}getBounds2D(){return new Rect2D(this.x,this.y,this.width,this.height)}getLocation(){return new Pt(this.x,this.y)}getSize(){return new Dimension(this.width,this.height)}
  contains(a,b,c,d){if(typeof a==='object'){b=a.y;a=a.x}if(c!==undefined)return a>=this.x&&b>=this.y&&a+c<=this.x+this.width&&b+d<=this.y+this.height;return this.$in(a,b)}$in(px,py){return px>=this.x&&py>=this.y&&px<this.x+this.width&&py<this.y+this.height}
  intersects(a,b,c,d){if(typeof a==='object'){c=a.width;d=a.height;b=a.y;a=a.x}return a<this.x+this.width&&a+c>this.x&&b<this.y+this.height&&b+d>this.y}
  intersection(o){var x=Math.max(this.x,o.x),y=Math.max(this.y,o.y),x2=Math.min(this.x+this.width,o.x+o.width),y2=Math.min(this.y+this.height,o.y+o.height);return new this.constructor(x,y,Math.max(0,x2-x),Math.max(0,y2-y))}
  union(o){var x=Math.min(this.x,o.x),y=Math.min(this.y,o.y),x2=Math.max(this.x+this.width,o.x+o.width),y2=Math.max(this.y+this.height,o.y+o.height);return new this.constructor(x,y,x2-x,y2-y)}
  add(p){if(typeof p==='object'&&p.width===undefined){var x2=Math.max(this.x+this.width,p.x),y2=Math.max(this.y+this.height,p.y);this.x=Math.min(this.x,p.x);this.y=Math.min(this.y,p.y);this.width=x2-this.x;this.height=y2-this.y}}
  equals(o){return o&&o.x===this.x&&o.y===this.y&&o.width===this.width&&o.height===this.height}$path(){var p=new Path2D();p.rect(this.x,this.y,this.width,this.height);return p}
  toString(){return this.constructor.$jn+'[x='+this.x+',y='+this.y+',width='+this.width+',height='+this.height+']'}clone(){return new this.constructor(this.x,this.y,this.width,this.height)}
}
class Rect extends RectLike{}Rect.$jn='java.awt.Rectangle';$A.Rectangle=Rect;
class Rect2D extends RectLike{}Rect2D.$jn='java.awt.geom.Rectangle2D.Double';$A.Rectangle2D=Rect2D;Rect2D.Double=Rect2D;Rect2D.Float=class extends RectLike{};
class Ell2D extends RectLike{$in(px,py){var rx=this.width/2,ry=this.height/2;if(rx<=0||ry<=0)return false;var nx=(px-this.x)/this.width-.5,ny=(py-this.y)/this.height-.5;return nx*nx+ny*ny<.25}$path(){var p=new Path2D();p.ellipse(this.x+this.width/2,this.y+this.height/2,Math.max(0,this.width/2),Math.max(0,this.height/2),0,0,Math.PI*2);return p}}
Ell2D.$jn='java.awt.geom.Ellipse2D.Double';$A.Ellipse2D=Ell2D;Ell2D.Double=Ell2D;Ell2D.Float=class extends Ell2D{};
class RRect2D extends RectLike{constructor(x,y,w,h,aw,ah){super(x,y,w,h);this.aw=aw||0;this.ah=ah||0}$path(){var p=new Path2D();p.roundRect(this.x,this.y,this.width,this.height,[Math.min(this.aw,this.width)/2]);return p}}$A.RoundRectangle2D=RRect2D;RRect2D.Double=RRect2D;RRect2D.Float=RRect2D;
class Arc2D extends RectLike{constructor(x,y,w,h,s,e,t){super(x,y,w,h);this.start=s||0;this.extent=e||0;this.type=t||0}
  $path(){var p=new Path2D(),cx=this.x+this.width/2,cy=this.y+this.height/2,rx=this.width/2,ry=this.height/2,s=-this.start*Math.PI/180,e=-(this.start+this.extent)*Math.PI/180;
    if(this.type===2)p.moveTo(cx,cy);p.ellipse(cx,cy,rx,ry,0,s,e,this.extent>0);if(this.type===2||this.type===1)p.closePath();return p}}
Arc2D.OPEN=0;Arc2D.CHORD=1;Arc2D.PIE=2;$A.Arc2D=Arc2D;Arc2D.Double=Arc2D;Arc2D.Float=Arc2D;
class Line2D extends JObject{constructor(x1,y1,x2,y2){super();if(x1&&typeof x1==='object'){this.x1=x1.x;this.y1=x1.y;this.x2=y1.x;this.y2=y1.y}else{this.x1=x1||0;this.y1=y1||0;this.x2=x2||0;this.y2=y2||0}}
  getX1(){return this.x1}getY1(){return this.y1}getX2(){return this.x2}getY2(){return this.y2}setLine(a,b,c,d){this.x1=a;this.y1=b;this.x2=c;this.y2=d}
  $path(){var p=new Path2D();p.moveTo(this.x1,this.y1);p.lineTo(this.x2,this.y2);return p}contains(){return false}
  ptSegDist(px,py){var dx=this.x2-this.x1,dy=this.y2-this.y1,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-this.x1)*dx+(py-this.y1)*dy)/l)):0;return Math.hypot(px-(this.x1+t*dx),py-(this.y1+t*dy))}ptLineDist(px,py){var dx=this.x2-this.x1,dy=this.y2-this.y1,l=Math.hypot(dx,dy);return l?Math.abs((px-this.x1)*dy-(py-this.y1)*dx)/l:Math.hypot(px-this.x1,py-this.y1)}
  static linesIntersect(a,b,c,d,e,f,g,h){function o(px,py,qx,qy,rx,ry){var v=(qy-py)*(rx-qx)-(qx-px)*(ry-qy);return v===0?0:v>0?1:2}var o1=o(a,b,c,d,e,f),o2=o(a,b,c,d,g,h),o3=o(e,f,g,h,a,b),o4=o(e,f,g,h,c,d);return o1!==o2&&o3!==o4}}
$A.Line2D=Line2D;Line2D.Double=Line2D;Line2D.Float=Line2D;
class Path2DC extends JObject{
  constructor(rule){super();this.p=new Path2D();this.rule=rule||1;this.cmds=[];this.cx=0;this.cy=0}
  moveTo(x,y){this.p.moveTo(x,y);this.cx=x;this.cy=y;this.cmds.push(['M',x,y])}lineTo(x,y){this.p.lineTo(x,y);this.cx=x;this.cy=y;this.cmds.push(['L',x,y])}
  quadTo(a,b,c,d){this.p.quadraticCurveTo(a,b,c,d);this.cx=c;this.cy=d;this.cmds.push(['Q',a,b,c,d])}curveTo(a,b,c,d,e,f){this.p.bezierCurveTo(a,b,c,d,e,f);this.cx=e;this.cy=f;this.cmds.push(['C',a,b,c,d,e,f])}closePath(){this.p.closePath();this.cmds.push(['Z'])}
  append(s,conn){var q=s.$path();this.p.addPath(q)}reset(){this.p=new Path2D();this.cmds=[]}getCurrentPoint(){return new Pt(this.cx,this.cy)}setWindingRule(r){this.rule=r}getWindingRule(){return this.rule}
  $path(){return this.p}$fillRule(){return this.rule===0?'evenodd':'nonzero'}
  contains(x,y){var c=$A.$measureCtx();return c.isPointInPath(this.p,x,y,this.rule===0?'evenodd':'nonzero')}
  getBounds2D(){var xs=[],ys=[];this.cmds.forEach(function(c){for(var i=1;i<c.length;i+=2){xs.push(c[i]);ys.push(c[i+1])}});if(!xs.length)return new Rect2D(0,0,0,0);var x=Math.min.apply(null,xs),y=Math.min.apply(null,ys);return new Rect2D(x,y,Math.max.apply(null,xs)-x,Math.max.apply(null,ys)-y)}getBounds(){var b=this.getBounds2D();return new Rect(Math.floor(b.x),Math.floor(b.y),Math.ceil(b.width),Math.ceil(b.height))}
  clone(){var n=new Path2DC(this.rule);n.p=new Path2D(this.p);n.cmds=this.cmds.slice();return n}
}
Path2DC.WIND_EVEN_ODD=0;Path2DC.WIND_NON_ZERO=1;$A.Path2D=Path2DC;Path2DC.Double=Path2DC;Path2DC.Float=Path2DC;$A.GeneralPath=Path2DC;
class Polygon extends JObject{constructor(xs,ys,n){super();this.xpoints=xs?xs.slice(0,n):[];this.ypoints=ys?ys.slice(0,n):[];this.npoints=this.xpoints.length}
  addPoint(x,y){this.xpoints.push(x);this.ypoints.push(y);this.npoints++}reset(){this.xpoints=[];this.ypoints=[];this.npoints=0}
  $path(){var p=new Path2D();for(var i=0;i<this.npoints;i++){if(i)p.lineTo(this.xpoints[i],this.ypoints[i]);else p.moveTo(this.xpoints[i],this.ypoints[i])}p.closePath();return p}$fillRule(){return 'evenodd'}
  contains(x,y){if(typeof x==='object'){y=x.y;x=x.x}var c=$A.$measureCtx();return c.isPointInPath(this.$path(),x,y,'evenodd')}
  translate(dx,dy){for(var i=0;i<this.npoints;i++){this.xpoints[i]+=dx;this.ypoints[i]+=dy}}getBounds(){var xs=this.xpoints,ys=this.ypoints;if(!xs.length)return new Rect(0,0,0,0);var x=Math.min.apply(null,xs),y=Math.min.apply(null,ys);return new Rect(x,y,Math.max.apply(null,xs)-x,Math.max.apply(null,ys)-y)}}
$A.Polygon=Polygon;
class PathShape extends JObject{constructor(p){super();this.p=p}$path(){return this.p}contains(x,y){return $A.$measureCtx().isPointInPath(this.p,x,y)}}
/* ---------- AffineTransform ---------- */
class AffineTransform extends JObject{
  constructor(a,b,c,d,e,f){super();if(a&&typeof a==='object'){this.m=a.m.slice()}else if(Array.isArray(a)){this.m=[a[0],a[1],a[2],a[3],a[4]||0,a[5]||0]}else if(a===undefined)this.m=[1,0,0,1,0,0];else this.m=[a,b,c,d,e,f]}
  static getTranslateInstance(x,y){return new AffineTransform(1,0,0,1,x,y)}static getScaleInstance(x,y){return new AffineTransform(x,0,0,y,0,0)}static getRotateInstance(t,x,y){var a=new AffineTransform();a.rotate(t,x,y);return a}static getShearInstance(x,y){return new AffineTransform(1,y,x,1,0,0)}
  setToIdentity(){this.m=[1,0,0,1,0,0]}setTransform(a,b,c,d,e,f){if(a&&a.m)this.m=a.m.slice();else this.m=[a,b,c,d,e,f]}
  translate(x,y){var m=this.m;m[4]=m[0]*x+m[2]*y+m[4];m[5]=m[1]*x+m[3]*y+m[5]}
  rotate(t,x,y){if(x!==undefined)this.translate(x,y);var c=Math.cos(t),s=Math.sin(t),m=this.m,a=m[0]*c+m[2]*s,b=m[1]*c+m[3]*s,cc=-m[0]*s+m[2]*c,d=-m[1]*s+m[3]*c;m[0]=a;m[1]=b;m[2]=cc;m[3]=d;if(x!==undefined)this.translate(-x,-y)}
  scale(x,y){var m=this.m;m[0]*=x;m[1]*=x;m[2]*=y;m[3]*=y}shear(sx,sy){var m=this.m,a=m[0]+m[2]*sy,b=m[1]+m[3]*sy,c=m[2]+m[0]*sx,d=m[3]+m[1]*sx;m[0]=a;m[1]=b;m[2]=c;m[3]=d}
  concatenate(o){var m=this.m,n=o.m;this.m=[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]]}
  preConcatenate(o){var c=new AffineTransform(o);c.concatenate(this);this.m=c.m}
  transform(p,d){if(Array.isArray(p)){return}var m=this.m,x=m[0]*p.x+m[2]*p.y+m[4],y=m[1]*p.x+m[3]*p.y+m[5];d=d||new Pt();d.x=x;d.y=y;return d}
  deltaTransform(p,d){var m=this.m,x=m[0]*p.x+m[2]*p.y,y=m[1]*p.x+m[3]*p.y;d=d||new Pt();d.x=x;d.y=y;return d}
  inverseTransform(p,d){var m=this.m,det=m[0]*m[3]-m[1]*m[2];var x=p.x-m[4],y=p.y-m[5];d=d||new Pt();d.x=(m[3]*x-m[2]*y)/det;d.y=(-m[1]*x+m[0]*y)/det;return d}
  createInverse(){var m=this.m,det=m[0]*m[3]-m[1]*m[2];return new AffineTransform(m[3]/det,-m[1]/det,-m[2]/det,m[0]/det,(m[2]*m[5]-m[3]*m[4])/det,(m[1]*m[4]-m[0]*m[5])/det)}
  createTransformedShape(s){var p=new Path2D();var mm=new DOMMatrix(this.m);p.addPath(s.$path(),mm);return new PathShape(p)}
  getScaleX(){return this.m[0]}getScaleY(){return this.m[3]}getShearX(){return this.m[2]}getShearY(){return this.m[1]}getTranslateX(){return this.m[4]}getTranslateY(){return this.m[5]}isIdentity(){var m=this.m;return m[0]===1&&m[1]===0&&m[2]===0&&m[3]===1&&m[4]===0&&m[5]===0}
  clone(){return new AffineTransform(this)}equals(o){return o&&o.m.every(function(v,i){return v===this.m[i]}.bind(this))}
}
$A.AffineTransform=AffineTransform;
/* ---------- Color & paints ---------- */
function clamp8(v){return v<0?0:v>255?255:v|0}
class Color extends JObject{
  constructor(r,g,b,a){super();
    if(g===undefined){this.r=(r>>16)&255;this.g=(r>>8)&255;this.b=r&255;this.a=255}
    else if(b===undefined){this.r=(r>>16)&255;this.g=(r>>8)&255;this.b=r&255;this.a=g?((r>>>24)&255):255}
    else{this.r=clamp8(r);this.g=clamp8(g);this.b=clamp8(b);this.a=a===undefined?255:clamp8(a)}
  }
  static fromFloat(r,g,b,a){return new Color(Math.round(r*255),Math.round(g*255),Math.round(b*255),a===undefined?255:Math.round(a*255))}
  getRed(){return this.r}getGreen(){return this.g}getBlue(){return this.b}getAlpha(){return this.a}getRGB(){return ((this.a<<24)|(this.r<<16)|(this.g<<8)|this.b)|0}
  brighter(){var f=1/.7,r=this.r,g=this.g,b=this.b;if(r===0&&g===0&&b===0)return new Color(3,3,3,this.a);if(r>0&&r<3)r=3;if(g>0&&g<3)g=3;if(b>0&&b<3)b=3;return new Color(Math.min(255,r*f|0),Math.min(255,g*f|0),Math.min(255,b*f|0),this.a)}
  darker(){return new Color(Math.max(0,this.r*.7|0),Math.max(0,this.g*.7|0),Math.max(0,this.b*.7|0),this.a)}
  $style(){return this.$c||(this.$c='rgba('+this.r+','+this.g+','+this.b+','+(this.a/255)+')')}
  equals(o){return o instanceof Color&&o.getRGB()===this.getRGB()}hashCode(){return this.getRGB()}toString(){return 'java.awt.Color[r='+this.r+',g='+this.g+',b='+this.b+']'}
  getRGBComponents(){return[this.r/255,this.g/255,this.b/255,this.a/255]}getRGBColorComponents(){return[this.r/255,this.g/255,this.b/255]}
  static HSBtoRGB(h,s,v){var r=0,g=0,b=0;if(s===0){r=g=b=Math.floor(v*255+.5)}else{var hh=(h-Math.floor(h))*6,f=hh-Math.floor(hh),p=v*(1-s),q=v*(1-s*f),t=v*(1-s*(1-f));switch(Math.floor(hh)){case 0:r=v;g=t;b=p;break;case 1:r=q;g=v;b=p;break;case 2:r=p;g=v;b=t;break;case 3:r=p;g=q;b=v;break;case 4:r=t;g=p;b=v;break;case 5:r=v;g=p;b=q;break}r=Math.floor(r*255+.5);g=Math.floor(g*255+.5);b=Math.floor(b*255+.5)}return (0xff000000|(r<<16)|(g<<8)|b)|0}
  static getHSBColor(h,s,v){return new Color(Color.HSBtoRGB(h,s,v),true)}
  static RGBtoHSB(r,g,b,o){var mx=Math.max(r,g,b),mn=Math.min(r,g,b),br=mx/255,sat=mx?(mx-mn)/mx:0,hue=0;if(sat){var rc=(mx-r)/(mx-mn),gc=(mx-g)/(mx-mn),bc=(mx-b)/(mx-mn);hue=r===mx?bc-gc:g===mx?2+rc-bc:4+gc-rc;hue/=6;if(hue<0)hue+=1}o=o||[0,0,0];o[0]=hue;o[1]=sat;o[2]=br;return o}
  static decode(s){return new Color(parseInt(String(s).replace('#',''),16))}
  $fill(){return this.$style()}
}
var CC={white:[255,255,255],lightGray:[192,192,192],gray:[128,128,128],darkGray:[64,64,64],black:[0,0,0],red:[255,0,0],pink:[255,175,175],orange:[255,200,0],yellow:[255,255,0],green:[0,255,0],magenta:[255,0,255],cyan:[0,255,255],blue:[0,0,255]};
Object.keys(CC).forEach(function(k){var c=CC[k];Color[k]=new Color(c[0],c[1],c[2]);var up=k.replace(/([A-Z])/g,'_$1').toUpperCase();Color[up]=Color[k]});
Color.$jn='java.awt.Color';$A.Color=Color;
$A.Paint=class extends JObject{};$A.Paint.$iface=true;$A.Stroke=class extends JObject{};$A.Stroke.$iface=true;$A.Composite=class extends JObject{};$A.Composite.$iface=true;
class GradientPaint extends JObject{constructor(x1,y1,c1,x2,y2,c2,cyc){super();if(typeof x1==='object'){this.x1=x1.x;this.y1=x1.y;this.c1=y1;this.x2=c1.x;this.y2=c1.y;this.c2=x2;this.cyc=!!y2}else{this.x1=x1;this.y1=y1;this.c1=c1;this.x2=x2;this.y2=y2;this.c2=c2;this.cyc=!!cyc}}
  getColor1(){return this.c1}getColor2(){return this.c2}isCyclic(){return this.cyc}
  $fill(ctx){var g=ctx.createLinearGradient(this.x1,this.y1,this.x2,this.y2);g.addColorStop(0,this.c1.$style());g.addColorStop(1,this.c2.$style());return g}}
$A.GradientPaint=GradientPaint;
function stops(g,fr,cols){for(var i=0;i<fr.length;i++)g.addColorStop(Math.max(0,Math.min(1,fr[i])),cols[i].$style())}
class LinearGradientPaint extends JObject{constructor(x1,y1,x2,y2,fr,cols){super();if(typeof x1==='object'){this.x1=x1.x;this.y1=x1.y;this.x2=y1.x;this.y2=y1.y;this.fr=x2;this.cols=fr}else{this.x1=x1;this.y1=y1;this.x2=x2;this.y2=y2;this.fr=fr;this.cols=cols}}
  $fill(ctx){var g=ctx.createLinearGradient(this.x1,this.y1,this.x2,this.y2);stops(g,this.fr,this.cols);return g}}
$A.LinearGradientPaint=LinearGradientPaint;$A.MultipleGradientPaint=class extends JObject{};
class RadialGradientPaint extends JObject{constructor(a,b,c,d,e,f,g){super();
    if(typeof a==='object'){this.cx=a.x;this.cy=a.y;this.r=b;this.fx=this.cx;this.fy=this.cy;if(d&&d.x!==undefined&&!Array.isArray(d)){this.fx=d.x;this.fy=d.y;this.fr=e;this.cols=f}else{this.fr=c;this.cols=d}}
    else{this.cx=a;this.cy=b;this.r=c;this.fx=a;this.fy=b;if(typeof d==='number'){this.fx=d;this.fy=e;this.fr=f;this.cols=g}else{this.fr=d;this.cols=e}}}
  $fill(ctx){var g=ctx.createRadialGradient(this.fx,this.fy,0,this.cx,this.cy,this.r);stops(g,this.fr,this.cols);return g}}
$A.RadialGradientPaint=RadialGradientPaint;
class BasicStroke extends JObject{constructor(w,cap,join,ml,dash,ph){super();this.w=w===undefined?1:w;this.cap=cap||0;this.join=join===undefined?0:join;this.ml=ml||10;this.dash=dash||null;this.ph=ph||0}
  getLineWidth(){return this.w}getEndCap(){return this.cap}getLineJoin(){return this.join}getDashArray(){return this.dash}createStrokedShape(s){return s}}
BasicStroke.CAP_BUTT=0;BasicStroke.CAP_ROUND=1;BasicStroke.CAP_SQUARE=2;BasicStroke.JOIN_MITER=0;BasicStroke.JOIN_ROUND=1;BasicStroke.JOIN_BEVEL=2;$A.BasicStroke=BasicStroke;
var ACOPS={1:'destination-out',2:'copy',3:'source-over',4:'destination-over',5:'source-in',6:'destination-in',7:'source-out',8:'destination-out',9:'source-over',10:'source-atop',11:'destination-atop',12:'xor'};
class AlphaComposite extends JObject{constructor(r,a){super();this.rule=r;this.alpha=a===undefined?1:a}derive(a){if(typeof a==='number'&&a>=1&&Number.isInteger(a)&&arguments.length===1&&a>1)return new AlphaComposite(a,this.alpha);return new AlphaComposite(this.rule,a)}getAlpha(){return this.alpha}getRule(){return this.rule}
  static getInstance(r,a){return new AlphaComposite(r,a)}}
[['CLEAR',1,'Clear'],['SRC',2,'Src'],['SRC_OVER',3,'SrcOver'],['DST_OVER',4,'DstOver'],['SRC_IN',5,'SrcIn'],['DST_IN',6,'DstIn'],['SRC_OUT',7,'SrcOut'],['DST_OUT',8,'DstOut'],['DST',9,'Dst'],['SRC_ATOP',10,'SrcAtop'],['DST_ATOP',11,'DstAtop'],['XOR',12,'Xor']].forEach(function(r){AlphaComposite[r[0]]=r[1];AlphaComposite[r[2]]=new AlphaComposite(r[1],1)});
$A.AlphaComposite=AlphaComposite;
class RenderingHints extends JObject{constructor(k,v){super();this.m={};if(k!==undefined)this.m[k]=v}put(k,v){this.m[k]=v}get(k){return this.m[k]}}
['ANTIALIASING','RENDERING','TEXT_ANTIALIASING','INTERPOLATION','STROKE_CONTROL','FRACTIONALMETRICS','COLOR_RENDERING','DITHERING','ALPHA_INTERPOLATION'].forEach(function(k){RenderingHints['KEY_'+k]='k:'+k});
['ANTIALIAS_ON','ANTIALIAS_OFF','ANTIALIAS_DEFAULT','RENDER_QUALITY','RENDER_SPEED','RENDER_DEFAULT','TEXT_ANTIALIAS_ON','TEXT_ANTIALIAS_OFF','TEXT_ANTIALIAS_DEFAULT','INTERPOLATION_BILINEAR','INTERPOLATION_BICUBIC','INTERPOLATION_NEAREST_NEIGHBOR','STROKE_PURE','STROKE_NORMALIZE','STROKE_DEFAULT','FRACTIONALMETRICS_ON','FRACTIONALMETRICS_OFF','COLOR_RENDER_QUALITY','DITHER_ENABLE','DITHER_DISABLE','ALPHA_INTERPOLATION_QUALITY'].forEach(function(k){RenderingHints['VALUE_'+k]='v:'+k});
$A.RenderingHints=RenderingHints;
/* ---------- Font ---------- */
var FAM={monospaced:'monospace',courier:'monospace','courier new':'monospace',monospace:'monospace',serif:'serif','times new roman':'serif',timesroman:'serif',times:'serif',georgia:'serif',sansserif:'sans-serif',dialog:'sans-serif',dialoginput:'monospace',arial:'Arial,sans-serif',helvetica:'Helvetica,Arial,sans-serif',verdana:'Verdana,sans-serif','sans-serif':'sans-serif'};
class Font extends JObject{constructor(n,s,z){super();this.name=n||'Dialog';this.style=s||0;this.size=z===undefined?12:z}
  getName(){return this.name}getFamily(){return this.name}getFontName(){return this.name}getStyle(){return this.style}getSize(){return Math.round(this.size)}getSize2D(){return this.size}isBold(){return (this.style&1)!==0}isItalic(){return (this.style&2)!==0}isPlain(){return this.style===0}
  deriveFont(a,b){if(b!==undefined)return new Font(this.name,a,b);if(typeof a==='number'&&Number.isInteger(a)&&a<4&&a>=0)return new Font(this.name,a,this.size);return new Font(this.name,this.style,a)}
  $css(){return (this.style&2?'italic ':'')+(this.style&1?'bold ':'')+this.size+'px '+(FAM[this.name.toLowerCase()]||('"'+this.name+'",sans-serif'))}
  toString(){return 'java.awt.Font[family='+this.name+',name='+this.name+',style='+['plain','bold','italic','bolditalic'][this.style]+',size='+this.getSize()+']'}equals(o){return o instanceof Font&&o.name===this.name&&o.style===this.style&&o.size===this.size}}
Font.PLAIN=0;Font.BOLD=1;Font.ITALIC=2;Font.ROMAN_BASELINE=0;Font.SANS_SERIF='SansSerif';Font.SERIF='Serif';Font.MONOSPACED='Monospaced';Font.DIALOG='Dialog';Font.DIALOG_INPUT='DialogInput';
Font.decode=function(s){return new Font('Dialog',0,12)};Font.createFont=function(){return new Font()};
$A.Font=Font;
var mctx=null;$A.$measureCtx=function(){if(!mctx){var c=new OffscreenCanvas(4,4);mctx=c.getContext('2d')}return mctx};
class FontMetrics extends JObject{constructor(f){super();this.f=f||new Font()}
  stringWidth(s){var c=$A.$measureCtx();c.font=this.f.$css();return Math.round(c.measureText(str(s)).width)}charWidth(c){return this.stringWidth(typeof c==='number'?String.fromCharCode(c):c)}charsWidth(a,o,n){return this.stringWidth(String.fromCharCode.apply(null,a.slice(o,o+n)))}
  getAscent(){return Math.round(this.f.size*.9)}getDescent(){return Math.round(this.f.size*.25)}getLeading(){return 0}getHeight(){return this.getAscent()+this.getDescent()+this.getLeading()}getMaxAscent(){return this.getAscent()}getMaxDescent(){return this.getDescent()}getFont(){return this.f}
  getStringBounds(s){return new Rect2D(0,-this.getAscent(),this.stringWidth(s),this.getHeight())}}
$A.FontMetrics=FontMetrics;
/* ---------- BufferedImage & Graphics2D ---------- */
class BufferedImage extends JObject{constructor(w,h,t){super();this.w=w;this.h=h;this.type=t||2;this.cv=new OffscreenCanvas(Math.max(1,w),Math.max(1,h))}
  getWidth(){return this.w}getHeight(){return this.h}getType(){return this.type}createGraphics(){return new Graphics2D(this.cv.getContext('2d'),this.w,this.h)}getGraphics(){return this.createGraphics()}
  getRGB(x,y){var d=this.cv.getContext('2d').getImageData(x,y,1,1).data;return ((d[3]<<24)|(d[0]<<16)|(d[1]<<8)|d[2])|0}
  setRGB(x,y,v){var c=this.cv.getContext('2d'),id=c.createImageData(1,1);id.data[0]=(v>>16)&255;id.data[1]=(v>>8)&255;id.data[2]=v&255;id.data[3]=this.type===1?255:((v>>>24)&255);c.putImageData(id,x,y)}
  getSubimage(x,y,w,h){var b=new BufferedImage(w,h,this.type);b.cv.getContext('2d').drawImage(this.cv,x,y,w,h,0,0,w,h);return b}flush(){}getScaledInstance(w,h){var b=new BufferedImage(w,h,this.type);b.cv.getContext('2d').drawImage(this.cv,0,0,w,h);return b}}
BufferedImage.TYPE_INT_RGB=1;BufferedImage.TYPE_INT_ARGB=2;BufferedImage.TYPE_INT_ARGB_PRE=3;BufferedImage.TYPE_INT_BGR=4;BufferedImage.TYPE_3BYTE_BGR=5;BufferedImage.TYPE_4BYTE_ABGR=6;BufferedImage.TYPE_BYTE_GRAY=10;BufferedImage.TYPE_CUSTOM=0;
$A.BufferedImage=BufferedImage;$A.Image=class extends JObject{};$A.Image.SCALE_SMOOTH=4;$A.Image.SCALE_FAST=2;$A.Image.SCALE_DEFAULT=1;$A.ImageObserver=lib('ImageObserver');
function toPath(s){if(s&&s.$path)return s.$path();throw new $A.IllegalArgumentException('unsupported Shape')}
class Graphics2D extends JObject{
  constructor(ctx,w,h,parent){super();this.ctx=ctx;this.w=w;this.h=h;
    if(parent){this.m=parent.m.slice();this.paint=parent.paint;this.color=parent.color;this.stroke=parent.stroke;this.font=parent.font;this.alpha=parent.alpha;this.op=parent.op;this.clips=parent.clips.slice();this.hints=parent.hints;this.bg=parent.bg;this.comp=parent.comp}
    else{this.m=[1,0,0,1,0,0];this.color=Color.white;this.paint=Color.white;this.stroke=new BasicStroke();this.font=new Font('Dialog',0,12);this.alpha=1;this.op='source-over';this.clips=[];this.hints={};this.bg=Color.black;this.comp=AlphaComposite.SrcOver}}
  create(a,b,c,d){var g=new Graphics2D(this.ctx,this.w,this.h,this);if(a!==undefined){g.translate(a,b);g.clipRect(0,0,c,d)}return g}dispose(){}
  $b(){var c=this.ctx,m=this.m;c.save();
    for(var i=0;i<this.clips.length;i++){var k=this.clips[i];c.setTransform(k.m[0],k.m[1],k.m[2],k.m[3],k.m[4],k.m[5]);c.clip(k.p,k.r)}
    c.setTransform(m[0],m[1],m[2],m[3],m[4],m[5]);c.globalAlpha=this.alpha;c.globalCompositeOperation=this.op;return c}
  $e(){this.ctx.restore()}
  $fillP(c){c.fillStyle=this.paint.$fill?this.paint.$fill(c):this.color.$style()}
  setColor(col){if(col){this.color=col;this.paint=col}}getColor(){return this.color}setPaint(p){if(p){this.paint=p;if(p instanceof Color)this.color=p}}getPaint(){return this.paint}
  setBackground(c){this.bg=c}getBackground(){return this.bg}setStroke(s){if(s)this.stroke=s}getStroke(){return this.stroke}setFont(f){if(f)this.font=f}getFont(){return this.font}
  setComposite(c){this.comp=c;this.alpha=c.alpha;this.op=ACOPS[c.rule]||'source-over'}getComposite(){return this.comp}
  setRenderingHint(k,v){this.hints[k]=v}getRenderingHint(k){return this.hints[k]}setRenderingHints(h){if(h&&h.m)for(var k in h.m)this.hints[k]=h.m[k]}addRenderingHints(h){this.setRenderingHints(h)}getRenderingHints(){var r=new RenderingHints();r.m=Object.assign({},this.hints);return r}
  setPaintMode(){}setXORMode(){}
  getFontMetrics(f){return new FontMetrics(f||this.font)}getFontRenderContext(){return{}}
  translate(x,y){var m=this.m;m[4]=m[0]*x+m[2]*y+m[4];m[5]=m[1]*x+m[3]*y+m[5]}
  rotate(t,x,y){if(x!==undefined)this.translate(x,y);var c=Math.cos(t),s=Math.sin(t),m=this.m,a=m[0]*c+m[2]*s,b=m[1]*c+m[3]*s,cc=-m[0]*s+m[2]*c,d=-m[1]*s+m[3]*c;m[0]=a;m[1]=b;m[2]=cc;m[3]=d;if(x!==undefined)this.translate(-x,-y)}
  scale(x,y){var m=this.m;m[0]*=x;m[1]*=x;m[2]*=y;m[3]*=y}shear(sx,sy){var m=this.m,a=m[0]+m[2]*sy,b=m[1]+m[3]*sy,c=m[2]+m[0]*sx,d=m[3]+m[1]*sx;m[0]=a;m[1]=b;m[2]=c;m[3]=d}
  transform(at){var t=new AffineTransform(this.m[0],this.m[1],this.m[2],this.m[3],this.m[4],this.m[5]);t.concatenate(at);this.m=t.m}setTransform(at){this.m=at.m.slice()}getTransform(){return new AffineTransform(this.m[0],this.m[1],this.m[2],this.m[3],this.m[4],this.m[5])}
  setClip(s,y,w,h){this.clips=[];if(s==null)return;if(typeof s==='number'){this.clipRect(s,y,w,h)}else this.clip(s)}
  clip(s){this.clips.push({p:toPath(s),r:s.$fillRule?s.$fillRule():'nonzero',m:this.m.slice()})}clipRect(x,y,w,h){var p=new Path2D();p.rect(x,y,w,h);this.clips.push({p:p,r:'nonzero',m:this.m.slice()})}
  getClip(){return null}getClipBounds(){return new Rect(0,0,this.w,this.h)}hit(){return false}
  $stroke(c,p){var s=this.stroke;c.lineWidth=s.w||0.0001;c.lineCap=s.cap===1?'round':s.cap===2?'square':'butt';c.lineJoin=s.join===1?'round':s.join===2?'bevel':'miter';c.miterLimit=s.ml;c.setLineDash(s.dash||[]);c.lineDashOffset=s.ph;
    if(this.paint.$fill)c.strokeStyle=this.paint.$fill(c);else c.strokeStyle=this.color.$style();c.stroke(p)}
  draw(s){var c=this.$b();this.$stroke(c,toPath(s));this.$e()}
  fill(s){var c=this.$b();this.$fillP(c);c.fill(toPath(s),s.$fillRule?s.$fillRule():'nonzero');this.$e()}
  $line(x1,y1,x2,y2){var c=this.$b(),p=new Path2D();p.moveTo(x1,y1);p.lineTo(x2,y2);this.$stroke(c,p);this.$e()}drawLine(a,b,c,d){this.$line(a,b,c,d)}
  drawRect(x,y,w,h){var c=this.$b(),p=new Path2D();p.rect(x,y,w,h);this.$stroke(c,p);this.$e()}
  fillRect(x,y,w,h){var c=this.$b();this.$fillP(c);c.fillRect(x,y,w,h);this.$e()}
  clearRect(x,y,w,h){var c=this.$b();c.globalCompositeOperation='copy';c.globalAlpha=1;c.fillStyle=this.bg.$style();c.clearRect(x,y,w,h);if(this.bg.a)c.fillRect(x,y,w,h);this.$e()}
  drawRoundRect(x,y,w,h,aw,ah){this.draw(new RRect2D(x,y,w,h,aw,ah))}fillRoundRect(x,y,w,h,aw,ah){this.fill(new RRect2D(x,y,w,h,aw,ah))}
  draw3DRect(x,y,w,h){this.drawRect(x,y,w,h)}fill3DRect(x,y,w,h){this.fillRect(x,y,w,h)}
  drawOval(x,y,w,h){this.draw(new Ell2D(x,y,w,h))}fillOval(x,y,w,h){this.fill(new Ell2D(x,y,w,h))}
  drawArc(x,y,w,h,s,e){this.draw(new Arc2D(x,y,w,h,s,e,0))}fillArc(x,y,w,h,s,e){this.fill(new Arc2D(x,y,w,h,s,e,2))}
  drawPolygon(xs,ys,n){var p=xs instanceof Polygon?xs:new Polygon(xs,ys,n);this.draw(p)}fillPolygon(xs,ys,n){var p=xs instanceof Polygon?xs:new Polygon(xs,ys,n);this.fill(p)}
  drawPolyline(xs,ys,n){var c=this.$b(),p=new Path2D();for(var i=0;i<n;i++){if(i)p.lineTo(xs[i],ys[i]);else p.moveTo(xs[i],ys[i])}this.$stroke(c,p);this.$e()}
  drawString(s,x,y){var c=this.$b();this.$fillP(c);c.font=this.font.$css();c.textBaseline='alphabetic';c.fillText(str(s),x,y);this.$e()}
  drawChars(a,o,n,x,y){this.drawString(String.fromCharCode.apply(null,a.slice(o,o+n)),x,y)}
  drawImage(img){var a=arguments,c=this.$b(),src=img&&img.cv,ok=true;if(!src){this.$e();return false}
    try{
      if(a.length===3&&a[1]&&a[1].m){var m=a[1].m;c.transform(m[0],m[1],m[2],m[3],m[4],m[5]);c.drawImage(src,0,0)}
      else if(typeof a[1]==='number'&&typeof a[2]==='number'){
        if(a.length>=10&&typeof a[9]==='number'){c.drawImage(src,a[5],a[6],a[7]-a[5],a[8]-a[6],a[1],a[2],a[3]-a[1],a[4]-a[2])}
        else if(typeof a[3]==='number'&&typeof a[4]==='number')c.drawImage(src,a[1],a[2],a[3],a[4]);
        else c.drawImage(src,a[1],a[2])}
    }catch(e){ok=false}
    this.$e();return ok}
  getDeviceConfiguration(){return{}}
}
$A.Graphics2D=Graphics2D;$A.Graphics=Graphics2D;
/* ---------- events ---------- */
class EventObject extends JObject{constructor(s){super();this.src=s;this.consumed=false}getSource(){return this.src}consume(){this.consumed=true}isConsumed(){return this.consumed}}
$A.EventObject=EventObject;
class InputEvent extends EventObject{
  isShiftDown(){return (this.mods&64)!==0}isControlDown(){return (this.mods&128)!==0}isAltDown(){return (this.mods&512)!==0}isMetaDown(){return false}getModifiersEx(){return this.mods}getModifiers(){return this.mods}getWhen(){return this.when||0}getID(){return this.id}isAltGraphDown(){return false}}
InputEvent.SHIFT_DOWN_MASK=64;InputEvent.CTRL_DOWN_MASK=128;InputEvent.ALT_DOWN_MASK=512;InputEvent.META_DOWN_MASK=256;InputEvent.BUTTON1_DOWN_MASK=1024;InputEvent.BUTTON2_DOWN_MASK=2048;InputEvent.BUTTON3_DOWN_MASK=4096;InputEvent.SHIFT_MASK=1;InputEvent.CTRL_MASK=2;InputEvent.ALT_MASK=8;
$A.InputEvent=InputEvent;
class MouseEvent extends InputEvent{constructor(src,id,x,y,btn,clicks,mods){super(src);this.id=id;this.x=x;this.y=y;this.btn=btn||0;this.clicks=clicks||0;this.mods=mods||0}
  getX(){return this.x}getY(){return this.y}getPoint(){return new Pt(this.x,this.y)}getButton(){return this.btn}getClickCount(){return this.clicks}isPopupTrigger(){return this.btn===3}getXOnScreen(){return this.x}getYOnScreen(){return this.y}getLocationOnScreen(){return new Pt(this.x,this.y)}translatePoint(dx,dy){this.x+=dx;this.y+=dy}
  getWheelRotation(){return this.wr||0}getPreciseWheelRotation(){return this.wr||0}getScrollAmount(){return 3}getUnitsToScroll(){return (this.wr||0)*3}
  static getMouseModifiersText(){return ''}toString(){return 'java.awt.event.MouseEvent[id='+this.id+',('+this.x+','+this.y+'),button='+this.btn+']'}}
MouseEvent.MOUSE_CLICKED=500;MouseEvent.MOUSE_PRESSED=501;MouseEvent.MOUSE_RELEASED=502;MouseEvent.MOUSE_MOVED=503;MouseEvent.MOUSE_ENTERED=504;MouseEvent.MOUSE_EXITED=505;MouseEvent.MOUSE_DRAGGED=506;MouseEvent.MOUSE_WHEEL=507;MouseEvent.NOBUTTON=0;MouseEvent.BUTTON1=1;MouseEvent.BUTTON2=2;MouseEvent.BUTTON3=3;
$A.MouseEvent=MouseEvent;$A.MouseWheelEvent=MouseEvent;
var VK={SPACE:32,ENTER:10,ESCAPE:27,BACK_SPACE:8,TAB:9,SHIFT:16,CONTROL:17,ALT:18,DELETE:127,INSERT:155,HOME:36,END:35,PAGE_UP:33,PAGE_DOWN:34,LEFT:37,UP:38,RIGHT:39,DOWN:40,COMMA:44,PERIOD:46,SLASH:47,SEMICOLON:59,EQUALS:61,MINUS:45,PLUS:521,OPEN_BRACKET:91,CLOSE_BRACKET:93,BACK_SLASH:92,QUOTE:222,BACK_QUOTE:192,CAPS_LOCK:20,ADD:107,SUBTRACT:109,MULTIPLY:106,DIVIDE:111,UNDEFINED:0,WINDOWS:524,META:157,PAUSE:19,PRINTSCREEN:154};
for(var i=0;i<26;i++)VK[String.fromCharCode(65+i)]=65+i;for(var j=0;j<10;j++){VK[String(j)]=48+j;VK['NUMPAD'+j]=96+j}for(var f=1;f<=12;f++)VK['F'+f]=111+f;
class KeyEvent extends InputEvent{constructor(src,id,code,ch,mods){super(src);this.id=id;this.code=code;this.ch=ch===undefined?65535:ch;this.mods=mods||0}
  getKeyCode(){return this.code}getKeyChar(){return this.ch}setKeyChar(c){this.ch=c}getExtendedKeyCode(){return this.code}isActionKey(){return this.code>=112&&this.code<=123||this.code>=33&&this.code<=40}
  static getKeyText(c){for(var k in VK)if(VK[k]===c&&k.length>1)return k.charAt(0)+k.slice(1).toLowerCase().replace(/_/g,' ');for(var k2 in VK)if(VK[k2]===c)return k2;return 'Unknown keyCode: 0x'+c.toString(16)}
  toString(){return 'java.awt.event.KeyEvent[id='+this.id+',keyCode='+this.code+']'}}
Object.keys(VK).forEach(function(k){KeyEvent['VK_'+k]=VK[k]});KeyEvent.KEY_TYPED=400;KeyEvent.KEY_PRESSED=401;KeyEvent.KEY_RELEASED=402;KeyEvent.CHAR_UNDEFINED=65535;
$A.KeyEvent=KeyEvent;
class ActionEvent extends EventObject{constructor(s,id,cmd){super(s);this.id=id;this.cmd=cmd||null}getActionCommand(){return this.cmd}getID(){return this.id}getWhen(){return Date.now()}getModifiers(){return 0}}ActionEvent.ACTION_PERFORMED=1001;$A.ActionEvent=ActionEvent;
$A.WindowEvent=class extends EventObject{};$A.WindowEvent.WINDOW_CLOSING=201;$A.ComponentEvent=class extends EventObject{};
['MouseListener','MouseMotionListener','KeyListener','MouseWheelListener','ActionListener','WindowListener','ComponentListener'].forEach(function(n){var c=lib(n);c.$iface=true});
['MouseAdapter','MouseMotionAdapter','KeyAdapter','WindowAdapter','ComponentAdapter'].forEach(function(n){lib(n)});
function callL(l,name,ev){if(!l)return;if(typeof l==='function')l(ev);else if(typeof l[name]==='function')l[name](ev)}
/* ---------- error reporting ---------- */
var seenErr={};
function report(e,thread){
  if(e&&e.$exit)return;
  var w=$A.wrap(e),msg='Exception in thread "'+thread+'" '+w.toString()+'\n';
  var k=msg;seenErr[k]=(seenErr[k]||0)+1;if(seenErr[k]>3)return;
  $A.System.err.print(msg+(w.stack&&!(w instanceof Throwable&&false)?'':'')) ;
  if(seenErr[k]===3)$A.System.err.print('(further identical exceptions are hidden)\n');
}
$A.$report=report;
/* ---------- components ---------- */
var GRAY=new Color(238,238,238);
class Component extends JObject{
  constructor(){super();this.$x=0;this.$y=0;this.$w=0;this.$h=0;this.$pref=null;this.$bg=null;this.$fg=null;this.$fnt=null;this.$ls={mouse:[],motion:[],wheel:[],key:[],comp:[]};this.$kids=[];this.$parent=null;this.$vis=true;this.$opaque=false;this.$layout=null;this.$cons=null;this.$name=null;this.$focusable=false}
  setPreferredSize(d){this.$pref=new Dimension(d.width,d.height)}getPreferredSize(){return this.$prefSize()}getMinimumSize(){return new Dimension(0,0)}getMaximumSize(){return new Dimension(32767,32767)}setMinimumSize(){}setMaximumSize(){}
  setSize(w,h){if(typeof w==='object'){h=w.height;w=w.width}this.$w=w;this.$h=h;this.$resized()}getSize(){return new Dimension(this.$w,this.$h)}
  setBounds(x,y,w,h){if(typeof x==='object'){y=x.y;w=x.width;h=x.height;x=x.x}this.$x=x;this.$y=y;this.$w=w;this.$h=h;this.$resized()}getBounds(){return new Rect(this.$x,this.$y,this.$w,this.$h)}
  setLocation(x,y){if(typeof x==='object'){y=x.y;x=x.x}this.$x=x;this.$y=y}getLocation(){return new Pt(this.$x,this.$y)}getLocationOnScreen(){return new Pt(this.$absX(),this.$absY())}
  $resized(){var self=this;this.$ls.comp.forEach(function(l){callL(l,'componentResized',new EventObject(self))});this.$needLayout=true}
  getWidth(){return this.$w}getHeight(){return this.$h}getX(){return this.$x}getY(){return this.$y}
  setBackground(c){this.$bg=c;this.repaint()}getBackground(){return this.$bg||(this.$parent?this.$parent.getBackground():GRAY)}setForeground(c){this.$fg=c}getForeground(){return this.$fg||(this.$parent?this.$parent.getForeground():Color.black)}
  setFont(f){this.$fnt=f}getFont(){return this.$fnt||(this.$parent&&this.$parent.getFont())||new Font('Dialog',0,12)}getFontMetrics(f){return new FontMetrics(f||this.getFont())}
  setFocusable(b){this.$focusable=b}isFocusable(){return this.$focusable}requestFocus(){var w=this.$root();if(w)w.$focus=this}requestFocusInWindow(){this.requestFocus();return true}isFocusOwner(){var w=this.$root();return !!w&&w.$focus===this}setFocusTraversalKeysEnabled(){}
  setVisible(b){this.$vis=b;this.repaint()}isVisible(){return this.$vis}isShowing(){return this.$vis}isDisplayable(){return true}isEnabled(){return true}setEnabled(){}setOpaque(b){this.$opaque=b}isOpaque(){return this.$opaque}
  setCursor(){}getCursor(){return null}setDoubleBuffered(){}setIgnoreRepaint(){}setName(n){this.$name=n}getName(){return this.$name}setToolTipText(){}setBorder(){}getBorder(){return null}setLayout(l){this.$layout=l;this.$needLayout=true}getLayout(){return this.$layout}
  addMouseListener(l){this.$ls.mouse.push(l)}addMouseMotionListener(l){this.$ls.motion.push(l)}addMouseWheelListener(l){this.$ls.wheel.push(l)}addKeyListener(l){this.$ls.key.push(l)}addComponentListener(l){this.$ls.comp.push(l)}addFocusListener(){}addHierarchyListener(){}addPropertyChangeListener(){}
  removeMouseListener(l){var a=this.$ls.mouse;var i=a.indexOf(l);if(i>=0)a.splice(i,1)}removeMouseMotionListener(l){var a=this.$ls.motion;var i=a.indexOf(l);if(i>=0)a.splice(i,1)}removeKeyListener(l){var a=this.$ls.key;var i=a.indexOf(l);if(i>=0)a.splice(i,1)}removeMouseWheelListener(l){var a=this.$ls.wheel;var i=a.indexOf(l);if(i>=0)a.splice(i,1)}
  getParent(){return this.$parent}getToolkit(){return Toolkit.getDefaultToolkit()}getInsets(){return new Insets(0,0,0,0)}getGraphicsConfiguration(){return null}contains(x,y){if(typeof x==='object'){y=x.y;x=x.x}return x>=0&&y>=0&&x<this.$w&&y<this.$h}
  validate(){this.$needLayout=true;this.repaint()}revalidate(){this.validate()}invalidate(){this.$needLayout=true}doLayout(){}
  getGraphics(){var w=this.$root();if(!w||!$A.$ctx)return null;var g=new Graphics2D($A.$ctx,w.$w,w.$h);g.translate(this.$absX(),this.$absY());return g}
  createImage(w,h){return new BufferedImage(w,h,2)}getComponentCount(){return this.$kids.length}
  $root(){var c=this;while(c.$parent)c=c.$parent;return c.$isWindow?c:null}$absX(){var c=this,x=0;while(c){x+=c.$x;c=c.$parent}return x-(this.$root()?this.$root().$x:0)}$absY(){var c=this,y=0;while(c){y+=c.$y;c=c.$parent}return y-(this.$root()?this.$root().$y:0)}
  repaint(){var w=this.$root();if(w)$A.$requestPaint()}update(g){this.paint(g)}paint(){}paintAll(g){this.paint(g)}
  $prefSize(){if(this.$pref)return this.$pref;return layoutPref(this)}
  postEvent(){}dispatchEvent(){}getComponentAt(x,y){var h=hit(this,x,y);return h?h.c:this}
  getComponents(){return this.$kids.slice()}
}
$A.Component=Component;
class Container extends Component{
  add(c,cons,idx){if(typeof c==='string'){var t=c;c=cons;cons=t}if(!c)return c;if(c.$parent)c.$parent.remove(c);c.$parent=this;c.$cons=(typeof cons==='string'||typeof cons==='number')?cons:null;if(typeof idx==='number'&&idx>=0)this.$kids.splice(idx,0,c);else this.$kids.push(c);this.$needLayout=true;this.repaint();return c}
  remove(c){if(typeof c==='number'){c=this.$kids[c]}var i=this.$kids.indexOf(c);if(i>=0){this.$kids.splice(i,1);c.$parent=null}this.$needLayout=true;this.repaint()}removeAll(){this.$kids.forEach(function(k){k.$parent=null});this.$kids=[];this.repaint()}
  getComponent(i){return this.$kids[i]}paintChildren(g){for(var i=0;i<this.$kids.length;i++){var k=this.$kids[i];if(!k.$vis)continue;var g2=g.create();g2.translate(k.$x,k.$y);var g3=g2.create();g3.clipRect(0,0,k.$w,k.$h);try{k.paint(g3)}catch(e){report(e,'AWT-EventQueue-0')}}}
  paint(g){this.paintChildren(g)}setComponentZOrder(){}
}
$A.Container=Container;

class KeyStroke extends JObject{constructor(code,mods,rel){super();this.code=code;this.mods=mods||0;this.rel=!!rel}
  static getKeyStroke(a,b,c){var code=0,mods=0,rel=false;
    if(typeof a==='string'){var parts=a.trim().split(/\s+/),k=parts.pop();parts.forEach(function(m){m=m.toLowerCase();if(m==='shift')mods|=64;else if(m==='control'||m==='ctrl')mods|=128;else if(m==='alt')mods|=512;else if(m==='released')rel=true});
      var K=k.toUpperCase();code=VK[K]!==undefined?VK[K]:(K.length===1?K.charCodeAt(0):0);if(typeof b==='number')mods|=b;if(typeof c==='boolean')rel=c}
    else if(typeof a==='number'){code=a;mods=b||0;rel=!!c}
    else if(a&&a.charCodeAt===undefined&&typeof a==='object'){code=a.getKeyCode?a.getKeyCode():0}
    return new KeyStroke(code,mods,rel)}
  static getKeyStrokeForEvent(e){return new KeyStroke(e.getKeyCode(),0,e.getID()===402)}
  getKeyCode(){return this.code}getModifiers(){return this.mods}isOnKeyRelease(){return this.rel}
  $key(){return this.code+'|'+(this.mods&(64|128|512))+'|'+(this.rel?1:0)}
  equals(o){return o instanceof KeyStroke&&o.$key()===this.$key()}hashCode(){return this.code}toString(){return 'KeyStroke('+this.$key()+')'}}
$A.KeyStroke=KeyStroke;
class InputMap extends JObject{constructor(){super();this.$m={}}
  put(ks,name){if(ks==null)return;if(name==null)delete this.$m[ks.$key()];else this.$m[ks.$key()]=name}get(ks){var v=this.$m[ks.$key()];return v===undefined?null:v}remove(ks){delete this.$m[ks.$key()]}clear(){this.$m={}}size(){return Object.keys(this.$m).length}}
class ActionMap extends JObject{constructor(){super();this.$m=new Map()}
  put(k,a){if(a==null)this.$m.delete(k);else this.$m.set(k,a)}get(k){var v=this.$m.get(k);return v===undefined?null:v}remove(k){this.$m.delete(k)}clear(){this.$m.clear()}size(){return this.$m.size}}
class AbstractAction extends JObject{constructor(n){super();this.$n=typeof n==='string'?n:null;this.$en=true}
  $super(n){if(typeof n==='string')this.$n=n;return this}
  isEnabled(){return this.$en}setEnabled(b){this.$en=b}getValue(k){return k==='Name'?this.$n:null}putValue(){}actionPerformed(){}}
AbstractAction.NAME='Name';$A.AbstractAction=AbstractAction;$A.InputMap=InputMap;$A.ActionMap=ActionMap;
class JComponent extends Container{
  getInputMap(c){return this.$im||(this.$im=new InputMap())}getActionMap(){return this.$am||(this.$am=new ActionMap())}
  setInputMap(c,m){this.$im=m}setActionMap(m){this.$am=m}
  paintComponent(g){if(this.$opaque){g.setColor(this.getBackground());g.fillRect(0,0,this.$w,this.$h)}}paintBorder(){}
  paint(g){this.paintComponent(g);this.paintBorder(g);this.paintChildren(g)}
  getRootPane(){return null}setAlignmentX(){}setAlignmentY(){}getClientProperty(){return null}putClientProperty(){}registerKeyboardAction(){}setInheritsPopupMenu(){}
}
JComponent.WHEN_FOCUSED=0;JComponent.WHEN_ANCESTOR_OF_FOCUSED_COMPONENT=1;JComponent.WHEN_IN_FOCUSED_WINDOW=2;$A.JComponent=JComponent;
class JPanel extends JComponent{constructor(l){super();this.$opaque=true;this.$layout=(l&&typeof l==='object')?l:(l===false?null:new FlowLayout())}$super(l){if(l&&typeof l==='object')this.$layout=l;return this}}
$A.JPanel=JPanel;
class Canvas extends Component{paint(){}}$A.Canvas=Canvas;
class Window extends Container{
  constructor(t){super();this.$isWindow=true;this.$layout=new BorderLayout();this.$title=typeof t==='string'?t:'';this.$closeOp=1;this.$wl=[];this.$focus=null;this.$grab=null;this.$resizable=true}
  $super(t){if(typeof t==='string')this.$title=t;return this}
  setTitle(t){this.$title=String(t==null?'':t);self.postMessage({t:'title',title:this.$title})}getTitle(){return this.$title}
  getContentPane(){return this}setContentPane(p){this.removeAll();this.add(p)}getGlassPane(){return this}setJMenuBar(){}getRootPane(){return null}
  pack(){var d=this.$prefSize();this.$w=Math.max(1,d.width);this.$h=Math.max(1,d.height);this.$needLayout=true;this.$resized()}
  setLocationRelativeTo(){}setLocationByPlatform(){}setResizable(b){this.$resizable=b}setDefaultCloseOperation(o){this.$closeOp=o}getDefaultCloseOperation(){return this.$closeOp}setIconImage(){}setIconImages(){}setUndecorated(){}setAlwaysOnTop(){}setExtendedState(){}getExtendedState(){return 0}toFront(){}toBack(){}setOpacity(){}
  addWindowListener(l){this.$wl.push(l)}isDisplayable(){return true}
  setVisible(b){
    if(b){
      if(this.$w<1||this.$h<1)this.pack();
      if(this.$w<2||this.$h<2){this.$w=640;this.$h=480}
      this.$vis=true;$A.$win=this;this.$needLayout=true;
      self.postMessage({t:'size',w:this.$w,h:this.$h,title:this.$title});
      var self2=this;this.$wl.forEach(function(l){callL(l,'windowOpened',new $A.WindowEvent(self2))});
      $A.$requestPaint();
    }else{this.$vis=false;self.postMessage({t:'closed'})}
  }
  dispose(){this.setVisible(false)}
  setSize(w,h){if(typeof w==='object'){h=w.height;w=w.width}this.$w=w;this.$h=h;this.$needLayout=true;if(this.$vis){self.postMessage({t:'size',w:w,h:h,title:this.$title});$A.$requestPaint()}this.$resized()}
  paint(g){g.setColor(this.getBackground());g.fillRect(0,0,this.$w,this.$h);this.paintChildren(g)}
  repaint(){$A.$requestPaint()}
  $paintRoot(g){var c=g.create();c.clipRect(0,0,this.$w,this.$h);this.paint(c)}
}
$A.Window=Window;$A.JFrame=class extends Window{};$A.JFrame.EXIT_ON_CLOSE=3;$A.JFrame.DISPOSE_ON_CLOSE=2;$A.JFrame.HIDE_ON_CLOSE=1;$A.JFrame.DO_NOTHING_ON_CLOSE=0;
$A.WindowConstants={EXIT_ON_CLOSE:3,DISPOSE_ON_CLOSE:2,HIDE_ON_CLOSE:1,DO_NOTHING_ON_CLOSE:0};
$A.JFrame.NORMAL=0;$A.JFrame.MAXIMIZED_BOTH=6;$A.Frame=$A.JFrame;
/* ---------- layout ---------- */
class LayoutManager extends JObject{}$A.LayoutManager=LayoutManager;
class BorderLayout extends LayoutManager{constructor(h,v){super();this.hg=h||0;this.vg=v||0}}
['NORTH','SOUTH','EAST','WEST','CENTER'].forEach(function(k){BorderLayout[k]=k[0]+k.slice(1).toLowerCase()});BorderLayout.PAGE_START='North';BorderLayout.PAGE_END='South';BorderLayout.LINE_START='West';BorderLayout.LINE_END='East';
$A.BorderLayout=BorderLayout;
class FlowLayout extends LayoutManager{constructor(a,h,v){super();this.al=a===undefined?1:a;this.hg=h===undefined?5:h;this.vg=v===undefined?5:v}}FlowLayout.LEFT=0;FlowLayout.CENTER=1;FlowLayout.RIGHT=2;$A.FlowLayout=FlowLayout;
class GridLayout extends LayoutManager{constructor(r,c,h,v){super();this.rows=r||0;this.cols=c||0;this.hg=h||0;this.vg=v||0}}$A.GridLayout=GridLayout;
function kidsOf(c){return c.$kids.filter(function(k){return k.$vis})}
function layoutPref(c){
  var ks=kidsOf(c),L=c.$layout;
  if(!ks.length)return new Dimension(c.$isWindow?0:10,c.$isWindow?0:10);
  if(L instanceof BorderLayout){var m={};ks.forEach(function(k){m[k.$cons||'Center']=k.$prefSize()});var N=m.North||{width:0,height:0},S=m.South||{width:0,height:0},E=m.East||{width:0,height:0},W=m.West||{width:0,height:0},C=m.Center||{width:0,height:0};
    return new Dimension(Math.max(N.width,S.width,W.width+C.width+E.width),N.height+S.height+Math.max(W.height,C.height,E.height))}
  if(L instanceof GridLayout){var n=ks.length,cols=L.cols||Math.ceil(n/(L.rows||1)),rows=L.rows||Math.ceil(n/cols),mw=0,mh=0;ks.forEach(function(k){var p=k.$prefSize();mw=Math.max(mw,p.width);mh=Math.max(mh,p.height)});return new Dimension(cols*mw+(cols-1)*L.hg,rows*mh+(rows-1)*L.vg)}
  if(L instanceof FlowLayout){var w=0,h=0;ks.forEach(function(k,i){var p=k.$prefSize();w+=p.width+(i?L.hg:0);h=Math.max(h,p.height)});return new Dimension(w+2*L.hg,h+2*L.vg)}
  var x=0,y=0;ks.forEach(function(k){x=Math.max(x,k.$x+k.$w);y=Math.max(y,k.$y+k.$h)});return new Dimension(x,y);
}
function doLayout(c){
  var ks=kidsOf(c),L=c.$layout,W=c.$w,H=c.$h;
  if(L instanceof BorderLayout){
    var m={};ks.forEach(function(k){m[k.$cons||'Center']=k});
    var top=0,bot=H,left=0,right=W,p;
    if(m.North){p=m.North.$prefSize();m.North.$x=0;m.North.$y=0;m.North.$w=W;m.North.$h=p.height;top=p.height+L.vg}
    if(m.South){p=m.South.$prefSize();bot=H-p.height;m.South.$x=0;m.South.$y=bot;m.South.$w=W;m.South.$h=p.height;bot-=L.vg}
    if(m.West){p=m.West.$prefSize();m.West.$x=0;m.West.$y=top;m.West.$w=p.width;m.West.$h=Math.max(0,bot-top);left=p.width+L.hg}
    if(m.East){p=m.East.$prefSize();right=W-p.width;m.East.$x=right;m.East.$y=top;m.East.$w=p.width;m.East.$h=Math.max(0,bot-top);right-=L.hg}
    if(m.Center){m.Center.$x=left;m.Center.$y=top;m.Center.$w=Math.max(0,right-left);m.Center.$h=Math.max(0,bot-top)}
  }else if(L instanceof GridLayout){
    var n=ks.length,cols=L.cols||Math.ceil(n/(L.rows||1)),rows=L.rows||Math.ceil(n/cols),cw=(W-(cols-1)*L.hg)/cols,ch=(H-(rows-1)*L.vg)/rows;
    ks.forEach(function(k,i){k.$x=Math.round((i%cols)*(cw+L.hg));k.$y=Math.round(Math.floor(i/cols)*(ch+L.vg));k.$w=Math.round(cw);k.$h=Math.round(ch)})
  }else if(L instanceof FlowLayout){
    var tw=0;ks.forEach(function(k,i){tw+=k.$prefSize().width+(i?L.hg:0)});
    var x=L.al===0?L.hg:L.al===2?W-tw-L.hg:Math.round((W-tw)/2),y=L.vg;
    ks.forEach(function(k){var p=k.$prefSize();k.$x=x;k.$y=y;k.$w=p.width;k.$h=p.height;x+=p.width+L.hg});
  }
  ks.forEach(function(k){if(k.$kids.length)doLayout(k)});
}
function layoutAll(w){doLayout(w)}
function hit(c,x,y){ /* deepest component under (x,y) given in c's coordinates */
  if(x<0||y<0||x>=c.$w||y>=c.$h)return null;
  for(var i=c.$kids.length-1;i>=0;i--){var k=c.$kids[i];if(!k.$vis)continue;var r=hit(k,x-k.$x,y-k.$y);if(r)return r}
  return{c:c,x:x,y:y};
}
/* ---------- Timer & utilities ---------- */
var activeTimers=0;
class Timer extends JObject{
  constructor(d,l){super();this.d=d;this.id0=d;this.ls=[];if(l)this.ls.push(l);this.rep=true;this.h=null;this.running=false}
  addActionListener(l){this.ls.push(l)}removeActionListener(l){var i=this.ls.indexOf(l);if(i>=0)this.ls.splice(i,1)}
  setDelay(d){this.d=d}getDelay(){return this.d}setInitialDelay(d){this.id0=d}setRepeats(b){this.rep=b}isRepeats(){return this.rep}setCoalesce(){}isRunning(){return this.running}setLogTimers(){}
  start(){if(this.running)return;this.running=true;activeTimers++;this.$sched(this.id0)}
  $sched(ms){var self=this;this.h=setTimeout(function(){if(!self.running)return;var ev=new ActionEvent(self,ActionEvent.ACTION_PERFORMED,null);
      try{self.ls.slice().forEach(function(l){callL(l,'actionPerformed',ev)})}catch(e){report(e,'AWT-EventQueue-0')}
      if(self.running){if(self.rep)self.$sched(self.d);else self.stop()}},Math.max(0,ms))}
  stop(){if(this.running){this.running=false;activeTimers--}clearTimeout(this.h)}restart(){this.stop();this.start()}
}
$A.Timer=Timer;
function invoke(r){setTimeout(function(){try{callL(r,'run')}catch(e){report(e,'AWT-EventQueue-0')}},0)}
$A.SwingUtilities={invokeLater:invoke,invokeAndWait:function(r){try{callL(r,'run')}catch(e){report(e,'AWT-EventQueue-0')}},isEventDispatchThread:function(){return true},convertPoint:function(a,p,b){return p}};
$A.EventQueue={invokeLater:invoke,invokeAndWait:$A.SwingUtilities.invokeAndWait,isDispatchThread:function(){return true}};
var tk=null;class Toolkit extends JObject{static getDefaultToolkit(){return tk||(tk=new Toolkit())}getScreenSize(){return new Dimension(1280,720)}sync(){}beep(){}getScreenResolution(){return 96}}$A.Toolkit=Toolkit;
$A.Cursor=class extends JObject{constructor(t){super();this.t=t}static getPredefinedCursor(t){return new $A.Cursor(t)}static getDefaultCursor(){return new $A.Cursor(0)}};$A.Cursor.DEFAULT_CURSOR=0;$A.Cursor.HAND_CURSOR=12;$A.Cursor.CROSSHAIR_CURSOR=1;$A.Cursor.TEXT_CURSOR=2;$A.Cursor.WAIT_CURSOR=3;$A.Cursor.MOVE_CURSOR=13;
/* ---------- painting & input pump ---------- */
var paintReq=false,raf=(typeof self.requestAnimationFrame==='function')?function(f){return self.requestAnimationFrame(f)}:function(f){return setTimeout(f,16)};
$A.$requestPaint=function(){if(paintReq)return;paintReq=true;raf(doPaint)};
function doPaint(){
  paintReq=false;var w=$A.$win;if(!w||!w.$vis||!$A.$ctx)return;
  try{
    var cv=$A.$canvas;if(cv.width!==w.$w||cv.height!==w.$h){cv.width=w.$w;cv.height=w.$h}
    if(w.$needLayout){layoutAll(w);w.$needLayout=false}
    var ctx=$A.$ctx;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w.$w,w.$h);
    var g=new Graphics2D(ctx,w.$w,w.$h);w.$paintRoot(g);
  }catch(e){report(e,'AWT-EventQueue-0')}
}
$A.$setCanvas=function(cv){$A.$canvas=cv;$A.$ctx=cv.getContext('2d')};
function listenersOf(c,kind){return c.$ls[kind]}
function deliverMouse(w,kind,x,y,btn,clicks,mods,wr){
  if(!w||!w.$vis)return;
  var h=(kind==='dragged'||kind==='released')&&w.$grab?{c:w.$grab,x:x-w.$grab.$absX(),y:y-w.$grab.$absY()}:hit(w,x,y);
  if(!h)return;
  var lk=(kind==='moved'||kind==='dragged')?'motion':kind==='wheel'?'wheel':'mouse';
  var c=h.c,cx=h.x,cy=h.y;
  while(c&&!(c.$ls&&c.$ls[lk].length)){cx+=c.$x;cy+=c.$y;c=c.$parent}
  if(!c){if(kind==='pressed')w.$grab=null;return}
  var id=({pressed:501,released:502,clicked:500,moved:503,dragged:506,wheel:507,entered:504,exited:505})[kind];
  var ev=new MouseEvent(c,id,Math.round(cx),Math.round(cy),btn,clicks,mods);if(wr!==undefined)ev.wr=wr;
  var nm=({pressed:'mousePressed',released:'mouseReleased',clicked:'mouseClicked',moved:'mouseMoved',dragged:'mouseDragged',wheel:'mouseWheelMoved',entered:'mouseEntered',exited:'mouseExited'})[kind];
  if(kind==='pressed')w.$grab=c;
  try{c.$ls[lk].slice().forEach(function(l){callL(l,nm,ev)})}catch(e){report(e,'AWT-EventQueue-0')}
  if(kind==='released')w.$grab=null;
}
function allWith(c,out){if(c.$ls&&c.$ls.key.length)out.push(c);c.$kids.forEach(function(k){allWith(k,out)})}
function deliverKey(w,kind,code,ch,mods){
  if(!w||!w.$vis)return;
  if(kind!=='typed'){var key=code+'|'+(mods&(64|128|512))+'|'+(kind==='released'?1:0);
    (function walk(c){if(c.$im&&c.$am){var nm=c.$im.$m[key];if(nm!==undefined){var ac=c.$am.get(nm);if(ac&&(ac.isEnabled===undefined||ac.isEnabled())){try{$A.m(ac,'actionPerformed',new ActionEvent(c,1001,null))}catch(e){report(e,'AWT-EventQueue-0')}}}}c.$kids.forEach(walk)})(w)}
  var comps=[];if(w.$focus&&w.$focus.$ls.key.length)comps=[w.$focus];else allWith(w,comps);
  var seen=[];
  comps.forEach(function(c){
    var id=kind==='pressed'?401:kind==='released'?402:400,ev=new KeyEvent(c,id,kind==='typed'?0:code,ch,mods),nm=kind==='pressed'?'keyPressed':kind==='released'?'keyReleased':'keyTyped';
    c.$ls.key.slice().forEach(function(l){if(seen.indexOf(l)>=0)return;seen.push(l);try{callL(l,nm,ev)}catch(e){report(e,'AWT-EventQueue-0')}});
  });
}
$A.$onMessage=function(m){
  var w=$A.$win;
  if(m.t==='mouse')deliverMouse(w,m.k,m.x,m.y,m.b||0,m.n||0,m.mods||0,m.wr);
  else if(m.t==='key'){deliverKey(w,m.k,m.code,m.ch,m.mods||0);if(m.k==='pressed'&&m.ch>0&&m.ch!==65535&&m.ch>=32)deliverKey(w,'typed',0,m.ch,m.mods||0)}
  else if(m.t==='close'){if(!w)return;var closing=false;w.$wl.forEach(function(l){closing=true;callL(l,'windowClosing',new $A.WindowEvent(w))});if(w.$closeOp===3)$A.System.exit(0);else if(w.$closeOp>=1&&!closing)w.dispose()}
};
$A.start=function(fn){
  try{fn()}catch(e){if(e&&e.$exit)return;var w=$A.wrap(e);$A.System.err.print('Exception in thread "main" '+w.toString()+'\n')}
  setTimeout(function chk(){flushOut();if((!$A.$win||!$A.$win.$vis)&&activeTimers===0){self.postMessage({t:'done'})}},60);
};
return $A;
}
/* ===== DDS Swing host (main thread): worker + canvas + input ===== */
SW.start=function(o){
  var doc=document,mount=o.mount;mount.textContent='';
  function el(tag,css,text){var e=doc.createElement(tag);if(css)e.setAttribute('style',css);if(text!=null)e.textContent=text;return e}
  var btn='background:var(--nv1,#1b2330);color:#dfe8f3;border:1px solid var(--nvl,#33415a);border-radius:10px;padding:10px 12px;font:600 14px sans-serif;min-height:44px;touch-action:manipulation;cursor:pointer';
  var box=el('div','background:var(--nv0,#0b0f14);border:1px solid var(--nvl,#2a3340);border-radius:12px;padding:8px;margin:8px 0');
  var head=el('div','display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:12px sans-serif;color:var(--dim,#8fa3bd);margin-bottom:6px');
  var stateEl=el('span','font-weight:700;color:#7ee787','Starting…'),titleEl=el('span','font-family:monospace;opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%','');
  head.appendChild(stateEl);head.appendChild(titleEl);
  var wrap=el('div','width:100%;display:flex;justify-content:center');
  var cv=el('canvas','display:block;width:100%;background:#111;touch-action:none;border-radius:6px;-webkit-user-select:none;user-select:none;outline:none');cv.width=300;cv.height=150;cv.tabIndex=0;
  wrap.appendChild(cv);
  var bar=el('div','display:flex;gap:8px;margin-top:8px;flex-wrap:wrap'),stopB=el('button',btn+';flex:1','■ Stop'),restartB=el('button',btn+';flex:1','↻ Restart'),padB=el('button',btn+';flex:1','Keys'),fullB=el('button',btn+';flex:1','⛶ Full screen');
  bar.appendChild(stopB);bar.appendChild(restartB);bar.appendChild(padB);bar.appendChild(fullB);
  var pad=el('div','display:none;margin-top:8px;gap:6px;flex-wrap:wrap;user-select:none;-webkit-user-select:none');
  var con=el('pre','display:none;margin:8px 0 0;max-height:30vh;overflow:auto;white-space:pre-wrap;font:12px/1.4 monospace;color:#cdd9e5;background:#05080c;border:1px solid #263041;border-radius:8px;padding:8px;user-select:text;-webkit-user-select:text');
  var note=el('div','color:var(--dim,#6f819b);font:11px sans-serif;margin-top:6px','DDS Swing runs your Java Swing/AWT drawing code on this device, offline. Tap and drag = mouse. Use Keys for the keyboard.');
  [head,wrap,bar,pad,con,note].forEach(function(x){box.appendChild(x)});mount.appendChild(box);
  var worker=null,blobUrl=null,running=false,ended=false,W=300,H=150,down=false,startedAt=Date.now(),sx=0,sy=0,moved=false;
  function setState(t,c){stateEl.textContent=t;stateEl.style.color=c||'#7ee787'}
  function say(s,err){if(!s)return;con.style.display='block';con.appendChild(el('span',err?'color:#ff7b72':'',s));while(con.childNodes.length>400)con.removeChild(con.firstChild);con.scrollTop=con.scrollHeight}
  var userP=false;function post(m){if(userP&&m.t!=='resume'&&m.t!=='pause')return;if(worker&&!ended)worker.postMessage(m)}
  /* keys */
  var VKS={ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40,' ':32,Enter:10,Escape:27,Backspace:8,Tab:9,Shift:16,Control:17,Alt:18,Delete:127,Home:36,End:35,PageUp:33,PageDown:34};
  function vkOf(e){if(VKS[e.key]!==undefined)return VKS[e.key];if(e.key&&e.key.length===1){var c=e.key.toUpperCase().charCodeAt(0);if(/[A-Z0-9]/.test(e.key.toUpperCase()))return c;var map={',':44,'.':46,'/':47,';':59,'=':61,'-':45,'[':91,']':93,'\\':92,"'":222,'`':192};return map[e.key]||0}return 0}
  function mods(e){return (e.shiftKey?64:0)|(e.ctrlKey?128:0)|(e.altKey?512:0)}
  function typing(e){var t=e.target;return t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable)&&t!==kb}
  function kd(e){if(!running||typing(e))return;var c=vkOf(e);if(!c)return;if(c>=32&&c<=40||c===10||c===27||c===8||c===9)e.preventDefault();post({t:'key',k:'pressed',code:c,ch:e.key&&e.key.length===1?e.key.charCodeAt(0):(c===10?10:c===8?8:65535),mods:mods(e)})}
  function ku(e){if(!running||typing(e))return;var c=vkOf(e);if(!c)return;post({t:'key',k:'released',code:c,ch:65535,mods:mods(e)})}
  doc.addEventListener('keydown',kd);doc.addEventListener('keyup',ku);
  function sendKey(code,ch){post({t:'key',k:'pressed',code:code,ch:ch,mods:0});setTimeout(function(){post({t:'key',k:'released',code:code,ch:65535,mods:0})},70)}
  function padBtn(label,code,ch,hold){
    var b=el('button',btn+';min-width:48px;flex:none;touch-action:none;-webkit-touch-callout:none',label);
    var on=false;
    var dn=function(e){e.preventDefault();if(on)return;on=true;try{b.setPointerCapture(e.pointerId)}catch(x){}post({t:'key',k:'pressed',code:code,ch:ch,mods:0})};
    var up=function(e){e.preventDefault();if(!on)return;on=false;post({t:'key',k:'released',code:code,ch:65535,mods:0})};
    b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);b.addEventListener('contextmenu',function(e){e.preventDefault()});return b}
  [['◀',37,65535],['▲',38,65535],['▼',40,65535],['▶',39,65535],['Space',32,32],['Enter',10,10],['Esc',27,27],['R',82,114],['P',80,112]].forEach(function(k){pad.appendChild(padBtn(k[0],k[1],k[2]))});
  var kb=el('input','position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;left:-100px');kb.setAttribute('autocomplete','off');kb.setAttribute('autocapitalize','off');kb.setAttribute('autocorrect','off');kb.setAttribute('spellcheck','false');
  var kbB=el('button',btn+';flex:none','⌨ Type');pad.appendChild(kbB);box.appendChild(kb);
  kbB.onclick=function(){try{kb.focus()}catch(e){}};
  kb.addEventListener('input',function(){var v=kb.value;kb.value='';for(var i=0;i<v.length;i++){var ch=v.charCodeAt(i),c=v[i].toUpperCase().charCodeAt(0);sendKey(/[A-Z0-9]/.test(v[i].toUpperCase())?c:(ch===32?32:0),ch)}});
  kb.addEventListener('keydown',function(e){if(e.key==='Backspace'){sendKey(8,8)}else if(e.key==='Enter'){sendKey(10,10)}e.stopPropagation()});
  var padOn=false;padB.onclick=function(){padOn=!padOn;pad.style.display=padOn?'flex':'none';padB.textContent=padOn?'Hide keys':'Keys'};
  /* pointer */
  function pos(e){var r=cv.getBoundingClientRect();return{x:Math.round((e.clientX-r.left)*W/r.width),y:Math.round((e.clientY-r.top)*H/r.height)}}
  function pb(e){return e.button===0?1:e.button===1?2:3}
  cv.addEventListener('pointerdown',function(e){e.preventDefault();var p=pos(e);down=true;moved=false;sx=p.x;sy=p.y;try{cv.setPointerCapture(e.pointerId)}catch(x){}post({t:'mouse',k:'moved',x:p.x,y:p.y,mods:0});post({t:'mouse',k:'pressed',x:p.x,y:p.y,b:pb(e),n:1,mods:mods(e)})});
  cv.addEventListener('pointermove',function(e){var p=pos(e);if(down){if(Math.abs(p.x-sx)+Math.abs(p.y-sy)>4)moved=true;post({t:'mouse',k:'dragged',x:p.x,y:p.y,b:1,mods:1024})}else post({t:'mouse',k:'moved',x:p.x,y:p.y,mods:0})});
  var up=function(e){if(!down)return;down=false;var p=pos(e);post({t:'mouse',k:'released',x:p.x,y:p.y,b:pb(e),n:1,mods:0});if(!moved)post({t:'mouse',k:'clicked',x:p.x,y:p.y,b:pb(e),n:1,mods:0})};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',function(e){e.preventDefault()});
  cv.addEventListener('pointerleave',function(e){if(!down){var p=pos(e);post({t:'mouse',k:'exited',x:p.x,y:p.y})}});
  cv.addEventListener('wheel',function(e){e.preventDefault();var p=pos(e);post({t:'mouse',k:'wheel',x:p.x,y:p.y,wr:e.deltaY>0?1:-1})},{passive:false});
  /* lifecycle */
  function finish(info){
    if(ended)return;ended=true;running=false;
    if(worker){try{worker.terminate()}catch(e){}worker=null}if(blobUrl){try{URL.revokeObjectURL(blobUrl)}catch(e){}blobUrl=null}
    doc.removeEventListener('keydown',kd);doc.removeEventListener('keyup',ku);
    try{stopB.textContent='▶ Play'}catch(e){}if(info.stopped)setState('Stopped','#d29922');else if(info.error)setState('Runtime error','#ff7b72');else setState('Finished','#7ee787');
    if(o.onEnd)o.onEnd(info);
  }
  function onMsg(e){
    var m=e.data;
    switch(m.t){
      case 'out':say(m.s,false);break;case 'err':say(m.s,true);break;
      case 'size':W=m.w;H=m.h;cv.style.maxWidth=Math.min(W,1400)+'px';cv.style.aspectRatio=W+' / '+H;if(m.title)titleEl.textContent=m.title;if(running)setState('Running','#7ee787');if(full){cv.style.maxWidth='none';fit()}break;
      case 'title':titleEl.textContent=m.title;break;
      case 'exit':finish({exit:m.code});break;
      case 'closed':setState('Window closed','#d29922');break;
      case 'done':if(!ended){setState('Finished (no window open)','#7ee787');running=false}break;
    }
  }
  function boot(){
    var src='var __pz=false,__q=[],__off=0,__pt=0,__dn=Date.now.bind(Date),__pn=performance.now.bind(performance),__st=self.setTimeout.bind(self),__ra=self.requestAnimationFrame?self.requestAnimationFrame.bind(self):null;Date.now=function(){return __dn()-__off-(__pz?__dn()-__pt:0)};performance.now=function(){return __pn()-__off-(__pz?__pn()-__pt:0)};self.setTimeout=function(f,ms){var a=[].slice.call(arguments,2);return __st(function(){if(__pz){__q.push(function(){if(typeof f===\'function\')f.apply(null,a)});return}if(typeof f===\'function\')f.apply(null,a)},ms)};if(__ra)self.requestAnimationFrame=function(f){return __ra(function(t){if(__pz){__q.push(function(){f(t)});return}f(t)})};function __pause(on){if(on){if(!__pz){__pz=true;__pt=__dn()}}else if(__pz){__off+=__dn()-__pt;__pz=false;var q=__q;__q=[];q.forEach(function(f){__st(f,0)})}}var __rt=('+__ddsSwingRT.toString()+')(self);self.onmessage=function(e){var m=e.data;if(m.t===\'pause\'){__pause(true);return}if(m.t===\'resume\'){__pause(false);return}if(m.t===\'init\'){__rt.$setCanvas(m.canvas);try{(new Function(\'$A\',m.js))(__rt)}catch(err){self.postMessage({t:\'err\',s:\'DDS Swing internal error: \'+(err&&err.message)+\'\\n\'});}}else __rt.$onMessage(m)};';
    blobUrl=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
    worker=new Worker(blobUrl);worker.onmessage=onMsg;
    worker.onerror=function(e){say('Error: '+(e.message||'worker failed')+'\n',true);finish({error:String(e.message||'worker error')})};
    var off;try{off=cv.transferControlToOffscreen()}catch(e){say('This browser cannot draw Java graphics in the background (OffscreenCanvas missing).\n',true);finish({error:'no OffscreenCanvas'});return}
    running=true;setState('Running','#7ee787');startedAt=Date.now();
    worker.postMessage({t:'init',canvas:off,js:o.js},[off]);
  }
  stopB.onclick=function(){if(ended){restartB.onclick();return}if(!userP){post({t:'pause'});userP=true;stopB.textContent='▶ Continue';setState('Stopped','#d29922')}else{userP=false;post({t:'resume'});stopB.textContent='■ Stop';setState('Running','#7ee787')}};
  restartB.onclick=function(){if(o.onRestart)o.onRestart()};
  /* full screen: the picture fills the screen, buttons stay at the bottom */
  var boxCss0=box.getAttribute('style'),full=false;
  function fit(){if(!full)return;var vw=window.innerWidth,vh=window.innerHeight,hb=bar.offsetHeight+(pad.style.display==='none'?0:pad.offsetHeight)+28,k=Math.min(vw/W,Math.max(60,vh-hb)/H);cv.style.width=Math.floor(W*k)+'px';cv.style.height=Math.floor(H*k)+'px'}
  function setFull(on){
    if(on===full)return;full=on;
    if(on){box.setAttribute('style','position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;margin:0;border:0;border-radius:0;padding:6px;background:#000;display:flex;flex-direction:column;box-sizing:border-box');
      head.style.display='none';note.style.display='none';con.style.maxHeight='18vh';wrap.style.flex='1';wrap.style.alignItems='center';wrap.style.minHeight='0';cv.style.maxWidth='none';fullB.textContent='✕ Exit full screen';
      try{var r=box.requestFullscreen||box.webkitRequestFullscreen;if(r)r.call(box)}catch(e){}
      try{if(screen.orientation&&screen.orientation.lock){if(W>H*1.08)screen.orientation.lock('landscape').catch(function(){});else if(H>W*1.08)screen.orientation.lock('portrait').catch(function(){})}}catch(e){}
    }else{
      box.setAttribute('style',boxCss0);head.style.display='';note.style.display='';con.style.maxHeight='30vh';wrap.style.flex='';wrap.style.alignItems='';wrap.style.minHeight='';cv.style.width='100%';cv.style.height='';cv.style.maxWidth=Math.min(W,1400)+'px';fullB.textContent='⛶ Full screen';
      try{if(doc.fullscreenElement&&doc.exitFullscreen)doc.exitFullscreen();else if(doc.webkitFullscreenElement&&doc.webkitExitFullscreen)doc.webkitExitFullscreen()}catch(e){}
      try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock()}catch(e){}
    }
    setTimeout(fit,30);setTimeout(fit,300)}
  fullB.onclick=function(){setFull(!full)};
  window.addEventListener('resize',fit);window.addEventListener('orientationchange',function(){setTimeout(fit,250)});
  doc.addEventListener('fullscreenchange',function(){if(full&&!doc.fullscreenElement)setFull(false)});
  padB.addEventListener('click',function(){setTimeout(fit,30)});
  var api={stop:function(){finish({stopped:true})},box:box,exitFull:function(){setFull(false)}};
  boot();return api;
};
SW.start.noop=1;

window.DDSSWING=SW;
