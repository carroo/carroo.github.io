// Carroo AI — panel percakapan dengan mode suara (bicara + jawaban dibacakan).
//
// Satu sesi = daftar pesan di layar (tidak hilang setelah beberapa detik, seperti
// ChatGPT/Claude). Riwayat percakapan ikut dikirim ke public/chat.php supaya model
// paham konteks lanjutan ("terus?", "yang tadi maksudnya apa?").
//
// Suara jawaban datang dari public/tts.php (model TTS OpenRouter, voice pria Indonesia);
// kalau endpoint gagal, dipakai voice Indonesia bawaan perangkat (speechSynthesis).
// Safari iOS hanya mengizinkan audio.play() yang sinkron dengan gesture: satu elemen
// audio dipakai ulang dan di-"unlock" (silent WAV) di dalam tap user.
document.addEventListener('DOMContentLoaded', function () {
    const field = document.getElementById('bot_field');
    const panel = document.getElementById('bot_panel');
    const launcher = document.getElementById('bot_start');
    const choiceWrap = document.getElementById('bot_choice');
    const choiceChat = document.getElementById('bot_choice_chat');
    const choiceAudio = document.getElementById('bot_choice_audio');
    const orb = document.getElementById('bot_orb');
    const orbBtn = document.getElementById('bot_orb_btn');
    const orbStatus = document.getElementById('bot_orb_status');
    const orbClose = document.getElementById('bot_orb_close');
    const closeBtn = document.getElementById('bot_close');
    const input = document.getElementById('bot_input');
    const sendBtn = document.getElementById('bot_send');
    const micBtn = document.getElementById('bot_mic');
    const chat = document.getElementById('chat_container');
    const statusEl = document.getElementById('ai_status');

    if (!panel || !launcher || !chat) return;   // markup lama / halaman lain

    const CHAT_URL = 'https://carroo.my.id/public/chat.php';
    const TTS_URL = 'https://carroo.my.id/public/tts.php';
    const WHATSAPP_URL = 'https://wa.me/62895397073311?text=';
    const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    const MAX_TURNS = 8;             // riwayat yang dikirim ulang ke server
    const MAX_INPUT = 500;

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const canSpeak = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';

    const history = [];              // [{role:'user'|'assistant', content}]
    let lastBotText = '';
    let voiceMode = false;           // sesi suara: dengar -> jawab -> bacakan -> dengar lagi
    let busy = false;
    let recog = null;
    let listening = false;
    let ttsPlayer = null;
    let idVoice = null;

    // ---------------------------------------------------------------- tampilan
    function setStatus(text, live) {
        if (statusEl) {
            statusEl.textContent = text;
            statusEl.classList.toggle('live', !!live);
        }
        if (orbStatus) orbStatus.textContent = text;
    }

    function setMode(mode) {          // 'idle' | 'listening' | 'speaking' | 'thinking'
        if (!orb) return;
        orb.classList.toggle('listening', mode === 'listening');
        orb.classList.toggle('speaking', mode === 'speaking');
        orb.classList.toggle('thinking', mode === 'thinking');
    }

    function scrollDown() {
        chat.scrollTop = chat.scrollHeight;
    }

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function asHtml(text) {
        return escapeHtml(text)
            .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
            .replace(/\n/g, '<br>');
    }

    function addUserMessage(text) {
        const row = document.createElement('div');
        row.className = 'ai-msg user';
        const bubble = document.createElement('div');
        bubble.className = 'ai-bubble';
        bubble.innerHTML = asHtml(text);
        row.appendChild(bubble);
        chat.appendChild(row);
        scrollDown();
    }

    function addBotMessage(text, extra) {
        extra = extra || {};
        lastBotText = typeof text === 'string' ? text : '';
        const row = document.createElement('div');
        row.className = 'ai-msg bot';
        const bubble = document.createElement('div');
        bubble.className = 'ai-bubble';
        bubble.innerHTML = asHtml(text);
        row.appendChild(bubble);

        if (typeof extra.draft === 'string' && extra.draft.trim()) {
            const link = document.createElement('a');
            link.href = WHATSAPP_URL + encodeURIComponent(extra.draft);
            link.target = '_blank';
            link.rel = 'noopener';
            link.textContent = '💬 Kirim lewat WhatsApp';
            bubble.appendChild(document.createElement('br'));
            bubble.appendChild(link);
        }
        const suggestions = Array.isArray(extra.suggestions) ? extra.suggestions : [];
        if (suggestions.length) {
            const row = document.createElement('div');
            row.className = 'ai-suggs';
            suggestions.forEach(function (question) {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'ai-sugg';
                chip.textContent = String(question);
                chip.addEventListener('click', function () {
                    input.value = chip.textContent;
                    sendMessage();
                });
                row.appendChild(chip);
            });
            bubble.appendChild(row);
        }

        chat.appendChild(row);
        scrollDown();
        return row;
    }

    function addTyping() {
        const row = document.createElement('div');
        row.className = 'ai-msg bot';
        row.dataset.typing = '1';
        const bubble = document.createElement('div');
        bubble.className = 'ai-bubble';
        bubble.innerHTML = '<span class="ai-typing"><span></span><span></span><span></span></span>';
        row.appendChild(bubble);
        chat.appendChild(row);
        scrollDown();
        return row;
    }

    // ---------------------------------------------------------------- suara
    function player() {
        if (!ttsPlayer) {
            ttsPlayer = new Audio();
            ttsPlayer.preload = 'auto';
            ttsPlayer.addEventListener('ended', function () {
                setTtsIdle();
                if (voiceMode) listen();      // tangan bebas: selesai bicara, dengar lagi
            });
        }
        return ttsPlayer;
    }

    function unlockAudio() {
        const a = player();
        if (a.dataset.unlocked === '1') return;
        try {
            a.src = SILENT_WAV;
            const p = a.play();
            if (p && p.catch) p.catch(function () {});
            a.dataset.unlocked = '1';
        } catch (e) { /* biarkan */ }
    }

    function pickVoice() {
        if (!canSpeak) return null;
        const voices = window.speechSynthesis.getVoices() || [];
        idVoice = voices.find(function (v) { return /^id[-_]?/i.test(v.lang) && v.localService; }) ||
                  voices.find(function (v) { return /^id[-_]?/i.test(v.lang); }) || idVoice;
        return idVoice;
    }
    if (canSpeak) {
        pickVoice();
        window.speechSynthesis.addEventListener('voiceschanged', pickVoice);
    }

    function speakableText(text) {
        return String(text)
            .replace(/https?:\/\/\S+/g, '')
            .replace(/[*_`~#>|]/g, '')
            .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function setTtsIdle() {
        if (voiceMode) {
            setStatus(listening ? 'Mendengarkan…' : 'Tekan untuk bicara lagi', listening);
            setMode(listening ? 'listening' : 'idle');
        }
        else if (!busy) { setStatus('Siap membantu', false); setMode('idle'); }
    }

    function stopSpeaking() {
        if (ttsPlayer) { try { ttsPlayer.pause(); } catch (e) { /* ignore */ } }
        if (canSpeak) window.speechSynthesis.cancel();
    }

    function speakOnDevice(clean) {
        if (!canSpeak) return;
        window.speechSynthesis.cancel();
        const voice = pickVoice();
        const u = new window.SpeechSynthesisUtterance(clean);
        u.lang = 'id-ID';
        if (voice) u.voice = voice;
        u.rate = 0.98;
        u.pitch = 1;
        u.onend = function () {
            setTtsIdle();
            if (voiceMode) listen();
        };
        u.onerror = function () { setTtsIdle(); };
        window.speechSynthesis.speak(u);
    }

    function speak(text) {
        const clean = speakableText(text);
        if (!clean) return;
        setStatus('Berbicara…', true);
        setMode('speaking');
        const a = player();
        try { a.pause(); } catch (e) { /* ignore */ }
        a.src = TTS_URL + '?text=' + encodeURIComponent(clean.slice(0, 480));
        a.onerror = function () { speakOnDevice(clean); };
        const started = a.play();
        if (started && typeof started.catch === 'function') {
            started.catch(function (e) {
                console.warn('TTS server tidak bisa diputar:', e && e.name);
                speakOnDevice(clean);
            });
        }
    }

    // ---------------------------------------------------------------- mikrofon
    function setMic(on) {
        listening = on;
        if (micBtn) {
            micBtn.classList.toggle('listening', on);
            micBtn.setAttribute('aria-label', on ? 'Berhenti bicara' : 'Bicara ke asisten');
        }
        if (on) { setStatus('Mendengarkan…', true); setMode('listening'); }
    }

    function listen() {
        if (!SR || busy) return;
        stopSpeaking();
        try { recog = new SR(); } catch (e) { console.warn('Mikrofon tidak bisa dimulai:', e); return; }
        recog.lang = 'id-ID';
        recog.interimResults = false;
        recog.continuous = false;
        recog.maxAlternatives = 1;
        recog.onresult = function (ev) {
            const said = String(ev.results[0][0].transcript || '').trim();
            if (said) {
                input.value = said;
                sendMessage();
            }
        };
        recog.onerror = function (ev) {
            const err = ev && ev.error;
            console.warn('Mikrofon:', err);
            setMic(false);
            if (err === 'not-allowed' || err === 'service-not-allowed') {
                voiceMode = false;
                if (orb && !orb.hidden) {
                    setStatus('Izin mikrofon ditolak — tekan ✕', false);
                } else {
                    addBotMessage('Izin mikrofonnya ditolak. Aktifkan mikrofon untuk situs ini di pengaturan Safari, lalu tekan 🎤 lagi.');
                    setStatus('Mikrofon diblokir', false);
                }
            } else if (err === 'no-speech') {
                setStatus(voiceMode ? 'Tidak ada suara — tekan 🎤' : 'Siap membantu', false);
            } else {
                setStatus(voiceMode ? 'Tekan 🎤 untuk bicara' : 'Siap membantu', false);
            }
        };
        recog.onend = function () { setMic(false); };
        setMic(true);
        try { recog.start(); } catch (e) { setMic(false); }
    }

    function stopListening() {
        try { if (recog) recog.stop(); } catch (e) { /* ignore */ }
        setMic(false);
    }

    // ---------------------------------------------------------------- API
    const ACTIONS = {
        goTo: function (args) { window.site && window.site.go(args.section); },
        showProject: function (args) { window.site && window.site.project(args.title); },
        setTheme: function (args) { window.site && window.site.theme(args.mode); },
        startGame: function () { window.site && window.site.game(); },
    };

    async function askCarroo(message) {
        const form = new FormData();
        form.append('message', message);
        if (history.length) form.append('history', JSON.stringify(history.slice(-MAX_TURNS)));
        const res = await fetch(CHAT_URL, { method: 'POST', body: form });
        if (!res.ok) throw new Error('API request failed');
        const data = await res.json();
        if (!data.success) throw new Error(data.message || 'Failed to get response');
        return data;
    }

    async function sendMessage() {
        const message = String(input.value || '').trim().slice(0, MAX_INPUT);
        if (!message || busy) return;
        busy = true;
        input.value = '';
        addUserMessage(message);
        history.push({ role: 'user', content: message });
        const typing = addTyping();
        setStatus('Mencari jawaban…', true);
        setMode('thinking');

        try {
            const data = await askCarroo(message);
            const action = data.action || {};
            const args = action.args || {};
            typing.remove();
            addBotMessage(data.message, {
                draft: action.name === 'draftContact' ? args.text : '',
                suggestions: data.suggestions,
            });
            history.push({ role: 'assistant', content: data.message });
            if (voiceMode) speak(data.message);
            else setStatus('Siap membantu', false);
            try {
                if (Object.prototype.hasOwnProperty.call(ACTIONS, action.name)) ACTIONS[action.name](args);
            } catch (e) { console.warn('Aksi halaman gagal:', e); }
        } catch (err) {
            typing.remove();
            const msg = (err && err.message && err.message !== 'API request failed')
                ? err.message
                : 'Maaf, koneksinya sedang bermasalah. Coba lagi sebentar lagi ya.';
            addBotMessage(msg);
            if (voiceMode) speak(msg);
            else setStatus('Koneksi bermasalah', false);
        } finally {
            busy = false;
            if (!panel.hidden) {
                try { input.focus({ preventScroll: true }); } catch (e) { /* iOS lama */ }
            }
        }
    }

    // ---------------------------------------------------------------- buka / tutup
    function isTalking() {
        return (ttsPlayer && !ttsPlayer.paused) || (canSpeak && window.speechSynthesis.speaking);
    }

    // ---- mode suara: orb bercahaya, tanpa teks -----------------------------
    function enterAudio() {
        unlockAudio();
        field.classList.remove('open');
        if (!SR) { openPanel(); return; }     // tanpa mikrofon, langsung ke chat
        voiceMode = true;
        launcher.hidden = true;
        if (choiceWrap) choiceWrap.hidden = true;
        orb.hidden = false;
        setMode('listening');
        setStatus('Mendengarkan…', true);
        setTimeout(listen, 120);
    }

    function exitAudio() {
        voiceMode = false;
        stopListening();
        stopSpeaking();
        setMode('idle');
        orb.hidden = true;
        launcher.hidden = false;
        if (choiceWrap) choiceWrap.hidden = false;
        field.classList.remove('open');
        setStatus('Siap membantu', false);
    }

    function orbTap() {
        unlockAudio();
        if (isTalking()) {            // sedang menjawab: potong, lalu dengar lagi
            stopSpeaking();
            voiceMode = true;
            listen();
            return;
        }
        if (listening) {               // sedang mendengar: berhenti
            voiceMode = false;
            stopListening();
            setMode('idle');
            setStatus('Tekan untuk bicara lagi', false);
            return;
        }
        voiceMode = true;
        listen();
    }

    function openPanel() {
        panel.hidden = false;
        launcher.hidden = true;
        setStatus('Siap membantu', false);
        setTimeout(function () { chat.scrollTop = chat.scrollHeight; }, 30);
        if (!chat.children.length) {
            addBotMessage('Hai! Aku Carroo AI — tanya apa saja soal Catur, portofolionya, atau cara menghubunginya. Mau ngomong? Tekan 🎤.');
        }
    }

    function closePanel() {
        voiceMode = false;
        stopListening();
        stopSpeaking();
        panel.hidden = true;
        launcher.hidden = false;
    }

    launcher.addEventListener('click', function () {
        unlockAudio();                       // gesture pertama: izinkan audio diputar nanti
        field.classList.toggle('open');      // tap membuka dua pilihan (desktop juga saat hover)
    });

    if (choiceChat) {
        choiceChat.addEventListener('click', function () {
            unlockAudio();
            field.classList.remove('open');
            openPanel();
        });
    }
    if (choiceAudio) choiceAudio.addEventListener('click', enterAudio);
    if (orbBtn) orbBtn.addEventListener('click', orbTap);
    if (orbClose) orbClose.addEventListener('click', exitAudio);
    if (closeBtn) closeBtn.addEventListener('click', closePanel);
    sendBtn.addEventListener('click', function () { unlockAudio(); sendMessage(); });

    input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); sendMessage(); }
    });

    if (micBtn) {
        if (!SR) {
            micBtn.hidden = true;                 // Firefox dsb: tanpa dukungan mikrofon
            input.placeholder = 'Ketik pesan…';
        } else {
            micBtn.addEventListener('click', function () {
                unlockAudio();
                if (listening) {                 // sedang mendengar -> berhenti
                    voiceMode = false;
                    stopListening();
                    setStatus('Siap membantu', false);
                } else {
                    voiceMode = true;
                    stopSpeaking();
                    listen();
                }
            });
        }
    }

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (!panel.hidden) closePanel();
        else if (orb && !orb.hidden) exitAudio();
    });
});
