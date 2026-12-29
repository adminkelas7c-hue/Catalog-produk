(() => {
  "use strict";
  // Harus sama dengan KEY pada script.js dashboard admin.
  const STORAGE_KEY = "central_support_tickets_v1";
  const form = document.getElementById("reportForm");
  const submitBtn = document.getElementById("submitBtn");
  const successPanel = document.getElementById("successPanel");
  const ticketNumber = document.getElementById("ticketNumber");
  document.getElementById("year").textContent = new Date().getFullYear();

  function readTickets() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (_) { return []; }
  }
  function makeId(tickets) {
    const d = new Date();
    const date = d.getFullYear() + String(d.getMonth()+1).padStart(2,"0") + String(d.getDate()).padStart(2,"0");
    let n = tickets.length + 1;
    let id;
    do { id = `TKT-${date}-${String(n++).padStart(3,"0")}`; }
    while (tickets.some(t => t.id === id));
    return id;
  }
  function localTime() { return new Date().toLocaleString("id-ID"); }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.url && !/^https?:\/\//i.test(data.url)) {
      alert("URL terkait harus diawali http:// atau https://"); return;
    }
    if (data.attachment && !/^https?:\/\//i.test(data.attachment)) {
      alert("Tautan lampiran harus diawali http:// atau https://"); return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Mengirim...";
    try {
      const tickets = readTickets();
      const id = makeId(tickets);
      const now = new Date().toISOString();
      const ticket = {
        id,
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        invoice: data.invoice.trim(),
        service: data.service,
        category: data.category,
        priority: data.priority,
        status: "Diterima",
        subject: data.subject.trim(),
        description: data.description.trim() + (data.attachment.trim() ? `\n\nTautan lampiran: ${data.attachment.trim()}` : ""),
        url: data.url.trim(),
        created: now,
        updates: [{ title: "Tiket diterima", body: "Laporan berhasil dibuat melalui formulir publik.", time: localTime() }],
        messages: []
      };
      tickets.unshift(ticket);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));

      ticketNumber.textContent = id;
      document.getElementById("storageNotice").textContent =
        "Catatan: formulir ini menggunakan penyimpanan browser (demo). Untuk memastikan laporan publik dari semua pengunjung masuk ke antrean admin, hubungkan formulir ke API/backend dan database.";
      form.classList.add("hidden");
      successPanel.classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error(error);
      alert("Laporan belum dapat disimpan di browser ini. Periksa ruang penyimpanan atau hubungi support melalui WhatsApp.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Kirim laporan →";
    }
  });

  document.getElementById("copyTicket").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(ticketNumber.textContent);
      document.getElementById("copyTicket").textContent = "Nomor tiket tersalin ✓";
    } catch (_) {
      alert("Nomor tiket: " + ticketNumber.textContent);
    }
  });
})();