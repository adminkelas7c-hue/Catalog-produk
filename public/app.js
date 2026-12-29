'use strict';
const $ = (s) => document.querySelector(s);
let saya, stream;

// Semua isi dari pengguna ditulis lewat textContent agar aman dari XSS.
const el = (tag, textContent = '', props = {}) => Object.assign(document.createElement(tag), { textContent, ...props });

async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
  return data;
}

const coba = (fn) => async (e) => {
  e?.preventDefault();
  $('#pesan').textContent = '';
  try { await fn(e); } catch (err) {
    if (err.status === 401 && saya) return location.reload();
    $('#pesan').textContent = err.message;
  }
};

async function muat() {
  const q = new URLSearchParams(new FormData($('#filter')));
  $('#unduh').href = '/api/report.csv?' + q;
  const rows = await api('/api/requests?' + q);

  $('#ringkasan').replaceChildren(...['total', ...saya.status].map((s) => {
    const box = el('div', '', { className: 'angka' });
    box.append(el('strong', s === 'total' ? rows.length : rows.filter((r) => r.status === s).length), el('span', s));
    return box;
  }));

  // Jangan menimpa baris yang sedang diedit admin saat ada update masuk.
  if ($('#data').contains(document.activeElement)) return;

  $('#data').replaceChildren(...rows.map((r) => {
    const tr = el('tr');
    const isi = el('td');
    isi.append(el('b', r.judul), el('small', r.kategori), el('p', r.deskripsi));
    const st = el('td');
    if (saya.role === 'admin') {
      const pilih = el('select');
      pilih.append(...saya.status.map((s) => el('option', s, { value: s, selected: s === r.status })));
      const catatan = el('input', '', { value: r.catatan, placeholder: 'Catatan', maxLength: 500 });
      const simpan = el('button', 'Simpan');
      simpan.onclick = coba(async () => {
        await api(`/api/requests/${r.id}`, 'PATCH', { status: pilih.value, catatan: catatan.value });
        simpan.blur();
        await muat();
      });
      st.append(pilih, catatan, simpan);
    } else {
      st.append(el('span', r.status, { className: 'status ' + r.status }), el('small', r.catatan));
    }
    tr.append(el('td', r.id), el('td', new Date(r.dibuat).toLocaleDateString('id-ID')), el('td', r.pemohon), isi, st);
    return tr;
  }));
}

async function mulai() {
  try { saya = await api('/api/me'); } catch { $('#auth').hidden = false; return; }
  $('#auth').hidden = true;
  $('#app').hidden = $('#akun').hidden = false;
  $('#nama').textContent = `${saya.nama} (${saya.role})`;
  $('#baru [name=kategori]').replaceChildren(...saya.kategori.map((k) => el('option', k)));
  $('#filter [name=status]').append(...saya.status.map((s) => el('option', s, { value: s })));
  stream = new EventSource('/api/events');
  stream.onopen = stream.onmessage = coba(muat);
  await muat();
}

for (const [form, url] of [['#masuk', '/api/login'], ['#daftar', '/api/register']]) {
  $(form).onsubmit = coba(async (e) => {
    await api(url, 'POST', Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    await mulai();
  });
}
$('#baru').onsubmit = coba(async (e) => {
  await api('/api/requests', 'POST', Object.fromEntries(new FormData(e.target)));
  e.target.reset();
  await muat();
});
$('#filter').onchange = coba(muat);
$('#filter').onsubmit = (e) => e.preventDefault();
$('#cetak').onclick = () => print();
$('#keluar').onclick = coba(async () => {
  stream?.close();
  await api('/api/logout', 'POST', {});
  location.reload();
});
mulai();
