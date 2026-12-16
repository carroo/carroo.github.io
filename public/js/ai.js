// Bot Field Toggle Logic
document.addEventListener('DOMContentLoaded', function() {
    const botStart = document.getElementById('bot_start');
    const botInput = document.getElementById('bot_input');
    const botSend = document.getElementById('bot_send');
    const botCancel = document.getElementById('bot_cancel');
    const botTts = document.getElementById('bot_tts');
    const chatContainer = document.getElementById('chat_container');

    // ---- Text to speech (Bahasa Indonesia) ----------------------------------
    // OpenRouter menolak pemakaian model audio sebagai TTS (403 ToS), jadi suara
    // dibuat di perangkat lewat Web Speech API: gratis, tanpa key, dan di iPhone
    // memakai voice Indonesia bawaan sistem. Bila browser tak mendukung, tombol
    // disembunyikan dan widget tetap berjalan seperti biasa.
    const canSpeak = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
    const TTS_URL = 'https://carroo.my.id/public/tts.php';
    let lastBotText = '';
    let idVoice = null;
    let ttsAudio = null;      // <audio> (Qwen TTS dari server) yang sedang diputar

    function pickVoice() {
        if (!canSpeak) return null;
        const voices = window.speechSynthesis.getVoices() || [];
        // id-ID / id_ID; kalau tidak ada, biarkan lang id-ID memilih sendiri.
        idVoice = voices.find(v => /^id[-_]?/i.test(v.lang) && v.localService) ||
                  voices.find(v => /^id[-_]?/i.test(v.lang)) || idVoice;
        return idVoice;
    }
    if (canSpeak) {
        pickVoice();
        // daftar voice di iOS/Chrome baru terisi setelah event ini
        window.speechSynthesis.addEventListener('voiceschanged', pickVoice);
    }

    function speakableText(text) {
        return String(text)
            .replace(/https?:\/\/\S+/g, '')                       // URL tidak dibacakan
            .replace(/[*_`~#>|]/g, '')
            .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function stopSpeaking() {
        if (ttsAudio) {
            try { ttsAudio.pause(); } catch (e) { /* sudah berhenti */ }
            try { if (ttsAudio.dataset.objectUrl) URL.revokeObjectURL(ttsAudio.dataset.objectUrl); } catch (e) { /* ignore */ }
            ttsAudio = null;
        }
        if (canSpeak) window.speechSynthesis.cancel();
        if (botTts) {
            botTts.textContent = '\ud83d\udd0a';
            botTts.title = 'Bacakan jawaban terakhir';
        }
    }

    function isSpeaking() {
        return (ttsAudio && !ttsAudio.paused) || (canSpeak && window.speechSynthesis.speaking);
    }

    // Cadangan bila endpoint suara tidak tersedia: pakai voice Indonesia di perangkat.
    function speakOnDevice(clean) {
        if (!canSpeak) return;
        window.speechSynthesis.cancel();
        const voice = pickVoice();
        const u = new window.SpeechSynthesisUtterance(clean);
        u.lang = 'id-ID';
        if (voice) u.voice = voice;
        u.rate = 0.98;
        u.pitch = 1;
        u.onend = stopSpeaking;
        u.onerror = stopSpeaking;
        window.speechSynthesis.speak(u);
        if (botTts) {
            botTts.textContent = '\u23f9';
            botTts.title = 'Hentikan';
        }
    }

    // Suara dari server: Qwen-Audio TTS Flash (voice Indonesia "embun") lewat
    // public/tts.php, jadi suaranya sama di semua perangkat. Elemen audio dibuat dan
    // di-play SINKRON di dalam gesture tap — Safari memblokir play() sesudah await,
    // jadi teks dikirim sebagai query string (?text=…), bukan lewat fetch + blob.
    function speak(text) {
        const clean = speakableText(text);
        if (!clean) {
            if (botTts) {
                botTts.title = 'Belum ada jawaban untuk dibacakan';
            }
            return;
        }
        stopSpeaking();
        const src = TTS_URL + '?text=' + encodeURIComponent(clean.slice(0, 480));
        const audio = new Audio(src);
        ttsAudio = audio;
        audio.onended = stopSpeaking;
        audio.onplaying = () => {
            if (botTts) {
                botTts.textContent = '\u23f9';
                botTts.title = 'Hentikan';
            }
        };
        audio.onerror = () => { stopSpeaking(); speakOnDevice(clean); };
        const playing = audio.play();
        if (playing && typeof playing.catch === 'function') {
            playing.catch((e) => {
                console.warn('TTS server tidak bisa diputar:', e && e.name);
                stopSpeaking();
                speakOnDevice(clean);   // cadangan: voice Indonesia di perangkat
            });
        }
        if (botTts) {
            botTts.textContent = '\u23f3';
            botTts.title = 'Menyiapkan suara...';
        }
    }

    function showTts(on) {
        if (!botTts) return;
        // selalu tampil selama kolom chat terbuka; sebelum ada jawaban bot
        // tombolnya diredupkan supaya jelas belum ada yang bisa dibacakan
        const visible = !!on;
        botTts.classList.toggle('hidden', !visible);
        botTts.classList.toggle('flex', visible);
        botTts.classList.toggle('opacity-0', !visible);
        botTts.classList.toggle('scale-0', !visible);
        botTts.classList.toggle('opacity-100', visible);
        botTts.classList.toggle('scale-100', visible);
        botTts.style.opacity = visible && !lastBotText ? '.8' : '';
    }

    // Show input, send, and cancel when start button is clicked
    botStart.addEventListener('click', function() {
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

        // tombol bacakan muncul begitu ada jawaban bot
        showTts(true);

        // Focus on input after animation
        setTimeout(() => {
            botInput.focus();
        }, 350);
    });

    // Hide input, send, and cancel when cancel button is clicked
    botCancel.addEventListener('click', function() {
        // Fade out and scale down input, send, and cancel buttons
        botInput.classList.remove('opacity-100', 'scale-100');
        botInput.classList.add('opacity-0', 'scale-0');
        botSend.classList.remove('opacity-100', 'scale-100');
        botSend.classList.add('opacity-0', 'scale-0');
        botCancel.classList.remove('opacity-100', 'scale-100');
        botCancel.classList.add('opacity-0', 'scale-0');
        stopSpeaking();
        showTts(false);
        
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

    // Tombol bacakan: sekali klik baca jawaban bot terakhir, klik lagi berhenti
    if (botTts) {
        botTts.addEventListener('click', function() {
            if (isSpeaking()) {
                stopSpeaking();
                return;
            }
            speak(lastBotText);
        });
    }

    // Send button functionality (you can add your logic here)
    botSend.addEventListener('click', function() {
        const message = botInput.value.trim();
        if (message) {
            if (canSpeak) window.speechSynthesis.cancel();   // jangan tumpang tindih suara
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
        lastBotText = typeof text === 'string' ? text : '';
        if (lastBotText) {
            showTts(true);
            if (botTts) botTts.style.opacity = '';
        }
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
});