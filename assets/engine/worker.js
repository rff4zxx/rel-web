'use strict';

importScripts('patcher.js', 'meta.js');

const CHUNK_SIZE = 8 * 1024 * 1024;

let activeJobId = 0;
let currentBytes = null;

function emptyFormatted(sizeBytes) {
  const fmt = globalThis.HidzzMeta && globalThis.HidzzMeta.fmt;
  return {
    format: '—',
    resolution: '—',
    fps: '—',
    bitrate: '—',
    codec: '—',
    size: fmt && typeof sizeBytes === 'number' ? fmt.size(sizeBytes) : '—'
  };
}

async function handleLoad(id, file) {
  activeJobId = id;
  currentBytes = null;

  if (!file) {
    postMessage({
      type: 'error',
      id,
      stage: 'reading',
      code: 'no-file',
      message: 'No file provided.'
    });
    return;
  }

  const total = typeof file.size === 'number' ? file.size : 0;
  const fmt = globalThis.HidzzMeta && globalThis.HidzzMeta.fmt;
  const formattedSize = fmt ? fmt.size(total) : '—';

  postMessage({
    type: 'progress',
    id,
    stage: 'reading',
    loaded: 0,
    total,
    percent: 0,
    size: formattedSize
  });

  let bytes;
  try {
    bytes = new Uint8Array(total);
    for (let offset = 0; offset < total; offset += CHUNK_SIZE) {
      if (id !== activeJobId) return;
      const end = Math.min(offset + CHUNK_SIZE, total);
      const chunkBuffer = await file.slice(offset, end).arrayBuffer();
      if (id !== activeJobId) return;
      bytes.set(new Uint8Array(chunkBuffer), offset);
      const percent = total > 0 ? Math.round((end / total) * 45) : 45;
      postMessage({
        type: 'progress',
        id,
        stage: 'reading',
        loaded: end,
        total,
        percent
      });
    }
  } catch (err) {
    if (id !== activeJobId) return;
    postMessage({
      type: 'error',
      id,
      stage: 'reading',
      code: 'read-failed',
      message: err && err.message ? err.message : String(err)
    });
    return;
  }

  if (id !== activeJobId) return;

  postMessage({
    type: 'progress',
    id,
    stage: 'analyzing',
    loaded: total,
    total,
    percent: 50
  });

  let meta = null;
  let parseError = null;
  try {
    meta = globalThis.HidzzMeta.parse(bytes);
  } catch (err) {
    parseError = err && err.message ? err.message : String(err);
  }

  if (id !== activeJobId) return;

  currentBytes = bytes;

  const formatted = emptyFormatted(total);
  if (meta && fmt) {
    formatted.format = meta.container || '—';
    formatted.resolution = fmt.res(meta);
    formatted.fps = fmt.fps(meta);
    formatted.bitrate = fmt.bitrate(meta);
    formatted.codec = meta.codec || '—';
  }

  postMessage({
    type: 'loaded',
    id,
    meta,
    formatted,
    parseError
  });
}

function handlePatch(id) {
  if (id !== activeJobId || !currentBytes) {
    postMessage({
      type: 'error',
      id,
      stage: 'patching',
      code: 'no-buffer',
      message: 'No video data loaded.'
    });
    return;
  }

  postMessage({
    type: 'progress',
    id,
    stage: 'patching',
    percent: 70
  });

  let result;
  try {
    result = globalThis.HidzzMp4Patcher.processAndReport(currentBytes);
  } catch (err) {
    if (id !== activeJobId) return;
    postMessage({
      type: 'error',
      id,
      stage: 'patching',
      code: err && err.code ? err.code : 'patch-failed',
      message: err && err.message ? err.message : String(err)
    });
    return;
  }

  if (id !== activeJobId) return;

  if (!result || !result.bytes || !result.bytes.byteLength) {
    postMessage({
      type: 'error',
      id,
      stage: 'patching',
      code: 'empty-output',
      message: 'Patcher returned an empty file.'
    });
    return;
  }

  postMessage({
    type: 'progress',
    id,
    stage: 'preparing',
    percent: 90
  });

  const outBytes = result.bytes;
  const transferBuffer = (outBytes.byteOffset === 0 && outBytes.byteLength === outBytes.buffer.byteLength)
    ? outBytes.buffer
    : outBytes.slice().buffer;

  postMessage(
    {
      type: 'patched',
      id,
      buffer: transferBuffer,
      report: result.report || {}
    },
    [transferBuffer]
  );
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data.type !== 'string') return;

  if (data.type === 'load') {
    handleLoad(data.id, data.file);
  } else if (data.type === 'patch') {
    handlePatch(data.id);
  } else if (data.type === 'clear') {
    activeJobId = data.id || activeJobId + 1;
    currentBytes = null;
  }
});
