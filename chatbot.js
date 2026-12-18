(function () {
    'use strict';

    if (window.__SHALOM_CHATBOT_INIT__) return;
    window.__SHALOM_CHATBOT_INIT__ = true;

    const userConfig = window.SHALOM_CHATBOT_CONFIG || {};
    const catalog = window.ShalomCatalogo || null;

    const CONFIG = {
        apiUrl: String(userConfig.apiUrl || 'https://shalom-chat.atencionalcliente-10e.workers.dev').trim(),
        botName: String(userConfig.botName || 'Asistente Shalom').trim(),
        welcomeMessage: String(
            userConfig.welcomeMessage ||
            '¡Hola! Soy el asistente virtual de Shalom Rent a Car. Cuéntame cuántos viajan, qué ruta harás o qué tipo de vehículo buscas y te recomiendo opciones reales de nuestra flota.'
        ).trim(),
        sendFleetInMessage: userConfig.sendFleetInMessage !== false,
        timeoutMs: Number(userConfig.timeoutMs) > 0 ? Number(userConfig.timeoutMs) : 25000,
        maxHistory: 6
    };

    const WA_FALLBACK_NUMBER = '50378699847';
    const WA_DISPLAY = (catalog && catalog.waConfig && catalog.waConfig.displayNumber) || '+503 7869-9847';
    const LOGO_FALLBACK = (catalog && catalog.logoFallback) || 'images/nuevos/logoactualizado.jpeg';

    const QUICK_PROMPTS = [
        'Algo económico',
        'SUV familiar',
        'Pick-up 4x4',
        'Van / Microbús',
        '¿Qué requisitos piden?'
    ];

    const BUSINESS_INFO = [
        'Ubicación: Santa Ana, El Salvador (cobertura en todo el país).',
        'WhatsApp oficial: ' + WA_DISPLAY + '.',
        'Requisitos para rentar: DUI (locales) o pasaporte (extranjeros), recibo de agua o luz de domicilio actual, licencia vigente con 6 meses o más de antigüedad, perfil social y depósito (varía según el vehículo).',
        'Formas de pago: Wompi, Bitcoin, Cubo, tarjetas Visa/Mastercard, pago nico, transferencia bancaria y efectivo.',
        'Servicios: sin cobro de contrato, sin cobro de asistencia 24/7, sin cobro de seguro, atención bilingüe, entregas a domicilio/oficinas/hoteles/aeropuerto, viajes en microbús dentro y fuera del país, motorista asignado y sillas infantiles disponibles.'
    ].join('\n');

    const ICONS = {
        chat: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
        send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
        reset: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
        close: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
        wa: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.01c-.24.67-1.39 1.28-1.91 1.36-.49.07-1.11.1-1.79-.11-.41-.13-.94-.31-1.62-.6-2.85-1.23-4.71-4.1-4.85-4.29-.14-.19-1.16-1.54-1.16-2.94 0-1.4.73-2.09.99-2.37.26-.28.57-.35.76-.35.19 0 .38 0 .55.01.18.01.42-.07.66.5.24.57.81 1.98.88 2.12.07.14.12.31.02.5-.1.19-.15.31-.29.47-.14.17-.3.38-.43.51-.14.14-.29.29-.12.57.17.28.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.29 1.41.28.14.45.12.62-.07.17-.19.71-.83.9-1.11.19-.28.38-.24.64-.14.26.1 1.66.78 1.95.92.28.14.47.21.54.33.07.12.07.68-.17 1.35z"/></svg>'
    };

    function esc(val) {
        return String(val == null ? '' : val)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escapeRegExp(str) {
        return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function normalize(str) {
        if (catalog && typeof catalog.normalize === 'function') {
            return catalog.normalize(str);
        }
        return String(str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    function waLink(message) {
        if (catalog && typeof catalog.waLink === 'function') {
            return catalog.waLink(message);
        }
        const msg = message || 'Hola Shalom Rent a Car, quiero información sobre renta de vehículos.';
        return 'https://wa.me/' + WA_FALLBACK_NUMBER + '?text=' + encodeURIComponent(msg);
    }

    function vehiculoWaMsg(v) {
        if (catalog && typeof catalog.vehiculoWaMessage === 'function') {
            return catalog.vehiculoWaMessage(v);
        }
        const nombre = v && v.Vehiculo ? String(v.Vehiculo).trim() : 'un vehículo';
        return 'Hola Shalom Rent a Car, estoy interesado en rentar el ' + nombre + '.';
    }

    function getImgSrc(ruta) {
        if (catalog && typeof catalog.getImageSrc === 'function') {
            return catalog.getImageSrc(ruta) || LOGO_FALLBACK;
        }
        const r = String(ruta || '').trim();
        if (!r) return LOGO_FALLBACK;
        if (/^https?:\/\//i.test(r)) return r;
        if (/^images\//i.test(r)) return r.replace(/\.\./g, '');
        return 'images/nuevos/' + r.replace(/^\/+/, '').replace(/\.\./g, '');
    }

    function cleanPlainText(text) {
        return String(text || '')
            .replace(/\*\*/g, '')
            .replace(/__/g, '')
            .replace(/`/g, '')
            .replace(/^#{1,4}\s+/gm, '')
            .replace(/^\s*\*\s+/gm, '- ')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    }

    function injectStyles() {
        if (document.getElementById('src-chatbot-styles')) return;
        const style = document.createElement('style');
        style.id = 'src-chatbot-styles';
        style.textContent = [
            '.src-chat-launcher{position:fixed;left:1.25rem;bottom:1.25rem;z-index:1045;display:inline-flex;align-items:center;gap:.55rem;padding:.78rem 1.15rem;border:none;border-radius:999px;background:linear-gradient(135deg,#003DA5 0%,#012A73 100%);color:#fff;font-family:Raleway,system-ui,-apple-system,sans-serif;font-weight:700;font-size:.9rem;cursor:pointer;box-shadow:0 10px 28px rgba(0,61,165,.38);transition:transform .2s ease,box-shadow .2s ease,background .2s ease;}',
            '.src-chat-launcher:hover{transform:translateY(-2px);box-shadow:0 14px 32px rgba(0,61,165,.46);}',
            '.src-chat-launcher:focus-visible{outline:3px solid #E30613;outline-offset:2px;}',
            '.src-chat-dot{width:9px;height:9px;border-radius:50%;background:#E30613;box-shadow:0 0 0 3px rgba(227,6,19,.28);flex-shrink:0;}',
            '.src-chat-panel{position:fixed;left:1.25rem;bottom:5.2rem;z-index:1045;width:min(385px,calc(100vw - 2rem));height:min(560px,calc(100vh - 7rem));height:min(560px,calc(100dvh - 7rem));display:none;flex-direction:column;background:#f8fafc;border-radius:20px;overflow:hidden;border:1px solid #cbd5e1;box-shadow:0 24px 60px rgba(10,10,12,.32);font-family:Raleway,system-ui,-apple-system,sans-serif;}',
            '.src-chat-panel.is-open{display:flex;animation:srcChatUp .22s ease;}',
            '@keyframes srcChatUp{from{opacity:0;transform:translateY(14px) scale(.98);}to{opacity:1;transform:translateY(0) scale(1);}}',
            '.src-chat-header{display:flex;align-items:center;justify-content:space-between;gap:.65rem;padding:.85rem 1rem;background:linear-gradient(135deg,#0A0A0C 0%,#003DA5 100%);color:#fff;border-bottom:3px solid #E30613;flex-shrink:0;}',
            '.src-chat-brand{display:flex;align-items:center;gap:.65rem;min-width:0;}',
            '.src-chat-logo{width:38px;height:38px;object-fit:contain;border-radius:50%;background:#fff;padding:3px;flex-shrink:0;}',
            '.src-chat-title{margin:0;font-size:.96rem;font-weight:800;line-height:1.15;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
            '.src-chat-subtitle{margin:.15rem 0 0;font-size:.72rem;color:rgba(255,255,255,.82);display:flex;align-items:center;gap:.35rem;}',
            '.src-chat-subtitle::before{content:"";width:7px;height:7px;border-radius:50%;background:#25D366;display:inline-block;}',
            '.src-chat-header-actions{display:flex;align-items:center;gap:.3rem;flex-shrink:0;}',
            '.src-chat-icon-btn{width:32px;height:32px;border:none;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background .18s ease;}',
            '.src-chat-icon-btn:hover{background:#E30613;}',
            '.src-chat-messages{flex:1;overflow-y:auto;padding:1rem;display:flex;flex-direction:column;gap:.75rem;scroll-behavior:smooth;}',
            '.src-chat-row{display:flex;flex-direction:column;max-width:88%;gap:.4rem;}',
            '.src-chat-row.is-user{align-self:flex-end;align-items:flex-end;}',
            '.src-chat-row.is-bot{align-self:flex-start;align-items:flex-start;}',
            '.src-chat-bubble{padding:.68rem .9rem;border-radius:16px;font-size:.87rem;line-height:1.48;word-wrap:break-word;overflow-wrap:anywhere;white-space:pre-line;}',
            '.src-chat-row.is-user .src-chat-bubble{background:linear-gradient(135deg,#003DA5 0%,#012A73 100%);color:#fff;border-bottom-right-radius:4px;}',
            '.src-chat-row.is-bot .src-chat-bubble{background:#fff;color:#14181f;border:1px solid #e2e8f0;border-bottom-left-radius:4px;box-shadow:0 3px 10px rgba(15,23,42,.05);}',
            '.src-chat-chips{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.15rem;}',
            '.src-chat-chip{border:1.5px solid #cbd5e1;background:#fff;color:#003DA5;border-radius:999px;padding:.34rem .72rem;font-size:.76rem;font-weight:700;cursor:pointer;transition:all .16s ease;}',
            '.src-chat-chip:hover{border-color:#E30613;color:#E30613;background:#fff5f5;}',
            '.src-chat-cards{display:flex;flex-direction:column;gap:.45rem;width:100%;}',
            '.src-chat-card{display:flex;align-items:center;gap:.6rem;background:#fff;border:1px solid #dbeafe;border-radius:12px;padding:.45rem;box-shadow:0 2px 8px rgba(0,61,165,.07);}',
            '.src-chat-card-img{width:58px;height:42px;object-fit:cover;border-radius:8px;background:#f1f5f9;flex-shrink:0;}',
            '.src-chat-card-img.is-fallback{object-fit:contain;padding:3px;background:#fff;}',
            '.src-chat-card-info{min-width:0;flex:1;}',
            '.src-chat-card-name{margin:0;font-size:.8rem;font-weight:800;color:#012A73;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
            '.src-chat-card-type{font-size:.69rem;color:#64748b;font-weight:600;}',
            '.src-chat-card-actions{display:flex;flex-direction:column;gap:.25rem;flex-shrink:0;}',
            '.src-chat-card-btn{border:none;border-radius:999px;padding:.24rem .6rem;font-size:.68rem;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:.25rem;white-space:nowrap;line-height:1.2;}',
            '.src-chat-card-btn.is-ficha{background:#003DA5;color:#fff;}',
            '.src-chat-card-btn.is-ficha:hover{background:#012A73;color:#fff;}',
            '.src-chat-card-btn.is-wa{background:#25D366;color:#fff;}',
            '.src-chat-card-btn.is-wa:hover{background:#1da851;color:#fff;}',
            '.src-chat-fallback-actions{display:flex;flex-wrap:wrap;gap:.4rem;}',
            '.src-chat-typing{display:inline-flex;align-items:center;gap:4px;padding:.7rem .9rem;background:#fff;border:1px solid #e2e8f0;border-radius:16px;border-bottom-left-radius:4px;}',
            '.src-chat-typing span{width:7px;height:7px;border-radius:50%;background:#003DA5;opacity:.4;animation:srcChatBounce 1.2s infinite ease-in-out;}',
            '.src-chat-typing span:nth-child(2){animation-delay:.18s;}',
            '.src-chat-typing span:nth-child(3){animation-delay:.36s;}',
            '@keyframes srcChatBounce{0%,80%,100%{transform:translateY(0);opacity:.35;}40%{transform:translateY(-4px);opacity:1;}}',
            '.src-chat-form{display:flex;align-items:center;gap:.5rem;padding:.7rem .8rem;background:#fff;border-top:1px solid #e2e8f0;flex-shrink:0;}',
            '.src-chat-input{flex:1;min-width:0;border:1.5px solid #cbd5e1;border-radius:999px;padding:.55rem .95rem;font-size:.86rem;color:#14181f;background:#f8fafc;outline:none;font-family:inherit;}',
            '.src-chat-input:focus{border-color:#003DA5;background:#fff;box-shadow:0 0 0 3px rgba(0,61,165,.12);}',
            '.src-chat-send{width:40px;height:40px;border:none;border-radius:50%;background:#E30613;color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:background .18s ease,transform .15s ease;}',
            '.src-chat-send:hover:not(:disabled){background:#A60C14;transform:scale(1.04);}',
            '.src-chat-send:disabled{opacity:.5;cursor:not-allowed;}',
            '.src-chat-note{padding:0 .85rem .45rem;background:#fff;font-size:.66rem;color:#64748b;text-align:center;flex-shrink:0;}',
            '@media (max-width:520px){.src-chat-launcher{left:.9rem;bottom:1.15rem;width:54px;height:54px;padding:0;justify-content:center;}.src-chat-launcher-label{display:none;}.src-chat-dot{position:absolute;top:9px;right:9px;width:9px;height:9px;}.src-chat-panel{left:.65rem;right:.65rem;bottom:4.95rem;width:auto;height:min(72vh,520px);height:min(72dvh,520px);border-radius:18px;}}'
        ].join('\n');
        document.head.appendChild(style);
    }

    let isOpen = false;
    let isSending = false;
    let cachedVehiculos = null;
    let conversationHistory = [];

    let launcherBtn, panelEl, messagesEl, formEl, inputEl, sendBtn;

    function buildUI() {
        injectStyles();

        launcherBtn = document.createElement('button');
        launcherBtn.type = 'button';
        launcherBtn.className = 'src-chat-launcher';
        launcherBtn.setAttribute('aria-label', 'Abrir ' + CONFIG.botName);
        launcherBtn.setAttribute('aria-expanded', 'false');
        launcherBtn.innerHTML =
            ICONS.chat +
            '<span class="src-chat-launcher-label">' + esc(CONFIG.botName) + '</span>' +
            '<span class="src-chat-dot" aria-hidden="true"></span>';

        panelEl = document.createElement('div');
        panelEl.className = 'src-chat-panel';
        panelEl.setAttribute('role', 'dialog');
        panelEl.setAttribute('aria-label', CONFIG.botName);
        panelEl.setAttribute('aria-hidden', 'true');
        panelEl.innerHTML =
            '<div class="src-chat-header">' +
                '<div class="src-chat-brand">' +
                    '<img src="' + esc(LOGO_FALLBACK) + '" alt="Shalom Rent a Car" class="src-chat-logo">' +
                    '<div style="min-width:0;">' +
                        '<p class="src-chat-title">' + esc(CONFIG.botName) + '</p>' +
                        '<p class="src-chat-subtitle">En línea · Flota real</p>' +
                    '</div>' +
                '</div>' +
                '<div class="src-chat-header-actions">' +
                    '<button type="button" class="src-chat-icon-btn" id="srcChatReset" title="Nueva conversación" aria-label="Nueva conversación">' + ICONS.reset + '</button>' +
                    '<button type="button" class="src-chat-icon-btn" id="srcChatClose" title="Cerrar chat" aria-label="Cerrar chat">' + ICONS.close + '</button>' +
                '</div>' +
            '</div>' +
            '<div class="src-chat-messages" id="srcChatMessages" role="log" aria-live="polite"></div>' +
            '<form class="src-chat-form" id="srcChatForm" autocomplete="off">' +
                '<input type="text" class="src-chat-input" id="srcChatInput" maxlength="500" placeholder="Ej: Busco algo económico para 4..." aria-label="Escribe tu pregunta">' +
                '<button type="submit" class="src-chat-send" id="srcChatSend" aria-label="Enviar mensaje">' + ICONS.send + '</button>' +
            '</form>' +
            '<div class="src-chat-note">Precios y disponibilidad final se confirman por WhatsApp ' + esc(WA_DISPLAY) + '</div>';

        document.body.appendChild(launcherBtn);
        document.body.appendChild(panelEl);

        messagesEl = document.getElementById('srcChatMessages');
        formEl = document.getElementById('srcChatForm');
        inputEl = document.getElementById('srcChatInput');
        sendBtn = document.getElementById('srcChatSend');

        launcherBtn.addEventListener('click', function () {
            setOpen(!isOpen);
        });
        document.getElementById('srcChatClose').addEventListener('click', function () {
            setOpen(false);
        });
        document.getElementById('srcChatReset').addEventListener('click', resetConversation);
        formEl.addEventListener('submit', handleSubmit);

        document.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape' || !isOpen) return;
            if (catalog && typeof catalog.isModalOpen === 'function' && catalog.isModalOpen()) return;
            setOpen(false);
        });

        renderWelcome();
    }

    function setOpen(nextOpen) {
        isOpen = Boolean(nextOpen);
        panelEl.classList.toggle('is-open', isOpen);
        panelEl.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        launcherBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (isOpen) {
            getVehiculosSafe().catch(function () {});
            setTimeout(function () {
                if (inputEl && window.innerWidth > 520) inputEl.focus();
                scrollToBottom();
            }, 80);
        }
    }

    function scrollToBottom() {
        if (!messagesEl) return;
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function renderWelcome() {
        messagesEl.innerHTML = '';
        const row = appendBotMessage(CONFIG.welcomeMessage);

        const chipsWrap = document.createElement('div');
        chipsWrap.className = 'src-chat-chips';
        QUICK_PROMPTS.forEach(function (prompt) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'src-chat-chip';
            btn.textContent = prompt;
            btn.addEventListener('click', function () {
                sendMessage(prompt);
            });
            chipsWrap.appendChild(btn);
        });
        row.appendChild(chipsWrap);
        scrollToBottom();
    }

    function resetConversation() {
        if (isSending) return;
        conversationHistory = [];
        renderWelcome();
    }

    function appendUserMessage(text) {
        const row = document.createElement('div');
        row.className = 'src-chat-row is-user';
        const bubble = document.createElement('div');
        bubble.className = 'src-chat-bubble';
        bubble.textContent = text;
        row.appendChild(bubble);
        messagesEl.appendChild(row);
        scrollToBottom();
        return row;
    }

    function appendBotMessage(text, options) {
        const opts = options || {};
        const row = document.createElement('div');
        row.className = 'src-chat-row is-bot';

        const bubble = document.createElement('div');
        bubble.className = 'src-chat-bubble';
        bubble.textContent = cleanPlainText(text);
        row.appendChild(bubble);

        if (Array.isArray(opts.matchedVehiculos) && opts.matchedVehiculos.length > 0) {
            row.appendChild(buildVehicleCards(opts.matchedVehiculos));
        }

        if (opts.showFallbackActions) {
            const actions = document.createElement('div');
            actions.className = 'src-chat-fallback-actions';

            if (catalog && typeof catalog.openModal === 'function') {
                const catBtn = document.createElement('button');
                catBtn.type = 'button';
                catBtn.className = 'src-chat-card-btn is-ficha';
                catBtn.textContent = 'Ver catálogo';
                catBtn.addEventListener('click', function () {
                    setOpen(false);
                    catalog.openModal(null, '');
                });
                actions.appendChild(catBtn);
            }

            const waBtn = document.createElement('a');
            waBtn.href = waLink('Hola Shalom Rent a Car, necesito ayuda para elegir un vehículo.');
            waBtn.target = '_blank';
            waBtn.rel = 'noopener noreferrer';
            waBtn.className = 'src-chat-card-btn is-wa';
            waBtn.innerHTML = ICONS.wa + '<span>WhatsApp</span>';
            actions.appendChild(waBtn);

            row.appendChild(actions);
        }

        messagesEl.appendChild(row);
        scrollToBottom();
        return row;
    }

    function appendTyping() {
        const row = document.createElement('div');
        row.className = 'src-chat-row is-bot';
        row.innerHTML = '<div class="src-chat-typing" aria-label="Escribiendo"><span></span><span></span><span></span></div>';
        messagesEl.appendChild(row);
        scrollToBottom();
        return row;
    }

    function buildVehicleCards(list) {
        const wrap = document.createElement('div');
        wrap.className = 'src-chat-cards';

        list.forEach(function (v) {
            const nombre = String(v.Vehiculo || 'Vehículo').trim();
            const tipo = String(v.Tipo || '').trim();
            const imgSrc = getImgSrc(v.Ruta_Imagen);

            const card = document.createElement('div');
            card.className = 'src-chat-card';

            const img = document.createElement('img');
            img.src = imgSrc;
            img.alt = nombre;
            img.loading = 'lazy';
            img.className = 'src-chat-card-img' + (!v.Ruta_Imagen ? ' is-fallback' : '');
            img.addEventListener('error', function () {
                if (img.dataset.fb === '1') return;
                img.dataset.fb = '1';
                img.src = LOGO_FALLBACK;
                img.classList.add('is-fallback');
            });

            const info = document.createElement('div');
            info.className = 'src-chat-card-info';
            info.innerHTML =
                '<p class="src-chat-card-name">' + esc(nombre) + '</p>' +
                (tipo ? '<span class="src-chat-card-type">' + esc(tipo) + '</span>' : '');

            const actions = document.createElement('div');
            actions.className = 'src-chat-card-actions';

            if (catalog && typeof catalog.openFichaByNombre === 'function') {
                const fichaBtn = document.createElement('button');
                fichaBtn.type = 'button';
                fichaBtn.className = 'src-chat-card-btn is-ficha';
                fichaBtn.textContent = 'Ver ficha';
                fichaBtn.addEventListener('click', function () {
                    setOpen(false);
                    catalog.openFichaByNombre(nombre).catch(function () {
                        if (typeof catalog.openModal === 'function') {
                            catalog.openModal('Todos', nombre);
                        }
                    });
                });
                actions.appendChild(fichaBtn);
            }

            const waBtn = document.createElement('a');
            waBtn.href = waLink(vehiculoWaMsg(v));
            waBtn.target = '_blank';
            waBtn.rel = 'noopener noreferrer';
            waBtn.className = 'src-chat-card-btn is-wa';
            waBtn.innerHTML = ICONS.wa + '<span>Rentar</span>';
            actions.appendChild(waBtn);

            card.appendChild(img);
            card.appendChild(info);
            card.appendChild(actions);
            wrap.appendChild(card);
        });

        return wrap;
    }

    async function getVehiculosSafe() {
        if (Array.isArray(cachedVehiculos) && cachedVehiculos.length > 0) {
            return cachedVehiculos;
        }
        try {
            if (catalog && typeof catalog.getVehiculos === 'function') {
                const list = await catalog.getVehiculos();
                if (Array.isArray(list)) {
                    cachedVehiculos = list;
                    return cachedVehiculos;
                }
            }
            if (catalog && typeof catalog.getDatabaseUrl === 'function') {
                const dbUrl = catalog.getDatabaseUrl();
                if (dbUrl) {
                    const res = await fetch(dbUrl + '/vehiculos.json');
                    if (res.ok) {
                        const data = await res.json();
                        cachedVehiculos = data
                            ? Object.values(data).filter(function (v) { return v && typeof v === 'object'; })
                            : [];
                        return cachedVehiculos;
                    }
                }
            }
        } catch (err) {
            console.warn('Chatbot: no se pudo precargar la flota:', err);
        }
        return [];
    }

    function compactFleet(list) {
        return (list || []).slice(0, 50).map(function (v) {
            return {
                nombre: String(v.Vehiculo || '').trim().slice(0, 80),
                tipo: String(v.Tipo || '').trim().slice(0, 50),
                motor: String(v.Motor_Traccion || '').trim().slice(0, 60),
                transmision: String(v.Transmision || '').trim().slice(0, 40),
                ac: String(v.Aire_Acondicionado || '').trim().slice(0, 30),
                color: String(v.Color || '').trim().slice(0, 30),
                estado: String(v.Estado || '').trim().slice(0, 30),
                caracteristicas: String(v.Caracteristicas || '').trim().slice(0, 120)
            };
        }).filter(function (v) { return Boolean(v.nombre); });
    }

    function formatFleetText(items) {
        if (!items.length) return '';
        let out = '';
        for (let i = 0; i < items.length; i++) {
            const v = items[i];
            const parts = [v.nombre];
            if (v.tipo) parts.push(v.tipo);
            if (v.transmision) parts.push(v.transmision);
            if (v.motor) parts.push(v.motor);
            if (v.ac) parts.push('A/C: ' + v.ac);
            if (v.color) parts.push('Color: ' + v.color);
            if (v.caracteristicas) parts.push(v.caracteristicas);
            if (v.estado && v.estado.toLowerCase() !== 'operativo') parts.push('Estado: ' + v.estado);
            const line = '- ' + parts.join(' | ');
            if (out.length + line.length + 1 > 3500) break;
            out += (out ? '\n' : '') + line;
        }
        return out;
    }

    function formatRecentHistory(history) {
        const recent = (history || []).slice(-4);
        if (!recent.length) return '';
        let out = '';
        for (let i = 0; i < recent.length; i++) {
            const turn = recent[i];
            const label = turn.role === 'user' ? 'Cliente' : 'Asistente';
            const snippet = String(turn.text || '').replace(/\s+/g, ' ').trim().slice(0, 220);
            if (!snippet) continue;
            const line = label + ': ' + snippet;
            if (out.length + line.length + 1 > 900) break;
            out += (out ? '\n' : '') + line;
        }
        return out;
    }

    function buildCompatibleMessage(userText, fleetText, history) {
        const sections = [
            'Instrucciones: Eres el asistente virtual de Shalom Rent a Car. Responde en español, breve, amable y en texto plano (sin asteriscos ni Markdown). No inventes precios, tarifas diarias, montos de depósito ni disponibilidad en tiempo real; indica que el precio y la disponibilidad final se confirman por WhatsApp ' + WA_DISPLAY + '.'
        ];

        sections.push('Información de la empresa:\n' + BUSINESS_INFO);

        if (fleetText) {
            sections.push(
                'Flota registrada (recomienda únicamente modelos exactos de esta lista; si algún vehículo indica estado distinto de operativo, acláralo):\n' +
                fleetText
            );
        }

        const recentText = formatRecentHistory(history);
        if (recentText) {
            sections.push('Conversación previa:\n' + recentText);
        }

        sections.push('Pregunta actual del cliente: ' + userText);
        return sections.join('\n\n');
    }

    function findMentionedVehiculos(replyText, list) {
        const normReply = normalize(replyText);
        if (!normReply || !Array.isArray(list) || !list.length) return [];

        const candidates = list
            .map(function (v) {
                return { v: v, norm: normalize(v.Vehiculo) };
            })
            .filter(function (item) { return item.norm.length >= 4; })
            .sort(function (a, b) { return b.norm.length - a.norm.length; });

        const matched = [];
        const usedNames = [];

        for (let i = 0; i < candidates.length; i++) {
            const item = candidates[i];
            const pattern = new RegExp('(?:^|[^a-z0-9])' + escapeRegExp(item.norm) + '(?:$|[^a-z0-9])');
            if (!pattern.test(normReply)) continue;
            const overlaps = usedNames.some(function (n) { return n.includes(item.norm); });
            if (overlaps) continue;
            usedNames.push(item.norm);
            matched.push(item.v);
            if (matched.length >= 3) break;
        }
        return matched;
    }

    function handleSubmit(e) {
        e.preventDefault();
        const text = (inputEl.value || '').trim();
        if (!text) return;
        inputEl.value = '';
        sendMessage(text);
    }

    async function sendMessage(rawText) {
        const text = String(rawText || '').trim();
        if (!text || isSending) return;

        isSending = true;
        sendBtn.disabled = true;
        inputEl.disabled = true;

        appendUserMessage(text);
        const typingRow = appendTyping();

        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timeoutId = controller
            ? setTimeout(function () { controller.abort(); }, CONFIG.timeoutMs)
            : null;

        try {
            const vehiculos = await getVehiculosSafe();
            const fleetArray = compactFleet(vehiculos);
            const fleetText = formatFleetText(fleetArray);
            const historySnapshot = conversationHistory.slice(-CONFIG.maxHistory);

            const payload = {
                message: CONFIG.sendFleetInMessage
                    ? buildCompatibleMessage(text, fleetText, historySnapshot)
                    : text,
                userMessage: text,
                fleet: fleetArray,
                history: historySnapshot
            };

            const fetchOpts = {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            };
            if (controller) fetchOpts.signal = controller.signal;

            const res = await fetch(CONFIG.apiUrl, fetchOpts);
            const data = await res.json().catch(function () { return {}; });

            if (!res.ok || !data || !data.reply) {
                throw new Error((data && data.error) || ('HTTP ' + res.status));
            }

            const reply = cleanPlainText(data.reply);
            typingRow.remove();

            conversationHistory.push({ role: 'user', text: text });
            conversationHistory.push({ role: 'model', text: reply });
            if (conversationHistory.length > CONFIG.maxHistory * 2) {
                conversationHistory = conversationHistory.slice(-CONFIG.maxHistory * 2);
            }

            const matched = findMentionedVehiculos(reply, vehiculos);
            appendBotMessage(reply, { matchedVehiculos: matched });
        } catch (err) {
            console.error('Error en chatbot Shalom:', err);
            typingRow.remove();
            appendBotMessage(
                'En este momento no pude conectarme con el asistente IA. Puedes abrir el catálogo o escribirnos directamente por WhatsApp al ' + WA_DISPLAY + '.',
                { showFallbackActions: true }
            );
        } finally {
            if (timeoutId) clearTimeout(timeoutId);
            isSending = false;
            sendBtn.disabled = false;
            inputEl.disabled = false;
            if (isOpen && window.innerWidth > 520) {
                inputEl.focus();
            }
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', buildUI);
    } else {
        buildUI();
    }
})();
