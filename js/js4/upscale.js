(() => {
  const $ = (id) => document.getElementById(id);
  const MAX = 2500000;
  let source = null, worker = null, url = null;
  let status = ['ready', 'Ready', 'Siap'];

  function setStatus(state, en, id) {
    status = [state, en, id];
    $('chip').dataset.state = state;
    $('status').textContent = tr(en, id);
  }
  function progress(p) {
    const v = Math.min(100, Math.round(p));
    $('fill').style.width = v + '%';
    $('pct').textContent = v + '%';
  }
  function notice(id, text) { $(id).textContent = text || ''; $(id).hidden = !text; }

  function idle() {
    worker?.terminate();
    worker = null;
    $('run').hidden = false; $('cancel').hidden = true;
  }
  function fail(en, id) {
    idle();
    setStatus('error', 'Failed', 'Gagal');
    notice('err', tr(en, id));
  }

  async function pick(list) {
    if (!$('cancel').hidden || !list[0]) return;
    source?.close();
    source = null; $('run').disabled = true; progress(0); notice('err'); notice('warn');
    try { source = await createImageBitmap(list[0]); }
    catch { return fail('This file could not be read. Use JPG, PNG or WebP.', 'File tidak bisa dibaca. Pakai JPG, PNG, atau WebP.'); }
    const px = source.width * source.height;
    $('count').textContent = `${list[0].name} (${source.width} x ${source.height})`;
    if (px > MAX) return fail('This image is too large. Use one under 2.5 megapixels.', 'Gambar terlalu besar. Pakai yang di bawah 2,5 megapiksel.');
    if (px > 700000) notice('warn', tr('Large image. This can take minutes or run out of memory on a phone.', 'Gambar besar. Bisa memakan beberapa menit atau kehabisan memori di ponsel.'));
    $('run').disabled = false;
    setStatus('ready', 'Ready', 'Siap');
  }

  function run() {
    const { width, height } = source;
    const scale = Number($('scale').value);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(source, 0, 0);
    const pixels = g.getImageData(0, 0, width, height).data;
    $('run').hidden = true; $('cancel').hidden = false; $('save').hidden = true;
    notice('err'); progress(0);
    setStatus('busy', 'Loading engine', 'Memuat mesin');
    worker = new Worker('/assets/engine/upscale-worker.js');
    const broke = () => fail('Upscaling failed. Try a smaller image or another browser.', 'Gagal memperbesar. Coba gambar lebih kecil atau browser lain.');
    worker.onerror = broke;
    worker.onmessage = ({ data }) => {
      if (data.error) return broke();
      if (data.stage) {
        if (data.stage === 'run') setStatus('busy', 'Processing', 'Memproses');
        return progress(data.p);
      }
      const big = document.createElement('canvas');
      big.width = width * 4; big.height = height * 4;
      big.getContext('2d').putImageData(new ImageData(data.out, big.width, big.height), 0, 0);
      const final = document.createElement('canvas');
      final.width = width * scale; final.height = height * scale;
      const f = final.getContext('2d');
      f.imageSmoothingQuality = 'high';
      f.drawImage(big, 0, 0, final.width, final.height);
      // Keep the original transparency.
      f.globalCompositeOperation = 'destination-in';
      f.drawImage(canvas, 0, 0, final.width, final.height);
      final.toBlob((blob) => {
        if (!blob) return broke();
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(blob);
        $('result').src = url; $('save').href = url; $('save').hidden = false;
        $('frame').hidden = false; $('empty').hidden = true;
        $('size').textContent = `${final.width} x ${final.height}, ${(blob.size / 1048576).toFixed(1)} MB`;
        idle();
        setStatus('done', 'Done', 'Selesai');
      }, 'image/png');
    };
    worker.postMessage({ pixels, width, height }, [pixels.buffer]);
  }

  async function engineSize() {
    const head = async (u) => {
      const r = await fetch(u, { method: 'HEAD' });
      const n = Number(r.headers.get('content-length'));
      if (!r.ok || !n) throw new Error();
      return n;
    };
    try {
      const base = '/assets/engine/models/span4x_128/';
      const model = await (await fetch(base + 'model.json')).json();
      const urls = model.weightsManifest.flatMap((g) => g.paths.map((p) => base + p));
      const sizes = await Promise.all(['/assets/engine/vendor/tf/tf.min.js', base + 'model.json', ...urls].map(head));
      const mb = sizes.reduce((a, b) => a + b, 0) / 1048576;
      $('engine').textContent = tr(`First run downloads about ${mb.toFixed(1)} MB.`, `Pemakaian pertama mengunduh sekitar ${mb.toFixed(1)} MB.`);
    } catch {}
  }

  $('run').addEventListener('click', run);
  $('cancel').addEventListener('click', () => { idle(); progress(0); setStatus('ready', 'Cancelled', 'Dibatalkan'); });
  $('files').addEventListener('change', (e) => pick(e.target.files));
  const drop = $('drop');
  drop.addEventListener('click', () => $('files').click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('files').click(); } });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-dragover'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-dragover'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('is-dragover'); pick(e.dataTransfer.files); });
  document.addEventListener('langchange', () => { setStatus(...status); engineSize(); });
  setStatus(...status);
  engineSize();
})();
