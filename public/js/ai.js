// Bot Field Toggle Logic
document.addEventListener('DOMContentLoaded', function() {
    const botStart = document.getElementById('bot_start');
    const botInput = document.getElementById('bot_input');
    const botSend = document.getElementById('bot_send');
    const botCancel = document.getElementById('bot_cancel');
    const chatContainer = document.getElementById('chat_container');
    const botField = document.getElementById('bot_field');
    const choiceWrap = document.getElementById('bot_choice');
    const choiceChat = document.getElementById('bot_choice_chat');
    const choiceAudio = document.getElementById('bot_choice_audio');
    const orb = document.getElementById('bot_orb');
    const orbBtn = document.getElementById('bot_orb_btn');
    const orbStatus = document.getElementById('bot_orb_status');

    // Buka kolom chat (perilaku awal: tombol robot -> input + kirim + batal)
    function openChat() {
        showChoice(false);
        // Fade out and scale down start button
        botStart.classList.remove('opacity-100', 'scale-100');
        botStart.classList.add('opacity-0', 'scale-0');
        
        // Wait for animation, then hide start button
        setTimeout(() => {
            botStart.classList.add('hidden');
        }, 300);
        
        // Show input, send, and cancel buttons with animation
        botInput.classList.remove('hidden');
        botInput.classList.add('flex');
        botSend.classList.remove('hidden');
        botSend.classList.add('flex');
        botCancel.classList.remove('hidden');
        botCancel.classList.add('flex');
        
        // Trigger animation after a small delay
        setTimeout(() => {
            botInput.classList.remove('opacity-0', 'scale-0');
            botInput.classList.add('opacity-100', 'scale-100');
            botSend.classList.remove('opacity-0', 'scale-0');
            botSend.classList.add('opacity-100', 'scale-100');
            botCancel.classList.remove('opacity-0', 'scale-0');
            botCancel.classList.add('opacity-100', 'scale-100');
        }, 50);
        
        // Focus on input after animation
        setTimeout(() => {
            botInput.focus();
        }, 350);
    }

    // Tombol robot: tap membuka dua pilihan Audio / Chat
    botStart.addEventListener('click', function() {
        if (botField.classList.contains('open')) {
            showChoice(false);
        } else {
            showChoice(true);
        }
    });

    function showChoice(show) {
        if (show) {
            botField.classList.add('open');
        } else {
            botField.classList.remove('open');
        }
    }

    // Hide input, send, and cancel when cancel button is clicked
    botCancel.addEventListener('click', function() {
        showChoice(false);
        // Fade out and scale down input, send, and cancel buttons
        botInput.classList.remove('opacity-100', 'scale-100');
        botInput.classList.add('opacity-0', 'scale-0');
        botSend.classList.remove('opacity-100', 'scale-100');
        botSend.classList.add('opacity-0', 'scale-0');
        botCancel.classList.remove('opacity-100', 'scale-100');
        botCancel.classList.add('opacity-0', 'scale-0');
        
        // Wait for animation, then hide buttons
        setTimeout(() => {
            botInput.classList.add('hidden');
            botInput.classList.remove('flex');
            botSend.classList.add('hidden');
            botSend.classList.remove('flex');
            botCancel.classList.add('hidden');
            botCancel.classList.remove('flex');
            
            // Show start button
            botStart.classList.remove('hidden');
            
            // Trigger show animation
            setTimeout(() => {
                botStart.classList.remove('opacity-0', 'scale-0');
                botStart.classList.add('opacity-100', 'scale-100');
            }, 50);
        }, 300);
        
        // Clear input
        botInput.value = '';
    });

    // Send button functionality (you can add your logic here)
    botSend.addEventListener('click', function() {
        const message = botInput.value.trim();
        if (message) {
            console.log('Message sent:', message);
            
            // Add user message to chat (left side)
            addUserMessage(message);
            
            // Clear input after sending
            botInput.value = '';
            botInput.focus();
            
            // Fetch API and add bot response
            fetchBotResponse(message);
        }
    });

    // Allow Enter key to send message
    botInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            botSend.click();
        }
    });
    
    // Escape anything the visitor or the model sends before it lands in innerHTML.
    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function asHtml(text) {
        return escapeHtml(text).replace(/\n/g, '<br>');
    }

    // Function to add user message (left side)
    function addUserMessage(text) {
        const messageEl = document.createElement('div');
        messageEl.className = 'flex justify-start w-full opacity-0 transition-all duration-300';
        messageEl.innerHTML = `
            <div class="bg-primary text-white px-4 py-2 rounded-lg shadow-lg font-secondary text-sm max-w-xs">
                ${asHtml(text)}
            </div>
        `;
        
        chatContainer.appendChild(messageEl);
        chatContainer.scrollTop = chatContainer.scrollHeight;
        
        // Fade in
        setTimeout(() => {
            messageEl.style.opacity = '1';
        }, 50);
        
        // Auto-hide after 7 seconds
        setTimeout(() => {
            messageEl.style.opacity = '0';
            setTimeout(() => {
                if (chatContainer.contains(messageEl)) {
                    chatContainer.removeChild(messageEl);
                }
            }, 300);
        }, messageEl.dataset.keep ? 30000 : 7000);
    }
    
    // Function to add bot response (right side)
    // extra.draft: text for a "send on WhatsApp" link; extra.suggestions: follow-up questions
    function addBotMessage(text, extra = {}) {
        const messageEl = document.createElement('div');
        messageEl.className = 'flex justify-end w-full opacity-0 transition-all duration-300';
        messageEl.innerHTML = `
            <div class="bg-primary text-white px-4 py-2 rounded-lg shadow-lg font-secondary text-sm max-w-xs">
                ${asHtml(text)}
            </div>
        `;
        // Built as DOM nodes with textContent, so model text never reaches innerHTML here.
        const bubble = messageEl.firstElementChild;
        const extras = [];
        if (typeof extra.draft === 'string' && extra.draft.trim()) {
            const link = document.createElement('a');
            link.href = WHATSAPP_URL + encodeURIComponent(extra.draft);
            link.target = '_blank';
            link.rel = 'noopener';
            link.textContent = '💬 Send this on WhatsApp';
            link.style.fontWeight = '700';
            extras.push(link);
        }
        (Array.isArray(extra.suggestions) ? extra.suggestions : []).forEach((question) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.textContent = String(question);
            chip.style.opacity = '.85';
            chip.onclick = () => { botInput.value = chip.textContent; botSend.click(); };
            extras.push(chip);
        });
        extras.forEach((el) => {
            el.style.display = 'block';
            el.style.marginTop = '.4rem';
            el.style.textAlign = 'left';
            el.style.textDecoration = 'underline';
            bubble.appendChild(el);
        });
        if (extras.length) messageEl.dataset.keep = '1'; // something to click: stay longer than 7 s
        
        chatContainer.appendChild(messageEl);
        chatContainer.scrollTop = chatContainer.scrollHeight;
        
        // Fade in
        setTimeout(() => {
            messageEl.style.opacity = '1';
        }, 50);
        
        // Auto-hide after 7 seconds
        setTimeout(() => {
            messageEl.style.opacity = '0';
            setTimeout(() => {
                if (chatContainer.contains(messageEl)) {
                    chatContainer.removeChild(messageEl);
                }
            }, 300);
        }, messageEl.dataset.keep ? 30000 : 7000);
    }
    
    const WHATSAPP_URL = 'https://wa.me/62895397073311?text=';

    // What the assistant may do on the page. Only these names ever run, and window.site
    // (js/app.js) checks every argument against the real page before acting.
    const ACTIONS = {
        goTo: (args) => window.site.go(args.section),
        showProject: (args) => window.site.project(args.title),
        setTheme: (args) => window.site.theme(args.mode),
        startGame: () => window.site.game(),
    };

    // Function to get response from Carroo API
    async function getCarrooResponse(message) {
        try {
            const formData = new FormData();
            formData.append('message', message);
            
            // Carroo AI: PHP one-shot endpoint on this site (no history kept server-side).
            const response = await fetch('https://carroo.my.id/public/chat.php', {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error('API request failed');
            }
            
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.message || 'Failed to get response');
            }
            
            return data; // { message, action, suggestions }
            
        } catch (error) {
            console.error('Carroo API Error:', error);
            throw error;
        }
    }
    
    // Function to fetch bot response from API
    async function fetchBotResponse(message) {
        try {
            // Show loading message
            const loadingEl = document.createElement('div');
            loadingEl.className = 'flex justify-end w-full';
            loadingEl.innerHTML = `
                <div class="bg-primary text-white px-4 py-2 rounded-lg shadow-lg font-secondary text-sm max-w-xs">
                    🤖 Thinking...
                </div>
            `;
            chatContainer.appendChild(loadingEl);
            chatContainer.scrollTop = chatContainer.scrollHeight;
            
            // Get response from Carroo API
            const data = await getCarrooResponse(message);
            const action = data.action || {}, args = action.args || {};
            
            // Remove loading message
            chatContainer.removeChild(loadingEl);
            
            // Add bot response
            addBotMessage(data.message, {
                draft: action.name === 'draftContact' ? args.text : '',
                suggestions: data.suggestions,
            });

            // a site action that fails must not turn a good answer into an error bubble
            try {
                if (Object.prototype.hasOwnProperty.call(ACTIONS, action.name)) ACTIONS[action.name](args);
            } catch (e) {
                console.error('Chat action failed:', e);
            }
            
        } catch (error) {
            console.error('Error fetching bot response:', error);
            // Remove loading if exists
            const loadingEl = chatContainer.lastChild;
            if (loadingEl && loadingEl.innerHTML.includes('Thinking')) {
                chatContainer.removeChild(loadingEl);
            }
            addBotMessage(error && error.message && error.message !== 'API request failed'
                ? error.message
                : 'Maaf, koneksinya sedang bermasalah. Coba lagi sebentar lagi ya.');
        }
    }

    // ======================= MODE SUARA (orb) ===============================
    // Tanpa teks: orb mendengar -> kirim -> jawaban dibacakan -> mendengar lagi.
    const TTS_URL = 'https://carroo.my.id/public/tts.php';
    const CHAT_URL = 'https://carroo.my.id/public/chat.php';
    const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
    const canSpeak = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    let recog = null;
    let listening = false;
    let voiceMode = false;
    let voiceBusy = false;
    let ttsPlayer = null;
    let idVoice = null;
    let lastSpoken = '';
    let speaking = false;
    let listened = false;
    const voiceHistory = [];

    function setOrbStatus(text) {
        if (orbStatus) orbStatus.textContent = text;
    }

    const ORB_LABEL = {
        idle: 'Mode suara — ketuk untuk bicara',
        listening: 'Mendengarkan — ketuk untuk menutup',
        thinking: 'Mencari jawaban',
        speaking: 'Menjawab — ketuk untuk menutup',
        done: 'Ketuk untuk bertanya lagi',
    };

    function setOrbMode(mode) {            // 'idle' | 'listening' | 'thinking' | 'speaking'
        if (!orb) return;
        orb.classList.toggle('listening', mode === 'listening');
        orb.classList.toggle('thinking', mode === 'thinking');
        orb.classList.toggle('speaking', mode === 'speaking');
        orb.classList.toggle('done', mode === 'done');
        if (orbBtn) {
            orbBtn.setAttribute('aria-label', ORB_LABEL[mode] || ORB_LABEL.idle);
            orbBtn.setAttribute('title', ORB_LABEL[mode] || ORB_LABEL.idle);
        }
    }

    function player() {
        if (!ttsPlayer) {
            ttsPlayer = new Audio();
            ttsPlayer.preload = 'auto';
            ttsPlayer.addEventListener('ended', function () {
                speaking = false;
                voiceMode = false;
                // tidak auto-mendengar (iOS menolak tanpa gesture baru & noise);
                // tombol jadi abu-abu "disable": tap = bertanya lagi
                setOrbMode('done');
            });
        }
        return ttsPlayer;
    }

    // iOS: play() harus sinkron dengan gesture -> elemen audio di-unlock saat tap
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

    function speakOnDevice(clean) {
        if (!canSpeak) return;
        window.speechSynthesis.cancel();
        const voice = pickVoice();
        const u = new window.SpeechSynthesisUtterance(clean);
        u.lang = 'id-ID';
        if (voice) u.voice = voice;
        u.rate = 0.98;
        u.pitch = 1;
        u.onend = function () { voiceMode = false; setOrbMode('done'); };
        u.onerror = function () { setOrbMode('idle'); };
        window.speechSynthesis.speak(u);
    }

    function speak(text) {
        const clean = speakableText(text);
        lastSpoken = clean.toLowerCase();
        if (!clean) { setOrbMode('idle'); return; }
        setOrbMode('thinking');          // kuning selama audio belum benar-benar diputar
        setOrbStatus('Berbicara…');
        const a = player();
        try { a.pause(); } catch (e) { /* ignore */ }
        a.src = TTS_URL + '?text=' + encodeURIComponent(clean.slice(0, 480));
        a.onplaying = function () { speaking = true; setOrbMode('speaking'); };   // hijau = suara sudah keluar
        a.onerror = function () { speakOnDevice(clean); };
        const started = a.play();
        if (started && typeof started.catch === 'function') {
            started.catch(function (e) {
                console.warn('TTS server tidak bisa diputar:', e && e.name);
                speakOnDevice(clean);
            });
        }
    }

    function stopSpeaking() {
        speaking = false;
        if (ttsPlayer) { try { ttsPlayer.pause(); } catch (e) { /* ignore */ } }
        if (canSpeak) window.speechSynthesis.cancel();
    }

    function isTalking() {
        return speaking || (canSpeak && window.speechSynthesis.speaking);
    }

    let listenTimer = null;

    let heardOnce = false;
    let lastInterim = '';
    let submitted = false;

    // Satu instance per giliran, dibuat & dijalankan di dalam gesture tap (syarat iOS).
    // interimResults=true supaya kalimat panjang tidak hilang kalau sesi diputus;
    // berhenti hanya setelah 3 detik tanpa suara baru (bukan penggal waktu tetap).
    function buildRecog() {
        if (!SR) return null;
        let r;
        try { r = new SR(); } catch (e) { console.warn('Mikrofon tidak bisa dibuat:', e); return null; }
        r.lang = 'id-ID';
        r.interimResults = true;
        r.continuous = true;
        r.maxAlternatives = 1;

        r.onresult = function (ev) {
            let finalText = '';
            let partial = '';
            for (let i = ev.resultIndex || 0; i < ev.results.length; i++) {
                const res = ev.results[i];
                const txt = String((res[0] && res[0].transcript) || '').trim();
                if (!txt) continue;
                if (res.isFinal) finalText += ' ' + txt; else partial += ' ' + txt;
            }
            const heard = (finalText || partial || lastInterim).trim();
            if (heard.length >= 3) {
                lastInterim = heard;      // simpan; dipakai kalau final tidak pernah datang
                bumpSilence();            // ada suara -> ulur batas diam
            }
            if (finalText.trim().length >= 3) {
                submitVoice(finalText.trim());
            }
        };

        r.onerror = function (ev) {
            const err = ev && ev.error;
            console.warn('Mikrofon:', err);
            clearTimeout(listenTimer);
            if (err === 'not-allowed' || err === 'service-not-allowed') {
                voiceMode = false;
                giveUp();
                return;
            }
            // 'no-speech'/'aborted' -> pakai transkrip sementara kalau ada
            if (!submitted && lastInterim.length >= 4) submitVoice(lastInterim);
            else if (!submitted) giveUp();
        };

        r.onend = function () {
            listening = false;
            clearTimeout(listenTimer);
            if (submitted || voiceBusy) return;
            if (lastInterim.length >= 4) submitVoice(lastInterim);   // sisa ucapan tetap diproses
            else giveUp();
        };

        return r;
    }

    function giveUp() {
        listening = false;
        setOrbMode('done');
    }

    // diam 3 detik -> anggap selesai bicara; batas total 45 detik
    function bumpSilence() {
        clearTimeout(listenTimer);
        listenTimer = setTimeout(function () {
            if (submitted || !listening) return;
            try { if (recog) recog.stop(); } catch (e) { /* ignore */ }
            if (!submitted && lastInterim.length >= 4) submitVoice(lastInterim);
            else giveUp();
        }, 3000);
    }

    function submitVoice(text) {
        if (submitted) return;
        submitted = true;
        heardOnce = true;
        listening = false;
        clearTimeout(listenTimer);
        try { if (recog) recog.stop(); } catch (e) { /* ignore */ }
        sendVoice(text);
    }

    function startRecog() {
        clearTimeout(listenTimer);
        recog = buildRecog();
        if (!recog) { giveUp(); return; }
        setOrbMode('listening');
        let started = false;
        try {
            recog.start();
            started = true;
        } catch (e) {
            console.warn('start() pertama gagal:', e && e.name);
            try { recog = buildRecog(); recog.start(); started = true; } catch (err) {
                console.warn('start() kedua gagal:', err && err.name);
            }
        }
        if (!started) { giveUp(); return; }
        listening = true;
        bumpSilence();                       // mulai hitung diam; tiap suara mengulang hitungan
        setTimeout(function () {             // pengaman total
            if (listening && !submitted) {
                try { if (recog) recog.stop(); } catch (e) { /* ignore */ }
                if (lastInterim.length >= 4) submitVoice(lastInterim); else giveUp();
            }
        }, 45000);
    }

    function listen(force) {
        if (!SR) return;
        if (voiceBusy && !force) return;
        stopSpeaking();
        submitted = false;
        heardOnce = false;
        lastInterim = '';
        startRecog();
    }


    function stopListening() {
        try { if (recog) recog.stop(); } catch (e) { /* ignore */ }
        listening = false;
    }

    async function sendVoice(text) {
        if (voiceBusy) return;
        voiceBusy = true;
        // pengaman: kalau jaringan macet, jangan biarkan tombol terkunci selamanya
        setTimeout(function () { voiceBusy = false; }, 20000);
        stopListening();
        setOrbMode('thinking');
        setOrbStatus('Mencari jawaban…');
        const said = String(text).slice(0, 500);
        voiceHistory.push({ role: 'user', content: said });
        try {
            const form = new FormData();
            form.append('message', said);
            form.append('mode', 'voice');          // jawaban 2 kalimat: LLM + TTS lebih cepat
            if (voiceHistory.length > 1) form.append('history', JSON.stringify(voiceHistory.slice(-8)));
            const res = await fetch(CHAT_URL, { method: 'POST', body: form });
            const data = await res.json();
            if (!data.success) throw new Error(data.message || 'gagal');
            voiceHistory.push({ role: 'assistant', content: data.message });
            speak(data.message);
            // mode suara juga menjalankan aksi halaman (geser ke section / buka kartu project),
            // sama seperti mode chat: model mengembalikan {action:{name,args}} dari chat.php
            try {
                const act = data.action || {};
                const args = act.args || {};
                if (act.name === 'goTo' && window.site) window.site.go(args.section);
                else if (act.name === 'showProject' && window.site) window.site.project(args.title);
                else if (act.name === 'setTheme' && window.site) window.site.theme(args.mode);
            } catch (e) {
                console.warn('Aksi halaman (mode suara) gagal:', e);
            }
        } catch (e) {
            console.warn('Mode suara gagal:', e);
            speak('Maaf, koneksinya sedang bermasalah. Coba lagi ya.');
        } finally {
            voiceBusy = false;
        }
    }

    function enterAudio() {
        unlockAudio();
        showChoice(false);
        if (!SR) { openChat(); return; }        // tanpa mikrofon: kembali ke chat
        voiceMode = true;
        botStart.classList.add('hidden');
        botInput.classList.add('hidden');
        botSend.classList.add('hidden');
        botCancel.classList.add('hidden');
        orb.hidden = false;
        setOrbMode('listening');
        setOrbStatus('Mendengarkan…');
        listen();
    }

    function exitAudio() {
        voiceMode = false;
        stopListening();
        stopSpeaking();
        setOrbMode('idle');
        orb.hidden = true;
        botStart.classList.remove('hidden');
    }

    // Satu-satunya kontrol: tap orb = mulai sesi, tap lagi = tutup sesi
    function orbTap() {
        if (orb && !orb.hidden) {
            // tap saat mendengar = tutup sesi; tap saat diam atau saat dia menjawab
            // = giliran bicara berikutnya (jawaban lama dipotong)
            if (listening) {
                exitAudio();
                return;
            }
            stopSpeaking();
            voiceMode = true;
            listen(true);
            return;
        }
        unlockAudio();
        showChoice(false);
        voiceMode = true;
        orb.hidden = false;
        botStart.classList.add('hidden');
        listen();
    }

    if (choiceChat) {
        choiceChat.addEventListener('click', function (ev) {
            ev.preventDefault();
            unlockAudio();
            showChoice(false);
            openChat();
        });
    }
    if (choiceAudio) {
        choiceAudio.addEventListener('click', function (ev) {
            ev.preventDefault();
            enterAudio();
        });
    }
    if (orbBtn) orbBtn.addEventListener('click', orbTap);

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && orb && !orb.hidden) exitAudio();
    });

});