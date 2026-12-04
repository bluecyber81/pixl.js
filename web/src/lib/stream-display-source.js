const fail = code => Object.assign(new Error(code), {code});

export function displayCaptureCapability({secureContext = globalThis.isSecureContext, mediaDevices = globalThis.navigator?.mediaDevices} = {}) {
  if (secureContext === false) return 'DISPLAY_INSECURE';
  return typeof mediaDevices?.getDisplayMedia === 'function' ? '' : 'DISPLAY_UNAVAILABLE';
}

function stopTracks(stream) {
  for (const track of stream?.getTracks?.() || []) {
    try { track.stop(); } catch (_) { /* Continue releasing the remaining owned tracks. */ }
  }
}

function waitForVideo(video, signal, {schedule, cancel, timeoutMs}) {
  return new Promise((resolve, reject) => {
    let settled = false, timer;
    const finish = error => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) cancel(timer);
      for (const event of ['loadeddata', 'canplay', 'resize']) video.removeEventListener(event, ready);
      video.removeEventListener('error', failed);
      signal.removeEventListener('abort', aborted);
      error ? reject(error) : resolve();
    };
    const ready = () => { if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) finish(); };
    const failed = () => finish(fail('DISPLAY_START_FAILED'));
    const aborted = () => finish(fail('DISPLAY_CANCELLED'));
    if (signal.aborted) { aborted(); return; }
    for (const event of ['loadeddata', 'canplay', 'resize']) video.addEventListener(event, ready);
    video.addEventListener('error', failed);
    signal.addEventListener('abort', aborted, {once: true});
    timer = schedule(() => finish(fail('DISPLAY_TIMEOUT')), timeoutMs);
    try {
      // Some engines resolve play before dimensions are available, others only
      // after loadeddata. Both paths share the same bounded cancellation gate.
      Promise.resolve(video.play()).then(ready, failed);
      ready();
    } catch (_) { failed(); }
  });
}

// One explicit selection owns one MediaStream. Cancelling a native picker does
// not always reject getDisplayMedia immediately: a late grant is still stopped.
// Nothing here remembers a source, repeats permission prompts, or starts BLE.
export function createDisplaySource({mediaDevices = globalThis.navigator?.mediaDevices,
  secureContext = globalThis.isSecureContext, onState = () => {}, onEnded = () => {},
  schedule = setTimeout, cancel = clearTimeout, timeoutMs = 15000} = {}) {
  let generation = 0, stream = null, video = null, controller = null, endedListener = null;
  let current = Object.freeze({phase: 'idle', label: '', surface: '', error: ''});
  const publish = state => { current = Object.freeze(state); onState(current); };
  const release = () => {
    controller?.abort(); controller = null;
    if (endedListener) for (const track of stream?.getVideoTracks?.() || []) track.removeEventListener('ended', endedListener);
    endedListener = null;
    stopTracks(stream);
    if (video && video.srcObject === stream) {
      try { video.pause(); } catch (_) {}
      video.srcObject = null;
    }
    video = null; stream = null;
  };
  const stop = (reason = 'stopped') => {
    ++generation;
    release();
    publish({phase: reason === 'ended' ? 'ended' : 'stopped', label: '', surface: '', error: ''});
  };
  return {
    get state() { return current; },
    stop,
    async start(target) {
      const unavailable = displayCaptureCapability({mediaDevices, secureContext});
      if (unavailable) throw fail(unavailable);
      if (!target || typeof target.play !== 'function') throw fail('DISPLAY_START_FAILED');
      ++generation; release();
      const operation = generation;
      publish({phase: 'requesting', label: '', surface: '', error: ''});
      let selected;
      try {
        // This call stays before the first await so the button's activation is
        // preserved. The browser always presents its own source picker.
        selected = await mediaDevices.getDisplayMedia({video: {frameRate: {ideal: 15, max: 30}}, audio: false});
        if (operation !== generation) { stopTracks(selected); throw fail('DISPLAY_CANCELLED'); }
        stream = selected;
        const track = stream?.getVideoTracks?.().find(item => item.readyState === 'live');
        if (!track) throw fail('DISPLAY_NO_VIDEO');
        video = target;
        controller = new AbortController();
        endedListener = () => { if (operation === generation) { stop('ended'); onEnded(); } };
        for (const item of stream.getVideoTracks()) item.addEventListener('ended', endedListener);
        video.muted = true; video.playsInline = true; video.srcObject = stream;
        await waitForVideo(video, controller.signal, {schedule, cancel, timeoutMs});
        if (operation !== generation) throw fail('DISPLAY_CANCELLED');
        const label = String(track.label || '').replace(/[\x00-\x1f\x7f]/g, '').slice(0, 160);
        const reportedSurface = track.getSettings?.().displaySurface;
        const surface = ['browser', 'window', 'monitor'].includes(reportedSurface) ? reportedSurface : '';
        publish({phase: 'live', label, surface, error: ''});
        return {source: video, stream, label, surface};
      } catch (error) {
        if (operation !== generation) throw fail('DISPLAY_CANCELLED');
        release();
        const code = typeof error?.code === 'string' && error.code.startsWith('DISPLAY_') ? error.code :
          error?.name === 'NotAllowedError' ? 'DISPLAY_DENIED' : error?.name === 'AbortError' ? 'DISPLAY_CANCELLED' : 'DISPLAY_START_FAILED';
        publish({phase: code === 'DISPLAY_CANCELLED' || code === 'DISPLAY_DENIED' ? 'stopped' : 'error', label: '', surface: '', error: code});
        throw fail(code);
      }
    },
  };
}
