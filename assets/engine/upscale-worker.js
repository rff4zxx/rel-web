importScripts('/assets/engine/vendor/tf/tf.min.js');
const T = 128, M = 12, S = T - 2 * M;

onmessage = async ({ data: { pixels, width, height } }) => {
  try {
    if (!(await tf.setBackend('webgl').catch(() => false))) await tf.setBackend('cpu');
    await tf.ready();
    const model = await tf.loadGraphModel('/assets/engine/models/span4x_128/model.json', {
      onProgress: (p) => postMessage({ stage: 'load', p: p * 100 }),
    });
    const out = new Uint8ClampedArray(width * height * 64);
    const total = Math.ceil(width / S) * Math.ceil(height / S);
    let done = 0;
    for (let y = 0; y < height; y += S) {
      for (let x = 0; x < width; x += S) {
        // Build a fixed-size tile, repeating edge pixels outside the image.
        const tile = new Float32Array(T * T * 3);
        for (let j = 0; j < T; j++) {
          const sy = Math.min(height - 1, Math.max(0, y - M + j));
          for (let i = 0; i < T; i++) {
            const sx = Math.min(width - 1, Math.max(0, x - M + i));
            const s = (sy * width + sx) * 4, d = (j * T + i) * 3;
            for (let c = 0; c < 3; c++) tile[d + c] = pixels[s + c] / 255;
          }
        }
        const result = tf.tidy(() => model.predict(tf.tensor4d(tile, [1, T, T, 3])).mul(255).clipByValue(0, 255));
        const v = await result.data();
        result.dispose();
        const w = Math.min(S, width - x) * 4, h = Math.min(S, height - y) * 4;
        for (let j = 0; j < h; j++) {
          for (let i = 0; i < w; i++) {
            const s = ((j + M * 4) * T * 4 + i + M * 4) * 3;
            const d = ((y * 4 + j) * width * 4 + x * 4 + i) * 4;
            out[d] = v[s]; out[d + 1] = v[s + 1]; out[d + 2] = v[s + 2]; out[d + 3] = 255;
          }
        }
        postMessage({ stage: 'run', p: (++done / total) * 100 });
      }
    }
    postMessage({ out }, [out.buffer]);
  } catch (e) {
    postMessage({ error: String(e.message || e) });
  }
};
