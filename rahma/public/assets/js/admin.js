// Small improvements for the control panel. All forms also work without this file, except the text tools.
const side = document.querySelector('.side'), toggle = document.querySelector('.side-toggle');
toggle?.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(side.classList.toggle('is-open'))));

let dirty = false, sending = false;
for (const f of document.querySelectorAll('[data-dirty]')) f.addEventListener('input', () => { dirty = true; });
addEventListener('beforeunload', (e) => { if (dirty && !sending) e.preventDefault(); });

document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.dataset.confirm && !confirm(f.dataset.confirm)) { e.preventDefault(); return; }
  if (f.hasAttribute('data-dirty')) sending = true;
  if (f.hasAttribute('data-upload') && [...f.querySelectorAll('input[type=file]')].some((i) => i.files.length)) upload(e, f);
});

/** Shows the upload progress. The server answers with the page to show. */
function upload(e, f) {
  e.preventDefault();
  const data = new FormData(f), xhr = new XMLHttpRequest(), button = f.querySelector('.btn'), bar = document.createElement('div');
  bar.className = 'progress'; bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'تقدم الرفع');
  bar.append(document.createElement('i')); button.after(bar); button.disabled = true;
  sending = true;
  xhr.upload.onprogress = (p) => { const v = Math.round((p.loaded / p.total) * 100); bar.firstChild.style.width = `${v}%`; bar.setAttribute('aria-valuenow', v); };
  const failed = (msg) => { bar.remove(); button.disabled = false; sending = false; alert(msg); };
  xhr.onerror = () => failed('انقطع الاتصال. حاول مرة ثانية.');
  xhr.onload = () => {
    if (xhr.status < 400) { location.assign(xhr.responseURL); return; }
    const doc = new DOMParser().parseFromString(xhr.responseText, 'text/html');
    failed(doc.querySelector('main p')?.textContent || 'ما اكتمل الرفع.');
  };
  xhr.open('POST', f.action); xhr.setRequestHeader('X-Upload', '1'); xhr.send(data);
}

for (const bar of document.querySelectorAll('[data-editor]')) {
  bar.hidden = false;
  const area = document.getElementById(bar.dataset.editor);
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const [s, n] = [area.selectionStart, area.selectionEnd], picked = area.value.slice(s, n);
    const { wrap, line, insert } = b.dataset;
    const out = wrap ? wrap + (picked || 'نص') + wrap : line ? (picked || 'نص').replace(/^/gm, line) : insert;
    area.setRangeText(out, s, n, 'select'); area.focus(); area.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

// Message preview
for (const f of document.querySelectorAll('[data-preview]')) {
  const show = () => { document.querySelector(`[data-show="${f.dataset.preview}"]`).textContent = f.value; };
  f.addEventListener('input', show); show();
}
