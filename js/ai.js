// Bot Field Toggle Logic
document.addEventListener('DOMContentLoaded', function() {
    const botStart = document.getElementById('bot_start');
    const botInput = document.getElementById('bot_input');
    const botSend = document.getElementById('bot_send');
    const botCancel = document.getElementById('bot_cancel');
    const chatContainer = document.getElementById('chat_container');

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
    // Perubahan konten: model minta HTML dulu (needHTML), lalu membalas setHTML
    // {selector, html}. Semua hanya di browser — tidak ada yang ditulis ke server.
    const undoStack = [];   // tiap entri = fungsi yang mengembalikan keadaan sebelumnya

    function findOne(selector) {
        const root = document.querySelector('main') || document.body;
        let nodes = [];
        try { nodes = root.querySelectorAll(String(selector || '')); } catch (e) { return null; }
        return nodes.length === 1 ? nodes[0] : null;   // hanya selector yang tepat satu elemen
    }

    function sanitizeHtml(html) {
        return String(html)
            .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
            .replace(/javascript:/gi, '');
    }

    function applySetHTML(selector, html) {
        const el = findOne(selector);
        if (!el) return 'Elemen "' + selector + '" tidak ditemukan di halaman.';
        const before = el.innerHTML;
        undoStack.push(() => { el.innerHTML = before; });
        el.innerHTML = sanitizeHtml(html);
        return '';
    }

    function applySetText(selector, text) {
        const el = findOne(selector);
        if (!el) return 'Elemen "' + selector + '" tidak ditemukan di halaman.';
        const before = el.textContent;
        undoStack.push(() => { el.textContent = before; });
        el.textContent = String(text);
        return '';
    }

    // Hanya file gambar yang memang ada di situs; mencegah AI menyisipkan URL luar.
    const IMAGE_OK = /^(catur\.png|navicon\.jpeg|porto\/[A-Za-z0-9._-]+|photos\/[A-Za-z0-9._-]+)$/;

    function applySetImage(selector, src) {
        const el = findOne(selector);
        if (!el || el.tagName !== 'IMG') return 'Gambar "' + selector + '" tidak ditemukan.';
        if (!IMAGE_OK.test(String(src || ''))) return 'File gambar "' + src + '" tidak tersedia di situs.';
        const before = el.getAttribute('src');
        undoStack.push(() => { el.setAttribute('src', before || ''); });
        el.setAttribute('src', src);
        return '';
    }

    function applyRemove(selector) {
        const el = findOne(selector);
        const main = document.querySelector('main');
        if (!el || el === main || el === document.body) return 'Elemen "' + selector + '" tidak bisa dihapus.';
        const parent = el.parentNode;
        if (!parent) return 'Elemen "' + selector + '" tidak ditemukan di halaman.';
        const marker = document.createComment('undo');
        parent.insertBefore(marker, el);
        parent.removeChild(el);
        undoStack.push(() => {
            if (marker.parentNode) { marker.parentNode.insertBefore(el, marker); marker.remove(); }
        });
        return '';
    }

    function undoHTML() {
        const fn = undoStack.pop();
        if (!fn) return 'Tidak ada perubahan yang bisa dibatalkan.';
        fn();
        return '';
    }

    // Cari gambar bebas lisensi di Wikimedia Commons lewat /image.php, lalu pasang.
    function applySearchImage(selector, query) {
        const el = findOne(selector);
        if (!el || el.tagName !== 'IMG') return Promise.resolve('Gambar "' + selector + '" tidak ditemukan.');
        return fetch('https://carroo.my.id/image.php?q=' + encodeURIComponent(query || ''))
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (!d.success) return d.message || 'Gambar tidak ditemukan.';
                if (!IMAGE_OK.test(d.src)) return 'Gambar hasil pencarian tidak bisa dipakai.';
                const before = el.getAttribute('src');
                undoStack.push(function () {
                    el.setAttribute('src', before || '');
                    el.removeAttribute('title');
                });
                el.setAttribute('src', d.src);
                el.setAttribute('alt', d.title || query || '');
                el.setAttribute('title', [d.title, d.artist, d.license, d.credit].filter(Boolean).join(' · '));
                return '';
            })
            .catch(function () { return 'Pencarian gambar gagal. Coba lagi ya.'; });
    }

    const ACTIONS = {
        goTo: (args) => window.site.go(args.section),
        showProject: (args) => window.site.project(args.title),
        setTheme: (args) => window.site.theme(args.mode),
        startGame: () => window.site.game(),
        needHTML: () => '',                 // ditangani fetchBotResponse: kirim HTML <main>
        setText: (args) => applySetText(args.selector, args.text),
        setImage: (args) => applySetImage(args.selector, args.src),
        removeElement: (args) => applyRemove(args.selector),
        searchImage: (args) => applySearchImage(args.selector, args.query),
        setHTML: (args) => applySetHTML(args.selector, args.html),
        undoHTML: () => undoHTML(),
    };

    // Function to get response from Carroo API
    async function getCarrooResponse(message) {
        try {
            const formData = new FormData();
            formData.append('message', message);
            
            // Carroo AI: PHP one-shot endpoint on this site (no history kept server-side).
            const response = await fetch('https://carroo.my.id/chat.php', {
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
    
    // Permintaan kedua (mode=edit): kirim HTML <main> supaya model bisa memilih selector.
    async function requestEdit(message) {
        const main = document.querySelector('main') || document.body;
        const formData = new FormData();
        formData.append('message', message);
        formData.append('mode', 'edit');
        formData.append('html', main.outerHTML.slice(0, 200000));
        const response = await fetch('https://carroo.my.id/chat.php', { method: 'POST', body: formData });
        if (!response.ok) throw new Error('API request failed');
        const data = await response.json();
        if (!data.success) throw new Error(data.message || 'Failed to edit');
        return data;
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

            // "Ubah konten": model minta HTML <main>, lalu mengembalikan selector + HTML baru.
            if (action.name === 'needHTML') {
                const waitEl = document.createElement('div');
                waitEl.className = 'flex justify-end w-full';
                waitEl.innerHTML = '<div class="bg-primary text-white px-4 py-2 rounded-lg shadow-lg font-secondary text-sm max-w-xs">' +
                    '🛠 Mengubah tampilan...</div>';
                chatContainer.appendChild(waitEl);
                chatContainer.scrollTop = chatContainer.scrollHeight;
                try {
                    const edit = await requestEdit(message);
                    chatContainer.removeChild(waitEl);
                    const editAction = edit.action || {};
                    const editArgs = editAction.args || {};
                    addBotMessage(edit.message, { suggestions: edit.suggestions });
                    if (editAction.name && Object.prototype.hasOwnProperty.call(ACTIONS, editAction.name)) {
                        let problem = ACTIONS[editAction.name](editArgs);
                        if (problem && typeof problem.then === 'function') problem = await problem;
                        if (problem) addBotMessage(problem);
                    }
                } catch (e) {
                    console.error('Edit failed:', e);
                    if (waitEl.parentNode) chatContainer.removeChild(waitEl);
                    addBotMessage(e && e.message && e.message !== 'API request failed'
                        ? e.message
                        : 'Maaf, aku gagal mengubah halaman. Coba lagi ya.');
                }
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