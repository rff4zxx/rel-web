'use strict';

(() => {
  const LANG_STORAGE_KEY = 'tiktokEnhancerLang';

  const COPY = {
    en: {
      kicker: 'VIDEO ANALYTICS',
      headlineStart: 'Inspect any TikTok.',
      headlineAccent: 'Read the real stream.',
      lead: 'Retrieve engagement metrics, creator details, and MP4 stream specifications from a TikTok URL.',
      leadSub: 'Supports full TikTok links as well as vt.tiktok.com and vm.tiktok.com short links.',
      inspectorHeading: 'Link Inspector',
      statusReady: 'Ready',
      statusBusy: 'Analyzing...',
      statusDone: 'Complete',
      statusPartial: 'Partial',
      statusError: 'Error',
      analyzeBtn: 'Analyze',
      analyzingBtn: 'Analyzing...',
      clearBtn: 'Clear',
      inputHint: 'Paste a TikTok video URL or share text containing a link. Metadata is fetched on the server.',
      emptyHeading: 'What this inspector retrieves',
      emptyIntro: 'Enter a public TikTok video link above to inspect available page metadata and the underlying MP4 stream.',
      emptyCol1Title: 'Engagement & Creator',
      emptyCol1Copy: 'Views, likes, comments, shares, saves, creator handle, and upload timestamp when exposed by TikTok.',
      emptyCol2Title: 'MP4 Stream Inspection',
      emptyCol2Copy: 'Resolution, FPS, bitrate, codec, HDR format, and encoder/method tags read directly from the MP4 moov atom.',
      emptyCol3Title: 'Honest Provenance',
      emptyCol3Copy: 'Estimated values and metadata-inferred flags are clearly labeled. Unavailable fields are never fabricated.',
      loadingTitle: 'Analyzing TikTok video...',
      loadingSub: 'Resolving link, querying TikTok metadata, and inspecting MP4 stream headers.',
      overviewHeading: 'Video & Creator',
      openTikTok: 'Open on TikTok',
      captionHeading: 'Caption',
      videoIdLabel: 'Video ID',
      uploadedAtLabel: 'Upload date',
      statsHeading: 'Engagement Analytics',
      statsScope: 'Retrieved from TikTok metadata',
      oembedStatsNote: 'Only oEmbed metadata was retrieved. TikTok oEmbed does not provide views, likes, comments, shares, or saves.',
      viewsLabel: 'Views',
      likesLabel: 'Likes',
      commentsLabel: 'Comments',
      sharesLabel: 'Shares',
      savesLabel: 'Saves',
      techHeading: 'Video Technical Information',
      streamInspected: 'Stream verified',
      streamNotInspected: 'Metadata only',
      resLabel: 'Resolution',
      durationLabel: 'Duration',
      sizeLabel: 'File size',
      bitrateLabel: 'Bitrate',
      fpsLabel: 'FPS',
      codecLabel: 'Video codec',
      hdrLabel: 'HDR',
      methodLabel: 'Method',
      encoderLabel: 'Encoder metadata',
      additionalHeading: 'Additional Information',
      flagsHeading: 'Metadata & Flags',
      regionLabel: 'Region',
      categoryLabel: 'Category',
      soundLabel: 'Sound',
      soundTypeLabel: 'Sound type',
      soundOriginal: 'Original sound',
      soundLicensed: 'Licensed / external',
      restrictionLabel: 'Restriction inference',
      restrictionDisclaimer: 'Restriction status is inferred from TikWM’s is_nff_or_nr flag, or from public page flags (private, under review, muted, warning labels) when TikWM is unavailable. It is not an official TikTok shadowban diagnosis.',
      warningsHeading: 'Extraction Notes',
      unavailable: 'Unavailable',
      estimatedTag: 'Estimated',
      fromIdTag: 'From ID',
      inferredTag: 'Inferred',
      partialNotice: 'Partial metadata retrieved. Some fields or stream inspection could not be completed; see Extraction Notes below.',
      emptyUrlError: 'Enter a TikTok URL to analyze.',
      invalidUrlError: 'Enter a valid TikTok URL (e.g. tiktok.com, vt.tiktok.com, or vm.tiktok.com).',
      networkError: 'Request failed. Check your connection or try again.',
      footerTagline: 'Processed locally on your device.',
      roleOwner: 'Owner',
      roleAdmin: 'Admin',
      whatsappMeta: 'Official channel updates',
      telegramMeta: 'Official group invite'
    },
    id: {
      kicker: 'VIDEO ANALYTICS',
      headlineStart: 'Inspect any TikTok.',
      headlineAccent: 'Read the real stream.',
      lead: 'Ambil statistik engagement, detail kreator, dan spesifikasi stream MP4 langsung dari tautan TikTok.',
      leadSub: 'Mendukung tautan TikTok lengkap serta tautan pendek vt.tiktok.com dan vm.tiktok.com.',
      inspectorHeading: 'Inspektor Tautan',
      statusReady: 'Siap',
      statusBusy: 'Menganalisis...',
      statusDone: 'Selesai',
      statusPartial: 'Parsial',
      statusError: 'Gagal',
      analyzeBtn: 'Analisis',
      analyzingBtn: 'Menganalisis...',
      clearBtn: 'Bersihkan',
      inputHint: 'Tempel tautan video TikTok atau teks share yang berisi tautan. Metadata diambil di server.',
      emptyHeading: 'Apa yang diperiksa inspektor ini',
      emptyIntro: 'Masukkan tautan video TikTok publik di atas untuk memeriksa metadata halaman dan stream MP4.',
      emptyCol1Title: 'Engagement & Kreator',
      emptyCol1Copy: 'Views, likes, komentar, share, simpan, username kreator, dan waktu upload jika tersedia dari TikTok.',
      emptyCol2Title: 'Inspeksi Stream MP4',
      emptyCol2Copy: 'Resolusi, FPS, bitrate, codec, format HDR, serta tag encoder/method yang dibaca langsung dari atom moov MP4.',
      emptyCol3Title: 'Sumber Jelas & Jujur',
      emptyCol3Copy: 'Nilai estimasi dan flag inferensi diberi label jelas. Data yang tidak tersedia tidak pernah dibuat-buat.',
      loadingTitle: 'Menganalisis video TikTok...',
      loadingSub: 'Mengikuti tautan, mengambil metadata TikTok, dan memeriksa header stream MP4.',
      overviewHeading: 'Video & Kreator',
      openTikTok: 'Buka di TikTok',
      captionHeading: 'Caption',
      videoIdLabel: 'ID Video',
      uploadedAtLabel: 'Tanggal upload',
      statsHeading: 'Statistik Engagement',
      statsScope: 'Diambil dari metadata TikTok',
      oembedStatsNote: 'Hanya metadata oEmbed yang berhasil diambil. TikTok oEmbed tidak menyediakan data views, likes, komentar, share, atau simpan.',
      viewsLabel: 'Views',
      likesLabel: 'Likes',
      commentsLabel: 'Komentar',
      sharesLabel: 'Share',
      savesLabel: 'Simpan',
      techHeading: 'Informasi Teknis Video',
      streamInspected: 'Stream terverifikasi',
      streamNotInspected: 'Hanya metadata',
      resLabel: 'Resolusi',
      durationLabel: 'Durasi',
      sizeLabel: 'Ukuran file',
      bitrateLabel: 'Bitrate',
      fpsLabel: 'FPS',
      codecLabel: 'Codec video',
      hdrLabel: 'HDR',
      methodLabel: 'Method',
      encoderLabel: 'Metadata encoder',
      additionalHeading: 'Informasi Tambahan',
      flagsHeading: 'Metadata & Flag',
      regionLabel: 'Wilayah',
      categoryLabel: 'Kategori',
      soundLabel: 'Suara',
      soundTypeLabel: 'Jenis suara',
      soundOriginal: 'Suara asli',
      soundLicensed: 'Berlisensi / eksternal',
      restrictionLabel: 'Inferensi pembatasan',
      restrictionDisclaimer: 'Status pembatasan disimpulkan dari flag is_nff_or_nr TikWM, atau dari flag halaman publik (privat, dalam tinjauan, dibisukan, label peringatan) jika TikWM tidak tersedia. Ini bukan diagnosis shadowban resmi dari TikTok.',
      warningsHeading: 'Catatan Ekstraksi',
      unavailable: 'Tidak tersedia',
      estimatedTag: 'Estimasi',
      fromIdTag: 'Dari ID',
      inferredTag: 'Inferensi',
      partialNotice: 'Sebagian metadata berhasil diambil. Beberapa data atau inspeksi stream tidak tersedia; lihat Catatan Ekstraksi di bawah.',
      emptyUrlError: 'Masukkan tautan TikTok untuk dianalisis.',
      invalidUrlError: 'Masukkan tautan TikTok yang valid (mis. tiktok.com, vt.tiktok.com, atau vm.tiktok.com).',
      networkError: 'Permintaan gagal. Periksa koneksi Anda atau coba lagi.',
      footerTagline: 'Diproses secara lokal di perangkatmu.',
      roleOwner: 'Owner',
      roleAdmin: 'Admin',
      whatsappMeta: 'Update channel resmi',
      telegramMeta: 'Undangan grup resmi'
    }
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
    busy: false,
    result: null,
    error: ''
  };

  const els = {
    langEnBtn: document.getElementById('langEnBtn'),
    langIdBtn: document.getElementById('langIdBtn'),
    analyticsKicker: document.getElementById('analyticsKicker'),
    headlineStart: document.getElementById('headlineStart'),
    headlineAccent: document.getElementById('headlineAccent'),
    analyticsLead: document.getElementById('analyticsLead'),
    analyticsLeadSub: document.getElementById('analyticsLeadSub'),
    inspectorHeading: document.getElementById('inspectorHeading'),
    statusChip: document.getElementById('statusChip'),
    statusText: document.getElementById('statusText'),
    analyzeForm: document.getElementById('analyzeForm'),
    urlInput: document.getElementById('urlInput'),
    analyzeBtn: document.getElementById('analyzeBtn'),
    analyzeBtnLabel: document.getElementById('analyzeBtnLabel'),
    clearBtn: document.getElementById('clearBtn'),
    clearBtnLabel: document.getElementById('clearBtnLabel'),
    inputHint: document.getElementById('inputHint'),
    errorBanner: document.getElementById('errorBanner'),
    partialBanner: document.getElementById('partialBanner'),
    emptyState: document.getElementById('emptyState'),
    emptyHeading: document.getElementById('emptyHeading'),
    emptyIntro: document.getElementById('emptyIntro'),
    emptyCol1Title: document.getElementById('emptyCol1Title'),
    emptyCol1Copy: document.getElementById('emptyCol1Copy'),
    emptyCol2Title: document.getElementById('emptyCol2Title'),
    emptyCol2Copy: document.getElementById('emptyCol2Copy'),
    emptyCol3Title: document.getElementById('emptyCol3Title'),
    emptyCol3Copy: document.getElementById('emptyCol3Copy'),
    loadingState: document.getElementById('loadingState'),
    loadingTitle: document.getElementById('loadingTitle'),
    loadingSub: document.getElementById('loadingSub'),
    resultsContainer: document.getElementById('resultsContainer'),
    overviewHeading: document.getElementById('overviewHeading'),
    sourceBadge: document.getElementById('sourceBadge'),
    coverImg: document.getElementById('coverImg'),
    coverFallback: document.getElementById('coverFallback'),
    coverFallbackText: document.getElementById('coverFallbackText'),
    creatorAvatar: document.getElementById('creatorAvatar'),
    creatorInitial: document.getElementById('creatorInitial'),
    creatorNickname: document.getElementById('creatorNickname'),
    creatorUsername: document.getElementById('creatorUsername'),
    resolvedLink: document.getElementById('resolvedLink'),
    openTikTokLabel: document.getElementById('openTikTokLabel'),
    captionHeading: document.getElementById('captionHeading'),
    videoCaption: document.getElementById('videoCaption'),
    labelVideoId: document.getElementById('labelVideoId'),
    valVideoId: document.getElementById('valVideoId'),
    labelUploadedAt: document.getElementById('labelUploadedAt'),
    valUploadedAt: document.getElementById('valUploadedAt'),
    statsHeading: document.getElementById('statsHeading'),
    statsScope: document.getElementById('statsScope'),
    oembedStatsNote: document.getElementById('oembedStatsNote'),
    statViewsLabel: document.getElementById('statViewsLabel'),
    statViews: document.getElementById('statViews'),
    statLikesLabel: document.getElementById('statLikesLabel'),
    statLikes: document.getElementById('statLikes'),
    statCommentsLabel: document.getElementById('statCommentsLabel'),
    statComments: document.getElementById('statComments'),
    statSharesLabel: document.getElementById('statSharesLabel'),
    statShares: document.getElementById('statShares'),
    statSavesLabel: document.getElementById('statSavesLabel'),
    statSaves: document.getElementById('statSaves'),
    techHeading: document.getElementById('techHeading'),
    streamBadge: document.getElementById('streamBadge'),
    streamBadgeText: document.getElementById('streamBadgeText'),
    techResLabel: document.getElementById('techResLabel'),
    techRes: document.getElementById('techRes'),
    techDurationLabel: document.getElementById('techDurationLabel'),
    techDuration: document.getElementById('techDuration'),
    techSizeLabel: document.getElementById('techSizeLabel'),
    techSize: document.getElementById('techSize'),
    techBitrateLabel: document.getElementById('techBitrateLabel'),
    techBitrate: document.getElementById('techBitrate'),
    techFpsLabel: document.getElementById('techFpsLabel'),
    techFps: document.getElementById('techFps'),
    techCodecLabel: document.getElementById('techCodecLabel'),
    techCodec: document.getElementById('techCodec'),
    techHdrLabel: document.getElementById('techHdrLabel'),
    techHdr: document.getElementById('techHdr'),
    techMethodLabel: document.getElementById('techMethodLabel'),
    techMethod: document.getElementById('techMethod'),
    techEncoderLabel: document.getElementById('techEncoderLabel'),
    techEncoder: document.getElementById('techEncoder'),
    additionalHeading: document.getElementById('additionalHeading'),
    flagsHeading: document.getElementById('flagsHeading'),
    infoRegionLabel: document.getElementById('infoRegionLabel'),
    infoRegion: document.getElementById('infoRegion'),
    infoCategoryLabel: document.getElementById('infoCategoryLabel'),
    infoCategory: document.getElementById('infoCategory'),
    infoSoundLabel: document.getElementById('infoSoundLabel'),
    infoSound: document.getElementById('infoSound'),
    infoSoundTypeLabel: document.getElementById('infoSoundTypeLabel'),
    infoSoundType: document.getElementById('infoSoundType'),
    infoRestrictionLabel: document.getElementById('infoRestrictionLabel'),
    infoRestriction: document.getElementById('infoRestriction'),
    restrictionDisclaimer: document.getElementById('restrictionDisclaimer'),
    warningsBlock: document.getElementById('warningsBlock'),
    warningsHeading: document.getElementById('warningsHeading'),
    warningsList: document.getElementById('warningsList'),
    footerTagline: document.getElementById('footerTagline'),
    roleOwner: document.getElementById('roleOwner'),
    roleAdmin: document.getElementById('roleAdmin'),
    whatsappMeta: document.getElementById('whatsappMeta'),
    telegramMeta: document.getElementById('telegramMeta')
  };

  function t(key) {
    return (COPY[state.lang] && COPY[state.lang][key]) || COPY.en[key] || key;
  }

  function formatNumber(n) {
    if (typeof n !== 'number' || !Number.isFinite(n)) return null;
    return new Intl.NumberFormat(state.lang === 'id' ? 'id-ID' : 'en-US').format(n);
  }

  function formatBytes(n) {
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return null;
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let val = n;
    while (val >= 1024 && i < 3) {
      val /= 1024;
      i++;
    }
    return `${val.toFixed(i ? 1 : 0)} ${units[i]}`;
  }

  function formatDuration(seconds) {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null;
    if (seconds < 1) return `${seconds.toFixed(1)} s`;
    const total = Math.round(seconds);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
  }

  function formatBitrate(bps) {
    if (typeof bps !== 'number' || !Number.isFinite(bps) || bps <= 0) return null;
    if (bps >= 1_000_000) return `${(bps / 1_000_000).toFixed(2)} Mbps`;
    return `${Math.round(bps / 1000)} kbps`;
  }

  function formatDate(isoStr) {
    if (!isoStr) return null;
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return new Intl.DateTimeFormat(state.lang === 'id' ? 'id-ID' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d);
  }

  function setField(el, value, tagText = '', tagClass = '') {
    el.textContent = '';
    el.classList.remove('val-unavailable', 'is-unavailable');
    if (value === null || value === undefined || value === '') {
      el.textContent = t('unavailable');
      el.classList.add('val-unavailable', 'is-unavailable');
      return;
    }
    el.appendChild(document.createTextNode(String(value)));
    if (tagText) {
      const span = document.createElement('span');
      span.className = `inline-tag ${tagClass}`.trim();
      span.textContent = tagText;
      el.appendChild(span);
    }
  }

  function isTikTokInputLikelyValid(raw) {
    const match = raw.match(/https?:\/\/[^\s]+/i);
    const candidate = (match ? match[0] : raw.trim()).replace(/[),.!?]+$/, '');
    try {
      const u = new URL(candidate);
      const host = u.hostname.toLowerCase();
      return ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com', 'vt.tiktok.com', 'vm.tiktok.com'].some(
        (d) => host === d || host.endsWith('.' + d)
      );
    } catch {
      return false;
    }
  }

  function updateStatus() {
    if (state.busy) {
      els.statusChip.dataset.state = 'busy';
      els.statusText.textContent = t('statusBusy');
      return;
    }
    if (state.error) {
      els.statusChip.dataset.state = 'error';
      els.statusText.textContent = t('statusError');
      return;
    }
    if (state.result) {
      const isPartial = Boolean(state.result.metaFlags?.oembedOnly || !state.result.inspected);
      els.statusChip.dataset.state = isPartial ? 'ready' : 'done';
      els.statusText.textContent = isPartial ? t('statusPartial') : t('statusDone');
      return;
    }
    els.statusChip.dataset.state = 'ready';
    els.statusText.textContent = t('statusReady');
  }

  const NOTES_ID = [
    ['FPS, codec, HDR, and method were read directly from the TikTok-served video stream (Method tags may be stripped if TikTok re-encoded the file).', 'FPS, codec, HDR, dan method dibaca langsung dari stream video yang disajikan TikTok (tag Method bisa hilang jika TikTok meng-encode ulang file).'],
    ['FPS, codec, HDR, and method were not inspected directly from the media stream.', 'FPS, codec, HDR, dan method tidak diperiksa langsung dari stream video.'],
    ['Bitrate is an average estimate (file size / duration), not read from the video stream.', 'Bitrate adalah perkiraan rata-rata (ukuran file / durasi), bukan dibaca dari stream video.'],
    ['Upload date was derived from the video snowflake ID, not directly from page metadata.', 'Tanggal upload dihitung dari ID video, bukan diambil langsung dari metadata halaman.'],
    ['Restriction status is inferred from page metadata flags (private, review, muted, warnings) and is not an official TikTok diagnosis.', 'Status pembatasan disimpulkan dari flag metadata halaman (privat, tinjauan, dibisukan, peringatan) dan bukan diagnosis resmi TikTok.'],
    ['No patcher signature found in this file; Method was derived from encoder metadata.', 'Tidak ada tanda patcher di file ini; Method diambil dari metadata encoder.'],
    ['Header duration is marked unknown; duration was computed from frame count.', 'Durasi di header tidak diketahui; durasi dihitung dari jumlah frame.'],
    ['10-bit video without container color info (colr); HDR cannot be confirmed and is reported as False.', 'Video 10-bit tanpa info warna (colr); HDR tidak bisa dipastikan sehingga ditulis False.'],
    ['HDR10+ could not be verified (first frame unreadable or not HEVC); shown as HDR10.', 'HDR10+ tidak bisa diverifikasi (frame pertama tidak terbaca atau bukan HEVC); ditampilkan sebagai HDR10.'],
    ['Stream inspection skipped: no video stream URL from provider.', 'Pemeriksaan stream dilewati: penyedia data tidak memberi URL video.'],
    ['No Method/encoder tag found in the TikTok-served stream. Tags read:', 'Tidak ada tag Method/encoder di stream dari TikTok. Tag yang terbaca:'],
    ['Stream inspection failed:', 'Pemeriksaan stream gagal:']
  ];

  function translateNote(note) {
    if (state.lang !== 'id') return note;
    for (const [en, id] of NOTES_ID) {
      if (note.startsWith(en)) return id + note.slice(en.length).replace('(none)', '(tidak ada)');
    }
    return note;
  }

  /* Nilai yang lebih lebar dari kolomnya berjalan dari kanan ke kiri */
  function updateMarquees() {
    document.querySelectorAll('.meta-ledger dd').forEach((dd) => {
      const old = dd.querySelector(':scope > .marquee-track');
      if (old) {
        dd.replaceChildren(...old.firstElementChild.childNodes);
        dd.classList.remove('is-marquee');
      }
      if (!dd.clientWidth || dd.scrollWidth <= dd.clientWidth + 1) return;
      const item = document.createElement('span');
      item.className = 'marquee-item';
      item.append(...dd.childNodes);
      const copy = item.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      const track = document.createElement('span');
      track.className = 'marquee-track';
      track.append(item, copy);
      dd.append(track);
      dd.classList.add('is-marquee');
      track.style.animationDuration = `${Math.max(6, item.offsetWidth / 45) / 0.7}s`;
    });
  }

  /* 1080p, 2K, 4K ... 16K berdasarkan sisi pendek video */
  function resLabel(w, h) {
    const p = Math.min(w, h);
    const k = [[8640, '16K'], [6480, '12K'], [5400, '10K'], [4320, '8K'], [3160, '6K'], [2880, '5K'], [2160, '4K'], [1440, '2K']].find(([min]) => p >= min);
    return k ? k[1] : `${p}p`;
  }

  function renderResult() {
    const r = state.result;
    if (!r) {
      els.resultsContainer.hidden = true;
      els.partialBanner.hidden = true;
      els.emptyState.hidden = state.busy;
      return;
    }

    els.emptyState.hidden = true;
    els.resultsContainer.hidden = false;

    const isPartial = Boolean(r.metaFlags?.oembedOnly || !r.inspected);
    if (isPartial) {
      els.partialBanner.textContent = t('partialNotice');
      els.partialBanner.hidden = false;
    } else {
      els.partialBanner.hidden = true;
    }

    els.sourceBadge.textContent = r.source || 'Unknown';

    // Cover
    if (r.video?.cover) {
      els.coverImg.src = r.video.cover;
      els.coverImg.hidden = false;
      els.coverFallback.hidden = true;
      els.coverImg.onerror = () => {
        els.coverImg.hidden = true;
        els.coverFallback.hidden = false;
        els.coverFallbackText.textContent = t('unavailable');
      };
    } else {
      els.coverImg.hidden = true;
      els.coverFallback.hidden = false;
      els.coverFallbackText.textContent = t('unavailable');
    }

    // Creator
    const nickname = r.creator?.nickname;
    const username = r.creator?.username;
    setField(els.creatorNickname, nickname);
    setField(els.creatorUsername, username ? `@${username}` : null);
    const initialChar = (nickname || username || '?').trim().charAt(0).toUpperCase() || '?';
    els.creatorInitial.textContent = initialChar;

    if (r.creator?.avatar) {
      els.creatorAvatar.src = r.creator.avatar;
      els.creatorAvatar.hidden = false;
      els.creatorInitial.hidden = true;
      els.creatorAvatar.onerror = () => {
        els.creatorAvatar.hidden = true;
        els.creatorInitial.hidden = false;
      };
    } else {
      els.creatorAvatar.hidden = true;
      els.creatorInitial.hidden = false;
    }

    const linkHref = r.resolvedUrl || r.inputUrl;
    if (linkHref) {
      els.resolvedLink.href = linkHref;
      els.resolvedLink.hidden = false;
    } else {
      els.resolvedLink.hidden = true;
    }

    // Caption & ID & Upload date
    setField(els.videoCaption, r.video?.caption);
    setField(els.valVideoId, r.video?.id);
    setField(
      els.valUploadedAt,
      formatDate(r.video?.uploadedAt),
      r.metaFlags?.uploadedAtFromId ? t('fromIdTag') : '',
      r.metaFlags?.uploadedAtFromId ? 'inline-tag-warn' : ''
    );

    // Engagement stats
    els.oembedStatsNote.textContent = t('oembedStatsNote');
    els.oembedStatsNote.hidden = !r.metaFlags?.oembedOnly;

    setField(els.statViews, formatNumber(r.statistics?.views));
    setField(els.statLikes, formatNumber(r.statistics?.likes));
    setField(els.statComments, formatNumber(r.statistics?.comments));
    setField(els.statShares, formatNumber(r.statistics?.shares));
    setField(els.statSaves, formatNumber(r.statistics?.saves));

    // Technical info
    els.streamBadge.dataset.state = r.inspected ? 'done' : 'ready';
    els.streamBadgeText.textContent = r.inspected ? t('streamInspected') : t('streamNotInspected');

    const resStr = r.video?.width && r.video?.height ? `${resLabel(r.video.width, r.video.height)} ${r.video.width} × ${r.video.height}` : null;
    setField(els.techRes, resStr);
    setField(els.techDuration, formatDuration(r.video?.durationSeconds));
    setField(els.techSize, formatBytes(r.video?.sizeBytes));
    setField(
      els.techBitrate,
      formatBitrate(r.video?.bitrate),
      r.metaFlags?.bitrateEstimated ? t('estimatedTag') : '',
      r.metaFlags?.bitrateEstimated ? 'inline-tag-warn' : ''
    );
    setField(els.techFps, r.video?.fps ? `${r.video.fps} fps` : null);
    setField(els.techCodec, r.video?.codec);
    setField(els.techHdr, r.video?.hdr);
    setField(els.techMethod, r.video?.method);
    setField(els.techEncoder, r.video?.encoder);

    // Additional info
    const regionStr = r.info?.region
      ? (r.info.regionCode ? `${r.info.region} (${r.info.regionCode})` : r.info.region)
      : null;
    setField(els.infoRegion, regionStr);
    const categoriesStr = Array.isArray(r.info?.categories) && r.info.categories.length
      ? r.info.categories.join(', ')
      : null;
    setField(els.infoCategory, categoriesStr);
    setField(els.infoSound, r.sound?.label || r.sound?.title);

    if (typeof r.sound?.original === 'boolean') {
      setField(els.infoSoundType, r.sound.original ? t('soundOriginal') : t('soundLicensed'));
    } else {
      setField(els.infoSoundType, null);
    }

    const sb = r.info?.shadowban;
    if (sb === 'Safe') {
      setField(els.infoRestriction, 'Safe', t('inferredTag'), 'inline-tag-safe');
    } else if (sb === 'Restricted') {
      setField(els.infoRestriction, 'Restricted', t('inferredTag'), 'inline-tag-restricted');
    } else {
      setField(els.infoRestriction, 'Unknown');
    }

    // Warnings
    const warnings = Array.isArray(r.warnings) ? r.warnings.filter(Boolean) : [];
    els.warningsList.textContent = '';
    if (warnings.length) {
      for (const w of warnings) {
        const li = document.createElement('li');
        li.textContent = translateNote(w);
        els.warningsList.appendChild(li);
      }
      els.warningsBlock.hidden = false;
    } else {
      els.warningsBlock.hidden = true;
    }

    updateMarquees();
  }

  function applyLanguage(lang) {
    state.lang = lang === 'id' ? 'id' : 'en';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, state.lang);
    } catch (_) {}

    document.documentElement.lang = state.lang;
    els.langEnBtn.setAttribute('aria-pressed', String(state.lang === 'en'));
    els.langIdBtn.setAttribute('aria-pressed', String(state.lang === 'id'));

    els.analyticsKicker.textContent = t('kicker');
    els.headlineStart.textContent = t('headlineStart');
    els.headlineAccent.textContent = t('headlineAccent');
    els.analyticsLead.textContent = t('lead');
    els.analyticsLeadSub.textContent = t('leadSub');
    els.inspectorHeading.textContent = t('inspectorHeading');
    els.analyzeBtnLabel.textContent = state.busy ? t('analyzingBtn') : t('analyzeBtn');
    els.clearBtnLabel.textContent = t('clearBtn');
    els.inputHint.textContent = t('inputHint');

    els.emptyHeading.textContent = t('emptyHeading');
    els.emptyIntro.textContent = t('emptyIntro');
    els.emptyCol1Title.textContent = t('emptyCol1Title');
    els.emptyCol1Copy.textContent = t('emptyCol1Copy');
    els.emptyCol2Title.textContent = t('emptyCol2Title');
    els.emptyCol2Copy.textContent = t('emptyCol2Copy');
    els.emptyCol3Title.textContent = t('emptyCol3Title');
    els.emptyCol3Copy.textContent = t('emptyCol3Copy');

    els.loadingTitle.textContent = t('loadingTitle');
    els.loadingSub.textContent = t('loadingSub');

    els.overviewHeading.textContent = t('overviewHeading');
    els.openTikTokLabel.textContent = t('openTikTok');
    els.captionHeading.textContent = t('captionHeading');
    els.labelVideoId.textContent = t('videoIdLabel');
    els.labelUploadedAt.textContent = t('uploadedAtLabel');
    els.statsHeading.textContent = t('statsHeading');
    els.statsScope.textContent = t('statsScope');
    els.statViewsLabel.textContent = t('viewsLabel');
    els.statLikesLabel.textContent = t('likesLabel');
    els.statCommentsLabel.textContent = t('commentsLabel');
    els.statSharesLabel.textContent = t('sharesLabel');
    els.statSavesLabel.textContent = t('savesLabel');
    els.techHeading.textContent = t('techHeading');
    els.techResLabel.textContent = t('resLabel');
    els.techDurationLabel.textContent = t('durationLabel');
    els.techSizeLabel.textContent = t('sizeLabel');
    els.techBitrateLabel.textContent = t('bitrateLabel');
    els.techFpsLabel.textContent = t('fpsLabel');
    els.techCodecLabel.textContent = t('codecLabel');
    els.techHdrLabel.textContent = t('hdrLabel');
    els.techMethodLabel.textContent = t('methodLabel');
    els.techEncoderLabel.textContent = t('encoderLabel');
    els.additionalHeading.textContent = t('additionalHeading');
    els.flagsHeading.textContent = t('flagsHeading');
    els.infoRegionLabel.textContent = t('regionLabel');
    els.infoCategoryLabel.textContent = t('categoryLabel');
    els.infoSoundLabel.textContent = t('soundLabel');
    els.infoSoundTypeLabel.textContent = t('soundTypeLabel');
    els.infoRestrictionLabel.textContent = t('restrictionLabel');
    els.restrictionDisclaimer.textContent = t('restrictionDisclaimer');
    els.warningsHeading.textContent = t('warningsHeading');

    els.footerTagline.textContent = t('footerTagline');
    els.roleOwner.textContent = t('roleOwner');
    els.roleAdmin.textContent = t('roleAdmin');
    els.whatsappMeta.textContent = t('whatsappMeta');
    els.telegramMeta.textContent = t('telegramMeta');

    updateStatus();
    if (state.result) renderResult();
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    if (state.busy) return;

    const raw = els.urlInput.value.trim();
    if (!raw) {
      state.error = t('emptyUrlError');
      els.errorBanner.textContent = state.error;
      els.errorBanner.hidden = false;
      updateStatus();
      return;
    }

    if (!isTikTokInputLikelyValid(raw)) {
      state.error = t('invalidUrlError');
      els.errorBanner.textContent = state.error;
      els.errorBanner.hidden = false;
      updateStatus();
      return;
    }

    state.busy = true;
    state.error = '';
    els.errorBanner.hidden = true;
    els.partialBanner.hidden = true;
    els.emptyState.hidden = true;
    els.resultsContainer.hidden = true;
    els.loadingState.hidden = false;
    els.analyzeBtn.disabled = true;
    els.analyzeBtnLabel.textContent = t('analyzingBtn');
    els.clearBtn.hidden = false;
    els.clearBtn.disabled = true;
    updateStatus();

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: raw })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        throw new Error(data?.error || `HTTP ${response.status}`);
      }
      state.result = data;
    } catch (err) {
      state.result = null;
      state.error = err instanceof Error && err.message ? err.message : t('networkError');
      els.errorBanner.textContent = state.error;
      els.errorBanner.hidden = false;
    } finally {
      state.busy = false;
      els.loadingState.hidden = true;
      els.analyzeBtn.disabled = false;
      els.analyzeBtnLabel.textContent = t('analyzeBtn');
      els.clearBtn.disabled = false;
      updateStatus();
      renderResult();
    }
  }

  function handleClear() {
    if (state.busy) return;
    els.urlInput.value = '';
    state.result = null;
    state.error = '';
    els.errorBanner.hidden = true;
    els.partialBanner.hidden = true;
    els.clearBtn.hidden = true;
    updateStatus();
    renderResult();
    els.urlInput.focus();
  }

  els.langEnBtn.addEventListener('click', () => applyLanguage('en'));
  els.langIdBtn.addEventListener('click', () => applyLanguage('id'));
  els.analyzeForm.addEventListener('submit', handleAnalyze);
  els.clearBtn.addEventListener('click', handleClear);
  els.urlInput.addEventListener('input', () => {
    els.clearBtn.hidden = !els.urlInput.value.trim() && !state.result && !state.error;
  });

  let resizeTimer = null;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(updateMarquees, 150);
  });
  if (document.fonts) document.fonts.ready.then(updateMarquees);

  applyLanguage(state.lang);
})();
