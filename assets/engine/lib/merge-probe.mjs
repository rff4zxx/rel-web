export const NOT_INSPECTED_WARNING = "FPS, codec, HDR, and method were not inspected directly from the media stream.";

/** Overlays values read from the real MP4 stream onto the provider metadata. */
export function mergeProbe(result, probe) {
  const v = result.video;
  const warnings = result.warnings.filter(
    (w) => w !== NOT_INSPECTED_WARNING && !(probe.videoBitrate && w.startsWith("Bitrate is an average"))
  );
  if (probe.hdrNote) warnings.push(probe.hdrNote);
  if (probe.durationUnknown) warnings.push("Header duration is marked unknown; duration was computed from frame count.");
  warnings.push("FPS, codec, HDR, and method were read directly from the TikTok-served video stream (Method tags may be stripped if TikTok re-encoded the file).");

  const metaFlags = {
    ...(result.metaFlags || {}),
    bitrateEstimated: probe.videoBitrate ? false : Boolean(result.metaFlags?.bitrateEstimated)
  };

  return {
    ...result,
    source: result.source.includes("Stream") ? result.source : `${result.source} + Stream`,
    video: {
      ...v,
      width: probe.width ?? v.width,
      height: probe.height ?? v.height,
      durationSeconds: probe.durationSeconds && probe.durationSeconds < 86400 ? probe.durationSeconds : v.durationSeconds,
      sizeBytes: probe.fileSize ?? v.sizeBytes,
      bitrate: probe.videoBitrate ?? v.bitrate,
      fps: probe.fps ?? v.fps,
      codec: probe.codec ?? v.codec,
      hdr: probe.hdr ?? v.hdr,
      isHdr: probe.isHdr ?? v.isHdr,
      encoder: probe.encoder ?? v.encoder,
      method: probe.method ?? v.method
    },
    metaFlags,
    warnings
  };
}
