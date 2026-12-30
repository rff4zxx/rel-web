'use strict';

(() => {
  const LARGE_FILE_BYTES = 500 * 1024 * 1024;
  const LANG_STORAGE_KEY = 'tiktokEnhancerLang';

  const COPY = {
    en: {
      kickerLabel: 'VIDEO ENHANCER',
      localNote: 'Processed locally on your device.',
      headlineStart: 'Enhance your video.',
      headlineAccent: 'Upload freely in the best quality.',
      lead: 'Enhance your videos before uploading them to TikTok to ensure there is no loss in quality.',
      leadSub: 'Processed locally on your device.',
      enhancerTitle: 'Video Enhancer',
      previewTitle: 'Video Preview',
      previewEmptyTitle: 'No video loaded',
      previewEmptySub: 'Choose an MP4 or MOV file to inspect metadata and preview playback.',
      previewFootEmpty: 'No file selected',
      previewScope: 'Local browser session',
      stepChoose: 'Select',
      stepPatch: 'Enhance',
      stepSave: 'Save',
      metaHeading: 'Video specifications',
      metaFormat: 'Format',
      metaSize: 'Size',
      metaRes: 'Resolution',
      metaFps: 'FPS',
      metaBitrate: 'Bitrate',
      metaDuration: 'Duration',
      metaCodec: 'Codec',
      dropTitleIdle: 'Drop a video here',
      dropSubIdle: 'or click to choose an MP4 or MOV file',
      dropHintIdle: 'Supported formats: MP4, MOV',
      dropHintLoaded: 'Drop or click to choose another video',
      patchBtn: 'Enhance Video',
      patchingBtn: 'Enhancing...',
      saveBtn: 'Save video',
      chooseAnother: 'Choose another',
      stateReady: 'Ready',
      stateReading: 'Reading...',
      stateAnalyzing: 'Analyzing...',
      stateReadyPatch: 'Ready to enhance',
      statePatching: 'Enhancing...',
      statePreparing: 'Preparing...',
      stateDone: 'Done',
      stateFailed: 'Failed',
      stageReadingProgress: (loaded, total) => `Reading file (${loaded} / ${total})`,
      stageAnalyzing: 'Analyzing metadata...',
      stagePatching: 'Enhancing video container...',
      stagePreparing: 'Preparing .mp4 output...',
      stageReadyPatch: 'Metadata loaded. Press Enhance Video.',
      stageDone: 'Enhanced and ready to save',
      sizeWarning: 'Large file (>500 MB): the entire file is held in memory during processing.',
      fallbackPrefix: 'Standard compatibility mode: ',
      successMessage: 'Done. Save the video, then upload it in TikTok.',
      errorPrefix: 'Enhance failed: ',
      readErrorPrefix: 'Could not read file: ',
      invalidFormatError: 'Unsupported file format. Choose an MP4 or MOV file.',
      decodeErrorKnown: 'Browser cannot decode this video for preview (often HEVC), but you can still enhance and save it.',
      decodeErrorUnknown: 'Browser cannot decode this file for preview. You can still try enhancing it or choose another file.',
      decodeErrorFailed: 'Browser cannot preview this file. Choose another MP4 or MOV file.',
      workerInitError: 'Web Worker could not be started in this browser.',
      footerTagline: 'Processed locally on your device.',
      peopleHeading: 'PEOPLE BEHIND TIKTOK ENHANCER',
      roleOwner: 'Owner',
      roleAdmin: 'Admin',
      communityHeading: 'JOIN OUR COMMUNITY',
      whatsappMeta: 'Official channel updates',
      telegramMeta: 'Official group invite'
    },
    id: {
      kickerLabel: 'VIDEO ENHANCER',
      localNote: 'Diproses secara lokal di perangkatmu.',
      headlineStart: 'Enhance videomu.',
      headlineAccent: 'Upload bebas dengan kualitas terbaik.',
      lead: 'Enhance videomu sebelum di-upload ke TikTok supaya kualitasnya tidak turun.',
      leadSub: 'Diproses secara lokal di perangkatmu.',
      enhancerTitle: 'Video Enhancer',
      previewTitle: 'Pratinjau Video',
      previewEmptyTitle: 'Belum ada video',
      previewEmptySub: 'Pilih file MP4 atau MOV untuk memeriksa metadata dan pratinjau pemutaran.',
      previewFootEmpty: 'Belum ada file dipilih',
      previewScope: 'Sesi browser lokal',
      stepChoose: 'Pilih',
      stepPatch: 'Enhance',
      stepSave: 'Simpan',
      metaHeading: 'Spesifikasi video',
      metaFormat: 'Format',
      metaSize: 'Ukuran',
      metaRes: 'Resolusi',
      metaFps: 'FPS',
      metaBitrate: 'Bitrate',
      metaDuration: 'Durasi',
      metaCodec: 'Codec',
      dropTitleIdle: 'Taruh video di sini',
      dropSubIdle: 'atau klik untuk memilih file MP4 atau MOV',
      dropHintIdle: 'Format didukung: MP4, MOV',
      dropHintLoaded: 'Jatuhkan atau klik untuk mengganti video',
      patchBtn: 'Enhance Video',
      patchingBtn: 'Memproses...',
      saveBtn: 'Simpan video',
      chooseAnother: 'Pilih file lain',
      stateReady: 'Siap',
      stateReading: 'Membaca...',
      stateAnalyzing: 'Menganalisis...',
      stateReadyPatch: 'Siap diproses',
      statePatching: 'Memproses...',
      statePreparing: 'Menyiapkan...',
      stateDone: 'Selesai',
      stateFailed: 'Gagal',
      stageReadingProgress: (loaded, total) => `Membaca file (${loaded} / ${total})`,
      stageAnalyzing: 'Menganalisis metadata...',
      stagePatching: 'Memproses video...',
      stagePreparing: 'Menyiapkan output .mp4...',
      stageReadyPatch: 'Metadata terbaca. Tekan Enhance Video.',
      stageDone: 'Sudah di-enhance dan siap disimpan',
      sizeWarning: 'File besar (>500 MB): seluruh file ditahan di memori browser saat diproses.',
      fallbackPrefix: 'Mode kompatibilitas standar: ',
      successMessage: 'Selesai. Simpan video ini, lalu upload sendiri ke TikTok.',
      errorPrefix: 'Enhance gagal: ',
      readErrorPrefix: 'Gagal membaca file: ',
      invalidFormatError: 'Format file tidak didukung. Pilih file MP4 atau MOV.',
      decodeErrorKnown: 'Browser tidak dapat memutar pratinjau video ini (sering terjadi pada HEVC), tetapi file tetap bisa diproses dan disimpan.',
      decodeErrorUnknown: 'Browser tidak dapat memutar pratinjau file ini. Kamu tetap bisa mencoba memproses atau memilih file lain.',
      decodeErrorFailed: 'Browser tidak dapat memutar pratinjau file ini. Pilih file MP4 atau MOV lainnya.',
      workerInitError: 'Web Worker tidak dapat dijalankan di browser ini.',
      footerTagline: 'Diproses secara lokal di perangkatmu.',
      peopleHeading: 'PEOPLE BEHIND TIKTOK ENHANCER',
      roleOwner: 'Owner',
      roleAdmin: 'Admin',
      communityHeading: 'JOIN OUR COMMUNITY',
      whatsappMeta: 'Update channel resmi',
      telegramMeta: 'Undangan grup resmi'
    }
  };

  const els = {
    headlineStart: document.getElementById('headlineStart'),
    headlineAccent: document.getElementById('headlineAccent'),
    leadText: document.getElementById('leadText'),
    statusChip: document.getElementById('statusChip'),
    statusText: document.getElementById('statusText'),
    fileInput: document.getElementById('fileInput'),
    dropZone: document.getElementById('dropZone'),
    dropzoneFill: document.getElementById('dropzoneFill'),
    dropTitle: document.getElementById('dropTitle'),
    dropSub: document.getElementById('dropSub'),
    dropHint: document.getElementById('dropHint'),
    progressFill: document.getElementById('progressFill'),
    progressPct: document.getElementById('progressPct'),
    sizeWarning: document.getElementById('sizeWarning'),
    fallbackNote: document.getElementById('fallbackNote'),
    errorBanner: document.getElementById('errorBanner'),
    successBanner: document.getElementById('successBanner'),
    metaFormat: document.getElementById('metaFormat'),
    metaSize: document.getElementById('metaSize'),
    metaRes: document.getElementById('metaRes'),
    metaFps: document.getElementById('metaFps'),
    metaBitrate: document.getElementById('metaBitrate'),
    metaDuration: document.getElementById('metaDuration'),
    metaCodec: document.getElementById('metaCodec'),
    patchBtn: document.getElementById('patchBtn'),
    patchBtnLabel: document.getElementById('patchBtnLabel'),
    saveBtn: document.getElementById('saveBtn'),
    saveBtnLabel: document.getElementById('saveBtnLabel'),
    chooseAnotherBtn: document.getElementById('chooseAnotherBtn'),
    chooseAnotherLabel: document.getElementById('chooseAnotherLabel'),
    ratioBadge: document.getElementById('ratioBadge'),
    previewEmpty: document.getElementById('previewEmpty'),
    previewFrame: document.getElementById('previewFrame'),
    previewVideo: document.getElementById('previewVideo'),
    previewDecodeNote: document.getElementById('previewDecodeNote'),
    previewDecodeText: document.getElementById('previewDecodeText'),
    previewFileName: document.getElementById('previewFileName'),
    stepsTrack: document.getElementById('stepsTrack'),
    langEnBtn: document.getElementById('langEnBtn'),
    langIdBtn: document.getElementById('langIdBtn')
  };

  function detectInitialLang() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'id') return saved;
    } catch (_) {}
    return /^id/i.test(navigator.language || '') ? 'id' : 'en';
  }

  const state = {
    lang: detectInitialLang(),
    jobId: 0,
    phase: 'idle', // idle | reading | analyzing | loaded | patching | preparing | done | error
    busy: false,
    file: null,
    meta: null,
    formatted: null,
    durationSec: null,
    progressPct: 0,
    readLoaded: 0,
    readTotal: 0,
    report: null,
    errorKind: null, // null | 'read' | 'patch' | 'worker' | 'format'
    errorMessage: '',
    decodeError: false,
    previewUrl: null,
    patchedUrl: null
  };

  let worker = null;

  function t(key) {
    return (COPY[state.lang] && COPY[state.lang][key]) || COPY.en[key] || key;
  }

  function cleanVal(val) {
    if (!val || val === '\u2014') return '-';
    return val;
  }

  function formatBytes(n) {
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return '-';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let val = n;
    while (val >= 1024 && i < 3) {
      val /= 1024;
      i++;
    }
    return val.toFixed(i ? 1 : 0) + ' ' + units[i];
  }

  function formatDuration(seconds) {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '-';
    if (seconds < 1) return seconds.toFixed(1) + ' s';
    const total = Math.round(seconds);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
    return `${mins}:${pad(secs)}`;
  }

  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y) {
      const tmp = y;
      y = x % y;
      x = tmp;
    }
    return x || 1;
  }

  function formatAspectRatio(w, h) {
    if (!w || !h || w <= 0 || h <= 0) return '-';
    const d = gcd(w, h);
    const rw = Math.round(w / d);
    const rh = Math.round(h / d);
    if (rw <= 32 && rh <= 32) {
      return `${rw} : ${rh}`;
    }
    if (w >= h) {
      return `${(w / h).toFixed(2)} : 1`;
    }
    return `1 : ${(h / w).toFixed(2)}`;
  }

  function outputFileName(name) {
    const clean = (name || 'video').trim();
    const dot = clean.lastIndexOf('.');
    const base = dot > 0 ? clean.slice(0, dot) : clean;
    return (base || 'video') + '.mp4';
  }

  function isSupportedVideoFile(file) {
    if (!file) return false;
    const name = (file.name || '').toLowerCase();
    const type = (file.type || '').toLowerCase();
    if (type === 'video/mp4' || type === 'video/quicktime') return true;
    if (name.endsWith('.mp4') || name.endsWith('.mov')) return true;
    return false;
  }

  function revokeUrls() {
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = null;
    }
    if (state.patchedUrl) {
      URL.revokeObjectURL(state.patchedUrl);
      state.patchedUrl = null;
    }
  }

  function setProgress(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    state.progressPct = clamped;
    els.progressFill.style.width = clamped + '%';
    els.progressPct.textContent = clamped + '%';
    if (els.dropzoneFill) {
      els.dropzoneFill.style.setProperty('--progress-w', clamped + '%');
    }
  }

  function updateStepsTrack() {
    const activeStep =
      state.phase === 'done'
        ? 'save'
        : state.phase === 'loaded' || state.phase === 'patching' || state.phase === 'preparing'
          ? 'patch'
          : 'choose';
    const order = ['choose', 'patch', 'save'];
    const activeIdx = order.indexOf(activeStep);
    els.stepsTrack.querySelectorAll('.step-node').forEach((item) => {
      const idx = order.indexOf(item.dataset.step);
      item.dataset.active = idx <= activeIdx ? 'true' : 'false';
    });
  }

  function updateAspectDisplay() {
    const w = (state.meta && state.meta.w) || els.previewVideo.videoWidth || 0;
    const h = (state.meta && state.meta.h) || els.previewVideo.videoHeight || 0;

    if (w > 0 && h > 0) {
      els.ratioBadge.textContent = formatAspectRatio(w, h);
      els.previewFrame.style.setProperty('--ar-w', String(w));
      els.previewFrame.style.setProperty('--ar-h', String(h));
      els.previewFrame.style.setProperty('--ar-ratio', String(w / h));
    } else {
      els.ratioBadge.textContent = '-';
      els.previewFrame.style.removeProperty('--ar-w');
      els.previewFrame.style.removeProperty('--ar-h');
      els.previewFrame.style.removeProperty('--ar-ratio');
    }
  }

  function renderTexts() {
    document.documentElement.lang = state.lang;
    els.langEnBtn.setAttribute('aria-pressed', state.lang === 'en' ? 'true' : 'false');
    els.langIdBtn.setAttribute('aria-pressed', state.lang === 'id' ? 'true' : 'false');

    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.dataset.i18n;
      if (key === 'previewFootEmpty' && state.file) return;
      node.textContent = t(key);
    });

    els.headlineStart.textContent = t('headlineStart');
    els.headlineAccent.textContent = t('headlineAccent');
    els.leadText.textContent = t('lead');

    renderDynamicState();
  }

  function renderDynamicState() {
    let chipState = 'ready';
    let chipLabel = t('stateReady');
    let dropZoneState = 'idle';

    if (state.phase === 'reading') {
      chipState = 'busy';
      chipLabel = t('stateReading');
      dropZoneState = 'busy';
    } else if (state.phase === 'analyzing') {
      chipState = 'busy';
      chipLabel = t('stateAnalyzing');
      dropZoneState = 'busy';
    } else if (state.phase === 'loaded') {
      chipState = 'ready';
      chipLabel = t('stateReadyPatch');
      dropZoneState = 'loaded';
    } else if (state.phase === 'patching') {
      chipState = 'busy';
      chipLabel = t('statePatching');
      dropZoneState = 'busy';
    } else if (state.phase === 'preparing') {
      chipState = 'busy';
      chipLabel = t('statePreparing');
      dropZoneState = 'busy';
    } else if (state.phase === 'done') {
      chipState = 'done';
      chipLabel = t('stateDone');
      dropZoneState = 'done';
    } else if (state.phase === 'error') {
      chipState = 'error';
      chipLabel = t('stateFailed');
      dropZoneState = 'error';
    }

    els.statusChip.dataset.state = chipState;
    els.statusText.textContent = chipLabel;
    els.dropZone.dataset.state = dropZoneState;

    if (state.busy) {
      els.dropZone.setAttribute('aria-disabled', 'true');
    } else {
      els.dropZone.removeAttribute('aria-disabled');
    }
    els.fileInput.disabled = state.busy;

    if (!state.file) {
      els.dropTitle.textContent = t('dropTitleIdle');
      els.dropSub.textContent = t('dropSubIdle');
      els.dropHint.textContent = t('dropHintIdle');
      els.previewFileName.textContent = t('previewFootEmpty');
    } else {
      els.dropTitle.textContent = state.file.name;
      els.previewFileName.textContent = state.file.name;
      if (state.phase === 'reading') {
        els.dropSub.textContent = t('stageReadingProgress')(
          formatBytes(state.readLoaded),
          formatBytes(state.readTotal)
        );
        els.dropHint.textContent = state.progressPct + '%';
      } else if (state.phase === 'analyzing') {
        els.dropSub.textContent = t('stageAnalyzing');
        els.dropHint.textContent = state.progressPct + '%';
      } else if (state.phase === 'patching') {
        els.dropSub.textContent = t('stagePatching');
        els.dropHint.textContent = state.progressPct + '%';
      } else if (state.phase === 'preparing') {
        els.dropSub.textContent = t('stagePreparing');
        els.dropHint.textContent = state.progressPct + '%';
      } else if (state.phase === 'done') {
        els.dropSub.textContent = t('stageDone');
        els.dropHint.textContent = t('dropHintLoaded');
      } else if (state.phase === 'error') {
        els.dropSub.textContent = t('dropHintLoaded');
        els.dropHint.textContent = '';
      } else {
        els.dropSub.textContent = t('stageReadyPatch');
        els.dropHint.textContent = t('dropHintLoaded');
      }
    }

    // Metadata values
    if (!state.file) {
      els.metaFormat.textContent = '-';
      els.metaSize.textContent = '-';
      els.metaRes.textContent = '-';
      els.metaFps.textContent = '-';
      els.metaBitrate.textContent = '-';
      els.metaCodec.textContent = '-';
      els.metaDuration.textContent = '-';
    } else {
      const f = state.formatted;
      els.metaFormat.textContent = f ? cleanVal(f.format) : '-';
      els.metaSize.textContent = f ? cleanVal(f.size) : formatBytes(state.file.size);
      els.metaRes.textContent = f ? cleanVal(f.resolution) : '-';
      els.metaFps.textContent = f ? cleanVal(f.fps) : '-';
      els.metaBitrate.textContent = f ? cleanVal(f.bitrate) : '-';
      els.metaCodec.textContent = f ? cleanVal(f.codec) : '-';
      els.metaDuration.textContent = formatDuration(state.durationSec);
    }

    // Notices
    if (state.file && state.file.size > LARGE_FILE_BYTES) {
      els.sizeWarning.textContent = t('sizeWarning');
      els.sizeWarning.hidden = false;
    } else {
      els.sizeWarning.hidden = true;
      els.sizeWarning.textContent = '';
    }

    if (state.phase === 'done' && state.report && state.report.containerMode === 'legacy-fallback') {
      const reason = state.report.fallbackReason || '';
      els.fallbackNote.textContent = t('fallbackPrefix') + reason;
      els.fallbackNote.hidden = false;
    } else {
      els.fallbackNote.hidden = true;
      els.fallbackNote.textContent = '';
    }

    if (state.phase === 'error' && (state.errorMessage || state.errorKind === 'format')) {
      if (state.errorKind === 'format') {
        els.errorBanner.textContent = t('invalidFormatError');
      } else {
        const prefix =
          state.errorKind === 'read'
            ? t('readErrorPrefix')
            : state.errorKind === 'patch'
              ? t('errorPrefix')
              : '';
        els.errorBanner.textContent = prefix + state.errorMessage;
      }
      els.errorBanner.hidden = false;
    } else {
      els.errorBanner.hidden = true;
      els.errorBanner.textContent = '';
    }

    if (state.phase === 'done' && state.patchedUrl) {
      els.successBanner.textContent = t('successMessage');
      els.successBanner.hidden = false;
    } else {
      els.successBanner.hidden = true;
      els.successBanner.textContent = '';
    }

    // Decode note in preview panel
    if (state.decodeError && state.file) {
      els.previewDecodeText.textContent = state.phase === 'error'
        ? t('decodeErrorFailed')
        : state.meta
          ? t('decodeErrorKnown')
          : t('decodeErrorUnknown');
      els.previewDecodeNote.hidden = false;
    } else {
      els.previewDecodeNote.hidden = true;
      els.previewDecodeText.textContent = '';
    }

    // Buttons
    if (state.phase === 'done' && state.patchedUrl) {
      els.patchBtn.hidden = true;
      els.patchBtn.disabled = true;
      els.saveBtn.hidden = false;
      els.saveBtn.href = state.patchedUrl;
      els.saveBtn.download = outputFileName(state.file ? state.file.name : 'video');
      els.saveBtnLabel.textContent = t('saveBtn');
      els.chooseAnotherBtn.hidden = false;
      els.chooseAnotherBtn.disabled = state.busy;
      els.chooseAnotherLabel.textContent = t('chooseAnother');
    } else {
      els.saveBtn.hidden = true;
      els.saveBtn.removeAttribute('href');
      els.saveBtn.removeAttribute('download');
      els.patchBtn.hidden = false;
      els.patchBtnLabel.textContent =
        state.phase === 'patching' || state.phase === 'preparing' ? t('patchingBtn') : t('patchBtn');
      els.patchBtn.disabled = state.busy || state.phase !== 'loaded';
      els.chooseAnotherBtn.hidden = !state.file;
      els.chooseAnotherBtn.disabled = state.busy;
      els.chooseAnotherLabel.textContent = t('chooseAnother');
    }

    updateStepsTrack();
  }

  function resetAllForNewFile(file) {
    state.jobId += 1;
    revokeUrls();

    els.previewVideo.pause();
    els.previewVideo.removeAttribute('src');
    els.previewVideo.load();

    state.file = file || null;
    state.meta = null;
    state.formatted = file
      ? { format: '-', resolution: '-', fps: '-', bitrate: '-', codec: '-', size: formatBytes(file.size) }
      : null;
    state.durationSec = null;
    state.readLoaded = 0;
    state.readTotal = file ? file.size : 0;
    state.report = null;
    state.errorKind = null;
    state.errorMessage = '';
    state.decodeError = false;
    state.phase = file ? 'reading' : 'idle';
    state.busy = Boolean(file);

    els.previewEmpty.hidden = Boolean(file);
    els.previewFrame.hidden = true;
    els.previewDecodeNote.hidden = true;
    updateAspectDisplay();
    setProgress(0);
    renderDynamicState();
  }

  function ensureWorker() {
    if (worker) return worker;
    try {
      worker = new Worker('../assets/engine/worker.js');
    } catch (err) {
      state.busy = false;
      state.phase = 'error';
      state.errorKind = 'worker';
      state.errorMessage = t('workerInitError');
      renderDynamicState();
      return null;
    }

    worker.addEventListener('message', (event) => {
      const msg = event.data;
      if (!msg || msg.id !== state.jobId) return;

      if (msg.type === 'progress') {
        if (msg.stage === 'reading') {
          state.phase = 'reading';
          state.readLoaded = msg.loaded || 0;
          state.readTotal = msg.total || state.readTotal;
        } else if (msg.stage === 'analyzing') {
          state.phase = 'analyzing';
        } else if (msg.stage === 'patching') {
          state.phase = 'patching';
        } else if (msg.stage === 'preparing') {
          state.phase = 'preparing';
        }
        setProgress(msg.percent || 0);
        renderDynamicState();
        return;
      }

      if (msg.type === 'loaded') {
        state.busy = false;
        state.phase = 'loaded';
        state.meta = msg.meta || null;
        state.formatted = msg.formatted || state.formatted;
        setProgress(50);
        updateAspectDisplay();
        if (!state.decodeError && els.previewFrame.hidden && els.previewVideo.readyState >= 1) {
          els.previewFrame.hidden = false;
          els.previewEmpty.hidden = true;
        }
        renderDynamicState();
        return;
      }

      if (msg.type === 'patched') {
        state.busy = false;
        state.phase = 'done';
        state.report = msg.report || {};
        const blob = new Blob([new Uint8Array(msg.buffer)], { type: 'video/mp4' });
        const patchedUrl = URL.createObjectURL(blob);
        state.patchedUrl = patchedUrl;

        // Swap preview player to the enhanced output so the user can verify playback directly
        const oldPreviewUrl = state.previewUrl;
        state.previewUrl = null;
        els.previewVideo.pause();
        els.previewVideo.src = patchedUrl;
        els.previewVideo.load();
        if (oldPreviewUrl) {
          URL.revokeObjectURL(oldPreviewUrl);
        }

        setProgress(100);
        renderDynamicState();
        return;
      }

      if (msg.type === 'error') {
        state.busy = false;
        state.phase = 'error';
        state.errorKind = msg.stage === 'reading' ? 'read' : 'patch';
        state.errorMessage = msg.message || 'Unknown error.';
        state.report = null;
        if (state.patchedUrl) {
          URL.revokeObjectURL(state.patchedUrl);
          state.patchedUrl = null;
        }
        setProgress(0);
        renderDynamicState();
      }
    });

    worker.addEventListener('error', (err) => {
      state.busy = false;
      state.phase = 'error';
      state.errorKind = 'worker';
      state.errorMessage = (err && err.message) || t('workerInitError');
      setProgress(0);
      renderDynamicState();
    });

    return worker;
  }

  function selectFile(file) {
    if (!file || state.busy) return;

    if (!isSupportedVideoFile(file)) {
      resetAllForNewFile(null);
      state.phase = 'error';
      state.errorKind = 'format';
      state.errorMessage = t('invalidFormatError');
      renderDynamicState();
      return;
    }

    resetAllForNewFile(file);

    const w = ensureWorker();
    if (!w) return;

    const url = URL.createObjectURL(file);
    state.previewUrl = url;
    els.previewVideo.src = url;
    els.previewVideo.load();

    w.postMessage({
      type: 'load',
      id: state.jobId,
      file
    });
  }

  function startPatch() {
    if (state.busy || state.phase !== 'loaded' || !state.file) return;
    const w = ensureWorker();
    if (!w) return;

    state.busy = true;
    state.phase = 'patching';
    state.errorKind = null;
    state.errorMessage = '';
    state.report = null;
    if (state.patchedUrl) {
      URL.revokeObjectURL(state.patchedUrl);
      state.patchedUrl = null;
    }
    setProgress(70);
    renderDynamicState();

    w.postMessage({
      type: 'patch',
      id: state.jobId
    });
  }

  function openPicker() {
    if (state.busy) return;
    els.fileInput.click();
  }

  function isActiveVideoEvent() {
    const activeUrl = state.patchedUrl || state.previewUrl;
    return Boolean(state.file && activeUrl && els.previewVideo.getAttribute('src') === activeUrl);
  }

  // Video preview events
  els.previewVideo.addEventListener('loadedmetadata', () => {
    if (!isActiveVideoEvent()) return;
    if (Number.isFinite(els.previewVideo.duration) && els.previewVideo.duration > 0) {
      state.durationSec = els.previewVideo.duration;
    }
    if (els.previewVideo.videoWidth > 0 && els.previewVideo.videoHeight > 0) {
      state.decodeError = false;
      els.previewEmpty.hidden = true;
      els.previewFrame.hidden = false;
    } else {
      state.decodeError = true;
      els.previewFrame.hidden = true;
      els.previewEmpty.hidden = true;
    }
    updateAspectDisplay();
    renderDynamicState();
  });

  els.previewVideo.addEventListener('error', () => {
    if (!isActiveVideoEvent()) return;
    state.decodeError = true;
    els.previewFrame.hidden = true;
    els.previewEmpty.hidden = true;
    updateAspectDisplay();
    renderDynamicState();
  });

  // File input & drop zone interactions
  els.fileInput.addEventListener('change', (e) => {
    const picked = e.target.files && e.target.files[0];
    e.target.value = '';
    if (picked) selectFile(picked);
  });

  els.dropZone.addEventListener('click', () => {
    openPicker();
  });

  els.dropZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPicker();
    }
  });

  els.dropZone.addEventListener('dragenter', (e) => {
    e.preventDefault();
    if (!state.busy) els.dropZone.classList.add('is-dragover');
  });

  els.dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (!state.busy) els.dropZone.classList.add('is-dragover');
  });

  els.dropZone.addEventListener('dragleave', (e) => {
    if (!els.dropZone.contains(e.relatedTarget)) {
      els.dropZone.classList.remove('is-dragover');
    }
  });

  els.dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    els.dropZone.classList.remove('is-dragover');
    if (state.busy) return;
    const dropped = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (dropped) selectFile(dropped);
  });

  els.patchBtn.addEventListener('click', startPatch);
  els.chooseAnotherBtn.addEventListener('click', openPicker);

  function setLanguage(lang) {
    if (lang !== 'en' && lang !== 'id') return;
    state.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch (_) {}
    renderTexts();
  }

  els.langEnBtn.addEventListener('click', () => setLanguage('en'));
  els.langIdBtn.addEventListener('click', () => setLanguage('id'));

  window.addEventListener('pagehide', revokeUrls);

  setProgress(0);
  renderTexts();
})();
