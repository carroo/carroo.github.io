// Bot Field Toggle Logic
document.addEventListener("DOMContentLoaded", function () {
  const botStart = document.getElementById("bot_start");
  const botInput = document.getElementById("bot_input");
  const botSend = document.getElementById("bot_send");
  const botCancel = document.getElementById("bot_cancel");
  const chatContainer = document.getElementById("chat_container");

  // Show input, send, and cancel when start button is clicked
  botStart.addEventListener("click", function () {
    // Fade out and scale down start button
    botStart.classList.remove("opacity-100", "scale-100");
    botStart.classList.add("opacity-0", "scale-0");

    // Wait for animation, then hide start button
    setTimeout(() => {
      botStart.classList.add("hidden");
    }, 300);

    // Show input, send, and cancel buttons with animation
    botInput.classList.remove("hidden");
    botInput.classList.add("flex");
    botSend.classList.remove("hidden");
    botSend.classList.add("flex");
    botCancel.classList.remove("hidden");
    botCancel.classList.add("flex");

    // Trigger animation after a small delay
    setTimeout(() => {
      botInput.classList.remove("opacity-0", "scale-0");
      botInput.classList.add("opacity-100", "scale-100");
      botSend.classList.remove("opacity-0", "scale-0");
      botSend.classList.add("opacity-100", "scale-100");
      botCancel.classList.remove("opacity-0", "scale-0");
      botCancel.classList.add("opacity-100", "scale-100");
    }, 50);

    // Focus on input after animation
    setTimeout(() => {
      botInput.focus();
    }, 350);
  });

  // Hide input, send, and cancel when cancel button is clicked
  botCancel.addEventListener("click", function () {
    // Fade out and scale down input, send, and cancel buttons
    botInput.classList.remove("opacity-100", "scale-100");
    botInput.classList.add("opacity-0", "scale-0");
    botSend.classList.remove("opacity-100", "scale-100");
    botSend.classList.add("opacity-0", "scale-0");
    botCancel.classList.remove("opacity-100", "scale-100");
    botCancel.classList.add("opacity-0", "scale-0");

    // Wait for animation, then hide buttons
    setTimeout(() => {
      botInput.classList.add("hidden");
      botInput.classList.remove("flex");
      botSend.classList.add("hidden");
      botSend.classList.remove("flex");
      botCancel.classList.add("hidden");
      botCancel.classList.remove("flex");

      // Show start button
      botStart.classList.remove("hidden");

      // Trigger show animation
      setTimeout(() => {
        botStart.classList.remove("opacity-0", "scale-0");
        botStart.classList.add("opacity-100", "scale-100");
      }, 50);
    }, 300);

    // Clear input
    botInput.value = "";
  });

  // Send button functionality (you can add your logic here)
  botSend.addEventListener("click", function () {
    const message = botInput.value.trim();
    if (message) {
      console.log("Message sent:", message);

      // Add user message to chat (left side)
      addUserMessage(message);

      // Clear input after sending
      botInput.value = "";
      botInput.focus();

      // Fetch API and add bot response
      fetchBotResponse(message);
    }
  });

  // Allow Enter key to send message
  botInput.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      botSend.click();
    }
  });

  const CHAT_URL = "https://carroo.my.id/ai/main.php";
  const WHATSAPP_URL = "https://wa.me/62895397073311?text=";
  // Riwayat percakapan, disimpan per tab (sessionStorage) supaya AI tetap ingat setelah
  // pindah halaman lewat openLink. Server tidak menyimpan apa pun.
  const HISTORY_KEY = "ai-chat-history";
  const chatHistory = loadHistory();

  function loadHistory() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (e) {
      return [];
    }
  }

  function remember(question, answer) {
    chatHistory.push(
      { role: "user", content: question },
      { role: "assistant", content: answer },
    );
    chatHistory.splice(0, chatHistory.length - 8); // the server only reads the last 8 anyway
    try {
      sessionStorage.setItem(HISTORY_KEY, JSON.stringify(chatHistory));
    } catch (e) {
      // storage penuh / diblokir: riwayat tetap jalan selama halaman ini terbuka
    }
  }

  // Shown under the answer while the model calls a tool, so the visitor sees the agent work.
  const TOOL_LABELS = {
    goTo: "🧭 Membuka bagian halaman...",
    showProject: "📂 Membuka proyek...",
    draftContact: "✍️ Menyusun pesan WhatsApp...",
    setTheme: "🎨 Mengganti tema...",
    startGame: "🎮 Menyiapkan game...",
    getHTML: "🔍 Membaca halaman...",
    setOuterHTML: "🛠 Mengubah halaman...",
    setAttr: "🛠 Mengubah halaman...",
    undoHTML: "↩️ Membatalkan perubahan...",
    fillForm: "📝 Mengisi form...",
    openLink: "🔗 Membuka link...",
  };

  // One chat bubble. Text goes in through textContent, never innerHTML, so neither the
  // visitor nor the model can inject markup; pre-line keeps the model's line breaks.
  function addBubble(side, text) {
    const messageEl = document.createElement("div");
    messageEl.className =
      "flex w-full opacity-0 transition-all duration-300 " +
      (side === "user" ? "justify-start" : "justify-end");
    const bubble = document.createElement("div");
    bubble.className =
      "bg-primary text-white px-4 py-2 rounded-lg shadow-lg font-secondary text-sm max-w-xs";
    bubble.style.whiteSpace = "pre-line";
    const body = document.createElement("div");
    const status = document.createElement("div");
    status.style.opacity = ".75";
    bubble.append(body, status);
    messageEl.appendChild(bubble);
    chatContainer.appendChild(messageEl);
    setTimeout(() => {
      messageEl.style.opacity = "1";
    }, 50);

    const set = (t) => {
      body.textContent = t;
      chatContainer.scrollTop = chatContainer.scrollHeight;
    };
    set(text);

    return {
      set,
      status(label) {
        if (label) status.textContent = label;
      },
      // Final text plus optional extras (draft: WhatsApp link text, suggestions: chips),
      // then fade out once there was time to read it.
      finish(t, extra = {}) {
        status.textContent = "";
        set(t);
        const extras = [];
        if (typeof extra.draft === "string" && extra.draft.trim()) {
          const link = document.createElement("a");
          link.href = WHATSAPP_URL + encodeURIComponent(extra.draft);
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = "💬 Send this on WhatsApp";
          link.style.fontWeight = "700";
          extras.push(link);
        }
        // openLink: tombol link (link ke situs lain hanya bisa dibuka lewat klik pengunjung)
        const url = extra.link ? linkUrl(extra.link) : null;
        if (url) {
          const sameSite = url.origin === location.origin;
          const button = document.createElement("a");
          button.href = url.href;
          if (!sameSite) {
            button.target = "_blank";
            button.rel = "noopener";
          }
          button.textContent = "🔗 Buka " + (sameSite ? url.pathname + url.hash : url.host);
          button.style.fontWeight = "700";
          extras.push(button);
        }
        (Array.isArray(extra.suggestions) ? extra.suggestions : []).forEach(
          (question) => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.textContent = String(question);
            chip.style.opacity = ".85";
            chip.onclick = () => {
              botInput.value = chip.textContent;
              botSend.click();
            };
            extras.push(chip);
          },
        );
        extras.forEach((el) => {
          el.style.display = "block";
          el.style.marginTop = ".4rem";
          el.style.textAlign = "left";
          el.style.textDecoration = "underline";
          bubble.appendChild(el);
        });
        chatContainer.scrollTop = chatContainer.scrollHeight;
        // something to click: 30 s; otherwise long answers get time to be read
        const stay = extras.length
          ? 30000
          : Math.max(7000, String(t).length * 60);
        setTimeout(() => {
          messageEl.style.opacity = "0";
          setTimeout(() => messageEl.remove(), 300);
        }, stay);
      },
    };
  }

  function addUserMessage(text) {
    addBubble("user", text).finish(text);
  }

  function addBotMessage(text, extra) {
    addBubble("bot", text).finish(text, extra);
  }

  // What the assistant may do on the page. Only these names ever run, and window.site
  // (js/app.js) checks every argument against the real page before acting.
  // Perubahan konten: model minta HTML dulu (needHTML), lalu membalas setOuterHTML
  // {selector, html} atau setAttr {selector, name, value}. Semua hanya di browser — tidak ada yang ditulis ke server.
  const undoStack = []; // tiap entri = fungsi yang mengembalikan keadaan sebelumnya

  function findOne(selector) {
    let nodes = [];
    try {
      nodes = document.body.querySelectorAll(String(selector || ""));
    } catch (e) {
      return null;
    }
    if (nodes.length !== 1) return null; // hanya selector yang tepat satu elemen
    const el = nodes[0];
    if (el === document.body || el === document.documentElement) return null;
    if (el.closest("#bot_field")) return null; // jangan sentuh widget chat itu sendiri
    return el;
  }

  // Browsers drop tabs/newlines inside a URL scheme ("java\tscript:"), so compare without them.
  const isScriptUrl = (v) =>
    /^(javascript|vbscript):/i.test(String(v).replace(/[\u0000- ]/g, ""));

  // Parsed in an inert <template> (nothing loads or runs there), then cleaned node by node:
  // no <script>, no on* handler, no srcdoc, no javascript: URL. A regex on the raw markup is
  // easy to slip past (<svg/onload=…>); the parsed DOM is not.
  function sanitizedFragment(html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = String(html);
    tpl.content.querySelectorAll("script").forEach((n) => n.remove());
    tpl.content.querySelectorAll("*").forEach((el) => {
      Array.from(el.attributes).forEach((a) => {
        if (
          /^on/i.test(a.name) ||
          a.name.toLowerCase() === "srcdoc" ||
          isScriptUrl(a.value)
        ) {
          el.removeAttribute(a.name);
        }
      });
    });
    return tpl.content;
  }

  // Ganti elemen itu sendiri (outerHTML). html kosong = hapus elemennya.
  function applySetOuterHTML(selector, html) {
    const el = findOne(selector);
    if (!el || !el.parentNode)
      return 'Elemen "' + selector + '" tidak bisa diganti.';
    const marker = document.createComment("undo");
    el.before(marker);
    const fragment = sanitizedFragment(html);
    const added = Array.from(fragment.childNodes);
    el.replaceWith(fragment);
    undoStack.push(() => {
      added.forEach((n) => n.remove());
      marker.replaceWith(el);
    });
    return "";
  }

  // Atribut apa pun boleh diubah (src, href, class, style, width, id, data-* …),
  // kecuali handler event (onclick=…) yang akan menjalankan kode.
  function applySetAttr(selector, name, value) {
    const el = findOne(selector);
    if (!el) return 'Elemen "' + selector + '" tidak ditemukan di halaman.';
    const attr = String(name || "")
      .trim()
      .toLowerCase();
    if (
      !/^[a-z][a-z0-9:-]*$/.test(attr) ||
      /^on/.test(attr) ||
      attr === "srcdoc"
    ) {
      return 'Atribut "' + name + '" tidak diizinkan.';
    }
    const val = String(value == null ? "" : value);
    if (isScriptUrl(val)) return "URL itu tidak diizinkan.";

    const before = el.getAttribute(attr);
    undoStack.push(() => {
      if (before === null) el.removeAttribute(attr);
      else el.setAttribute(attr, before);
    });
    el.setAttribute(attr, val);
    return "";
  }

  function undoHTML() {
    const fn = undoStack.pop();
    if (!fn) return "Tidak ada perubahan yang bisa dibatalkan.";
    fn();
    return "";
  }

  // Isi form dengan data dari pengunjung. Tidak pernah menekan kirim; undo mengembalikan isi lama.
  function fillForm(selector, values) {
    const form = findOne(selector);
    if (!form) return 'Form "' + selector + '" tidak ditemukan di halaman.';
    const fields = Array.from(form.querySelectorAll("input, textarea, select")).filter(
      (f) => !/^(password|file|hidden|submit|button|reset|image)$/i.test(f.type),
    );
    const snapshot = fields.map((f) => [f, f.value, f.checked]);

    let filled = 0;
    Object.keys(values || {}).forEach((key) => {
      const value = String(values[key]);
      const field = fields.find(
        (f) => (f.name === key || f.id === key) && (f.type !== "radio" || f.value === value),
      );
      if (field) {
        setFieldValue(field, value);
        filled++;
      }
    });
    if (!filled) return "Tidak ada kolom yang cocok di form itu.";

    undoStack.push(() =>
      snapshot.forEach(([f, value, checked]) => {
        if (f.type === "checkbox" || f.type === "radio") f.checked = checked;
        else setFieldValue(f, value);
      }),
    );
    form.scrollIntoView({ behavior: "smooth", block: "center" });
    return "";
  }

  // Pakai setter bawaan browser + event input/change, supaya form React/Vue ikut membaca nilainya.
  function setFieldValue(field, value) {
    if (field.type === "checkbox") field.checked = /^(true|yes|ya|1|on)$/i.test(value);
    else if (field.type === "radio") field.checked = true;
    else {
      const native = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value");
      if (native && native.set) native.set.call(field, value);
      else field.value = value;
    }
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // Alamat link yang aman dibuka (http/https saja), relatif terhadap halaman ini. Null kalau tidak.
  function linkUrl(href) {
    try {
      const url = new URL(String(href), location.href);
      return /^https?:$/.test(url.protocol) ? url : null;
    } catch (e) {
      return null;
    }
  }

  // Link di situs ini dibuka langsung (jeda sebentar supaya jawabannya sempat terbaca).
  // Link ke situs lain cukup jadi tombol di gelembung: browser memblokir window.open yang
  // tidak berasal dari klik pengunjung.
  function openLink(href) {
    const url = linkUrl(href);
    if (!url) return 'Link "' + href + '" tidak bisa dibuka.';
    if (url.origin === location.origin) setTimeout(() => location.assign(url.href), 1500);
    return "";
  }

  const ACTIONS = {
    goTo: (args) => window.site.go(args.section),
    showProject: (args) => window.site.project(args.title),
    setTheme: (args) => window.site.theme(args.mode),
    startGame: () => window.site.game(),
    setOuterHTML: (args) => applySetOuterHTML(args.selector, args.html),
    setAttr: (args) => applySetAttr(args.selector, args.name, args.value),
    undoHTML: () => undoHTML(),
    fillForm: (args) => fillForm(args.selector, args.values),
    openLink: (args) => openLink(args.href),
  };

  // Runs a whitelisted action; returns a problem to tell the visitor, or ''.
  function runAction(action) {
    const name = action && action.name;
    if (!Object.prototype.hasOwnProperty.call(ACTIONS, name)) return "";
    try {
      return ACTIONS[name](action.args || {}) || "";
    } catch (e) {
      console.error("Chat action failed:", e); // a broken action must not spoil a good answer
      return "";
    }
  }

  // One streamed request to ai/main.php. Text pieces land in `msg` as they arrive,
  // tool calls show as a status line; resolves with the final {message, action, suggestions}.
  async function streamChat(fields, msg) {
    const form = new FormData();
    Object.keys(fields).forEach((k) => form.append(k, fields[k]));
    const response = await fetch(CHAT_URL, { method: "POST", body: form });
    if (!response.body) throw new Error("no response body");

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "",
      text = "",
      final = null;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let end;
      while ((end = buffer.indexOf("\n\n")) >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (!line.startsWith("data: ")) continue;
        const event = JSON.parse(line.slice(6));
        if ("delta" in event) msg.set((text += event.delta));
        else if ("tool" in event) msg.status(TOOL_LABELS[event.tool]);
        else final = event;
      }
    }
    if (!final || !final.success) {
      throw Object.assign(new Error("chat failed"), {
        visitor: final && final.message,
      });
    }
    return final;
  }

  async function fetchBotResponse(message) {
    const msg = addBubble("bot", "🤖 Thinking...");
    let data;
    try {
      data = await streamChat(
        { message, history: JSON.stringify(chatHistory) },
        msg,
      );
    } catch (e) {
      console.error("Carroo API Error:", e);
      msg.finish(
        e.visitor ||
          "Maaf, koneksinya sedang bermasalah. Coba lagi sebentar lagi ya.",
      );
      return;
    }
    const action = data.action || {};
    msg.finish(data.message, {
      draft: action.name === "draftContact" ? (action.args || {}).text : "",
      suggestions: data.suggestions,
    });
    runAction(action);

    // Aksi yang butuh halaman: yang diingat adalah hasilnya, bukan "Sebentar, aku lihat dulu…".
    let reply = data.message;
    if (action.name === "needHTML") reply = (await editPage(message)) || reply;
    remember(message, reply);
  }

  // HTML untuk AI: <body> tanpa widget chat dan tanpa script/style (tidak berguna, hanya memperbesar).
  function pageHtml() {
    const copy = document.body.cloneNode(true);
    copy.querySelectorAll("#bot_field, script, style, noscript, template").forEach((n) => n.remove());
    return copy.outerHTML.slice(0, 200000);
  }

  // Permintaan kedua (mode=edit): kirim HTML halaman (dan riwayat, supaya "yang tadi" tetap
  // nyambung), lalu jalankan aksi yang dikembalikan: ubah elemen, isi form, atau buka link.
  // Mengembalikan jawaban model, atau '' kalau gagal.
  async function editPage(message) {
    const msg = addBubble("bot", "🔍 Membaca halaman...");
    try {
      const edit = await streamChat(
        { message, history: JSON.stringify(chatHistory), mode: "edit", html: pageHtml() },
        msg,
      );
      const action = edit.action || {};
      msg.finish(edit.message, {
        suggestions: edit.suggestions,
        link: action.name === "openLink" ? (action.args || {}).href : "",
      });
      const problem = runAction(action);
      if (problem) addBotMessage(problem);
      return edit.message;
    } catch (e) {
      console.error("Edit failed:", e);
      msg.finish(e.visitor || "Maaf, aku gagal menjalankannya. Coba lagi ya.");
      return "";
    }
  }
});
