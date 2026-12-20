(() => {
  const $ = selector => document.querySelector(selector);
  const theme = $('#theme');
  function setLight(light) {
    document.documentElement.classList.toggle('light', light);
    theme.title = light ? 'Chế độ tối' : 'Chế độ sáng';
    theme.setAttribute('aria-label', theme.title);
  }
  try { setLight(localStorage.getItem('orbit-light') === 'true'); } catch {}
  theme.addEventListener('click', () => {
    const light = !document.documentElement.classList.contains('light');
    setLight(light);
    try { localStorage.setItem('orbit-light', String(light)); } catch {}
  });

  const modal = $('dialog');
  const field = $('textarea');
  const notice = $('#notice');
  const url = new URL('./', location.href);
  const local = location.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const message = 'Đây là bản xem thử trên máy. Hãy đưa trang lên hosting HTTPS trước khi chia sẻ trên X.';
  let timer;
  function show(title, note, content, rows = 2) {
    $('#dialog-title').textContent = title;
    $('#note').textContent = note;
    field.value = content;
    field.rows = rows;
    if (!modal.open) modal.showModal();
    field.select();
  }
  async function copy(value, confirmation) {
    try {
      await navigator.clipboard.writeText(value);
      modal.close();
      clearTimeout(timer);
      notice.textContent = confirmation;
      timer = setTimeout(() => { notice.textContent = ''; }, 2300);
    } catch {
      if (!modal.open) show('Sao chép liên kết', '', value);
      $('#note').textContent = 'Chọn Sao chép trên thiết bị hoặc nhấn Ctrl+C (⌘C trên Mac).';
      field.select();
    }
  }
  $('#close').addEventListener('click', () => modal.close());
  $('#copy-dialog').addEventListener('click', () => copy(field.value, 'Đã sao chép'));
  const link = location.protocol === 'file:' ? location.href : url.href;
  $('#copy').addEventListener('click', () => copy(link, local ? 'Đã sao chép liên kết cục bộ' : 'Đã sao chép liên kết'));
  $('#embed').addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.src = new URL('player.html', url).href;
    iframe.title = document.title;
    iframe.setAttribute('style', 'width:100%;aspect-ratio:16/9;border:0;display:block');
    iframe.setAttribute('allow', 'fullscreen; picture-in-picture');
    show('Nhúng video', local ? 'Mã này dùng địa chỉ cục bộ. Mở trang đã triển khai để lấy mã nhúng công khai.' :
      'Dán mã HTML này vào trang của bạn. Video sẽ tự co giãn theo chiều rộng.', iframe.outerHTML, 6);
  });

  const share = $('#share');
  if (local) {
    share.removeAttribute('target');
    share.href = '#';
    share.addEventListener('click', e => {
      e.preventDefault();
      show('Chia sẻ trên X', message, link);
    });
  } else {
    const intent = new URL(share.href);
    intent.searchParams.set('url', url.href);
    intent.searchParams.set('text', document.title);
    share.href = intent.href;
  }
})();
