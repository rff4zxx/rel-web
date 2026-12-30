(() => {
  const $ = (id) => document.getElementById(id);
  const CORE = '/assets/engine/vendor/ffmpeg/ffmpeg-core';
  let files = [], ffmpeg = null, url = null, cancelled = false;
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

  function pick(list) {
    if (!$('cancel').hidden) return;
    files = [...list].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    $('count').textContent = files.length ? `${files.length} ${tr('images', 'gambar')}` : '';
    $('run').disabled = !files.length;
    progress(0);
    notice('err', files.length ? '' : tr('No JPG, PNG or WebP found. Choose other files.', 'Tidak ada JPG, PNG, atau WebP. Pilih file lain.'));
    const heavy = files.length > 300 || (navigator.deviceMemory <= 2 && files.length > 100);
    notice('warn', heavy ? tr('This many images may run out of memory. Try fewer or 1280 px.', 'Gambar sebanyak ini bisa menghabiskan memori. Kurangi jumlahnya atau pakai 1280 px.') : '');
    setStatus('ready', 'Ready', 'Siap');
  }

  // Every frame becomes a same-size JPEG, so mixed sizes and formats work.
  async function toFrame(file, canvas) {
    const bmp = await createImageBitmap(file);
    if (!canvas.width) {
      const k = Math.min(1, Number($('edge').value) / Math.max(bmp.width, bmp.height));
      canvas.width = Math.max(2, Math.round(bmp.width * k / 2) * 2);
      canvas.height = Math.max(2, Math.round(bmp.height * k / 2) * 2);
    }
    const g = canvas.getContext('2d');
    g.fillRect(0, 0, canvas.width, canvas.height);
    const k = Math.min(canvas.width / bmp.width, canvas.height / bmp.height);
    const w = bmp.width * k, h = bmp.height * k;
    g.drawImage(bmp, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    bmp.close();
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.92));
    return new Uint8Array(await blob.arrayBuffer());
  }

  async function run() {
    const fps = Math.min(60, Math.max(1, Math.round(Number($('fps').value) || 24)));
    const audio = $('audio').files[0];
    cancelled = false;
    $('run').hidden = true; $('cancel').hidden = false; $('save').hidden = true;
    notice('err'); progress(0);
    try {
      if (!window.FFmpegWASM || !window.WebAssembly) throw new Error('engine');
      setStatus('busy', 'Loading engine', 'Memuat mesin');
      ffmpeg = new FFmpegWASM.FFmpeg();
      await ffmpeg.load({ coreURL: location.origin + CORE + '.js', wasmURL: location.origin + CORE + '.wasm' });
      setStatus('busy', 'Preparing images', 'Menyiapkan gambar');
      const canvas = document.createElement('canvas');
      canvas.width = 0;
      for (let i = 0; i < files.length; i++) {
        const data = await toFrame(files[i], canvas);
        if (cancelled) return;
        await ffmpeg.writeFile(`f${String(i).padStart(5, '0')}.jpg`, data);
        progress(((i + 1) / files.length) * 100);
      }
      const args = ['-framerate', String(fps), '-i', 'f%05d.jpg'];
      if (audio) {
        await ffmpeg.writeFile('audio', new Uint8Array(await audio.arrayBuffer()));
        args.push('-i', 'audio', '-c:a', 'aac');
      }
      args.push('-t', String(files.length / fps), '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', 'out.mp4');
      setStatus('busy', 'Encoding', 'Mengodekan');
      progress(0);
      ffmpeg.on('log', ({ message }) => {
        const m = message.match(/frame=\s*(\d+)/);
        if (m) progress((m[1] / files.length) * 100);
      });
      if (await ffmpeg.exec(args) !== 0) throw new Error('encode');
      const blob = new Blob([await ffmpeg.readFile('out.mp4')], { type: 'video/mp4' });
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      $('video').src = url; $('save').href = url; $('save').hidden = false;
      $('frame').hidden = false; $('empty').hidden = true;
      $('size').textContent = (blob.size / 1048576).toFixed(1) + ' MB';
      progress(100);
      setStatus('done', 'Done', 'Selesai');
    } catch (e) {
      if (cancelled) return;
      setStatus('error', 'Failed', 'Gagal');
      notice('err', e.message === 'engine'
        ? tr('The video engine is not available. Reload, or use a newer browser.', 'Mesin video tidak tersedia. Muat ulang atau pakai browser yang lebih baru.')
        : tr('The video could not be made. Try fewer images, 1280 px, or another audio file.', 'Video tidak bisa dibuat. Coba kurangi gambar, pakai 1280 px, atau ganti audio.'));
    } finally {
      ffmpeg?.terminate(); // also frees the virtual files
      ffmpeg = null;
      $('run').hidden = false; $('cancel').hidden = true;
    }
  }

  async function engineSize() {
    try {
      const r = await fetch(CORE + '.wasm', { method: 'HEAD' });
      const mb = Number(r.headers.get('content-length')) / 1048576;
      if (r.ok && mb) $('engine').textContent = tr(`First run downloads about ${mb.toFixed(0)} MB.`, `Pemakaian pertama mengunduh sekitar ${mb.toFixed(0)} MB.`);
    } catch {}
  }

  $('run').addEventListener('click', run);
  $('cancel').addEventListener('click', () => {
    cancelled = true;
    ffmpeg?.terminate();
    progress(0);
    setStatus('ready', 'Cancelled', 'Dibatalkan');
  });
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
