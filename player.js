(() => {
  const root = document.querySelector('.player');
  const find = selector => root.querySelector(selector);
  const video = find('video');
  const play = find('.play');
  const seek = find('.seek');
  const mute = find('.mute');
  const volume = find('.volume');
  const speed = find('.speed');
  const speeds = find('.speeds');
  const pip = find('.pip');
  const full = find('.full');
  const error = find('.error');
  const chapters = document.querySelectorAll('[data-start]');
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const label = (btn, name, key) => {
    btn.setAttribute('aria-label', name);
    btn.title = key ? name + ' (' + key + ')' : name;
  };

  let idleTimer;
  function wake() {
    root.classList.remove('idle');
    clearTimeout(idleTimer);
    if (video.paused) return;
    idleTimer = setTimeout(() => {
      if (speeds.hidden && !video.paused && !find('.controls').matches(':hover')
          && !find('.controls :focus-visible')) root.classList.add('idle');
    }, 2800);
  }
  function showError() {
    error.textContent = 'Không tải được video. Hãy kiểm tra kết nối rồi tải lại trang.';
    error.hidden = false;
  }
  async function start() {
    try {
      await video.play();
    } catch (e) {
      if (e.name === 'AbortError') return;
      if (video.error) return showError();
      // Leave playback to the browser when custom playback is unavailable.
      video.controls = true;
      find('.ui').hidden = true;
    }
  }
  function toggle() {
    if (video.paused) start();
    else video.pause();
  }
  function syncPlayback() {
    root.classList.toggle('playing', !video.paused);
    label(play, video.paused ? 'Phát' : 'Tạm dừng', 'K');
    find('.play use').setAttribute('href', video.paused ? '#play-icon' : '#pause-icon');
    wake();
  }
  function syncTime() {
    const { currentTime, duration } = video;
    if (!Number.isFinite(duration) || duration <= 0) return;
    seek.max = duration;
    seek.value = currentTime;
    seek.style.setProperty('--value', (100 * currentTime / duration) + '%');
    seek.setAttribute('aria-valuetext', clock(currentTime) + ' / ' + clock(duration));
    find('.elapsed').textContent = clock(currentTime);
    find('.duration').textContent = clock(duration);
    chapters.forEach((button, i) => {
      const end = chapters[i+1]?.dataset.start ?? Infinity;
      if (currentTime >= button.dataset.start && currentTime < end) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }
  function syncVolume() {
    const silent = video.muted || video.volume === 0;
    volume.value = silent ? 0 : video.volume;
    volume.style.setProperty('--value', (100 * volume.value) + '%');
    mute.classList.toggle('muted', silent);
    label(mute, silent ? 'Bật âm' : 'Tắt âm', 'M');
  }
  function toggleAudio() {
    if (video.volume === 0) {
      video.volume = 1;
      video.muted = false;
    } else video.muted = !video.muted;
  }

  for (const el of [play, find('.center')]) el.addEventListener('click', toggle);
  video.addEventListener('click', () => {
    if (!speeds.hidden || (root.classList.contains('idle') && matchMedia('(pointer: coarse)').matches)) wake();
    else if (!video.controls) toggle();
  });
  video.addEventListener('error', showError);
  video.addEventListener('play', syncPlayback);
  video.addEventListener('pause', syncPlayback);
  video.addEventListener('timeupdate', syncTime);
  video.addEventListener('durationchange', syncTime);
  video.addEventListener('volumechange', syncVolume);
  seek.addEventListener('input', () => { video.currentTime = Number(seek.value); syncTime(); });
  mute.addEventListener('click', toggleAudio);
  volume.addEventListener('input', () => {
    video.volume = Number(volume.value);
    video.muted = video.volume === 0;
  });

  function setMenu(open) {
    speeds.hidden = !open;
    speed.setAttribute('aria-expanded', String(open));
    wake();
  }
  for (const rate of [0.5, 1, 1.25, 1.5, 2]) {
    const option = document.createElement('button');
    option.textContent = rate + '×';
    option.setAttribute('aria-pressed', String(rate === 1));
    option.addEventListener('click', () => {
      video.playbackRate = rate;
      for (const btn of speeds.children) btn.setAttribute('aria-pressed', String(btn === option));
      setMenu(false);
      speed.focus({ preventScroll: true });
    });
    speeds.append(option);
  }
  speed.addEventListener('click', () => setMenu(speeds.hidden));
  document.addEventListener('click', e => {
    if (!speeds.hidden && !e.target.closest('.settings')) setMenu(false);
  });
  pip.hidden = !document.pictureInPictureEnabled || !video.requestPictureInPicture;
  pip.addEventListener('click', async () => {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await video.requestPictureInPicture();
    } catch { pip.hidden = true; }
  });
  full.hidden = !document.fullscreenEnabled && !video.webkitEnterFullscreen;
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await root.requestFullscreen();
      else video.webkitEnterFullscreen?.();
    } catch { full.hidden = true; }
  }
  full.addEventListener('click', fullscreen);
  document.addEventListener('fullscreenchange', () => {
    label(full, document.fullscreenElement ? 'Thoát toàn màn hình' : 'Toàn màn hình', 'F');
    find('.full path').setAttribute('d', document.fullscreenElement
      ? 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6'
      : 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6');
  });
  for (const button of chapters) button.addEventListener('click', () => {
    video.currentTime = Number(button.dataset.start);
    start();
    root.scrollIntoView({ block: 'nearest' });
  });

  root.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') wake(); });
  find('.controls').addEventListener('pointerleave', wake);
  root.addEventListener('focusin', wake);
  root.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if ((key === ' ' && e.target.closest('button')) || (e.target === volume && key.startsWith('arrow'))) return;
    if (key === 'k' || key === ' ') toggle();
    else if (key === 'm') toggleAudio();
    else if (key === 'f') fullscreen();
    else if (key === 'escape' && !speeds.hidden) { setMenu(false); speed.focus(); }
    else if (key === 'arrowright' || key === 'arrowleft') {
      if (video.duration) video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + (key === 'arrowright' ? 5 : -5)));
    } else return;
    e.preventDefault();
    wake();
  });

  syncTime();
  syncPlayback();
  syncVolume();
  if (video.error) showError();
  video.controls = false;
  find('.ui').hidden = false;
})();
