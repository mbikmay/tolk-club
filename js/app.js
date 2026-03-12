const API_URL = 'api.php';

// --- ВАШИ НАСТРОЙКИ ---
const VK_GROUP_ID_NUMBER = 229377488;
const TG_BOT_NAME = 'poetolk_bot';
// ----------------

let events = [];
let gallery = [];
let siteContent = {};
let currentFilter = 'all';
let observer = null;

// Окружение
const isVKApp = typeof window.vkBridge !== 'undefined' && (window.location.search.includes('vk_') || window.location.search.includes('vk_platform'));
const isTGApp = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData;

// Инициализация
if (isVKApp) {
    const header = document.querySelector('header');
    if (header) header.style.display = 'none';
    document.body.style.paddingTop = '10px';
    window.vkBridge.send('VKWebAppInit').catch(console.error);
}
if (isTGApp) {
    const header = document.querySelector('header');
    if (header) header.style.display = 'none';
    window.Telegram.WebApp.MainButton.hide();
}

async function loadData() {
    try {
        const [eventsRes, galleryRes, contentRes] = await Promise.all([
            fetch(`${API_URL}?action=getEvents`),
            fetch(`${API_URL}?action=getGallery`),
            fetch(`${API_URL}?action=getContent`)
        ]);

        events = await eventsRes.json();
        gallery = await galleryRes.json();
        siteContent = await contentRes.json();

        renderEvents();
        renderGallery();
        applyContent();
        checkUrlForEvent();

        if (isTGApp) {
            const user = window.Telegram.WebApp.initDataUnsafe.user;
            if (user && user.first_name) {
                const sub = document.getElementById('eventsSubtitle');
                if (sub) sub.textContent = `${user.first_name}, выбери своё и присоединяйся`;
            }
            const startParam = window.Telegram.WebApp.initDataUnsafe.start_param;
            if (startParam) setTimeout(() => openModal(parseInt(startParam)), 500);
        }
    } catch (error) {
        console.error(error);
        document.getElementById('eventsGrid').innerHTML = '<div class="col-span-full text-center py-16"><p>Ошибка загрузки</p></div>';
    }
}

function formatDescription(text) {
    if (!text) return '';
    let formatted = text
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/__(.+?)__/g, '<u>$1</u>')
        .replace(/\n/g, '<br>')
        .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" class="text-purple-600 hover:underline">$1</a>');
    return formatted;
}

function handleOutsideClick(event) {
    if (event.target.id === 'eventModal') {
        closeModal();
    }
}

async function openModal(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    // --- ЛОГИКА: ЕСТЬ ЛИ МЕСТА? ---
    // Если hideSpots = true, считаем что места есть (безлимит)
    // Если hideSpots = false, проверяем spotsLeft
    const hasSpots = event.hideSpots || event.spotsLeft > 0;

    let userName = '';
    let userContact = '';

    if (isTGApp) {
        const user = window.Telegram.WebApp.initDataUnsafe.user;
        if (user) {
            userName = user.first_name + (user.last_name ? ' ' + user.last_name : '');
            userContact = user.username ? '@' + user.username : '';
        }
    } else if (isVKApp) {
        try {
            const data = await window.vkBridge.send('VKWebAppGetUserInfo');
            if (data) userName = data.first_name + ' ' + data.last_name;
        } catch (e) { }
    }

    const modal = document.getElementById('modalContent');
    const isPaid = /\d/.test(event.price) && !event.price.toLowerCase().includes('бесплатно');
    // Если ссылка пустая - берем бота
    const registrationLink = event.registrationLink || `https://t.me/${TG_BOT_NAME}`;

    modal.innerHTML = `
        <div class="relative content-spacer">
            <div class="h-48 md:h-64 bg-gray-100 relative overflow-hidden">
                ${event.image
            ? `<img src="${event.image}" class="w-full h-full object-cover">`
            : `<div class="w-full h-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center"><span class="text-6xl">${event.emoji}</span></div>`
        }
                <button onclick="closeModal()" class="absolute top-4 right-4 w-8 h-8 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white backdrop-blur-sm transition z-20">✕</button>
            </div>
            
            <div class="p-6 md:p-8">
                <div class="flex flex-col gap-3 mb-6">
                    <div class="flex items-start justify-between">
                        <span class="px-3 py-1 bg-purple-100 text-purple-700 rounded-lg text-xs font-bold uppercase tracking-wide">
                            ${event.categoryLabel}
                        </span>
                        <div class="text-right">
                            <div class="text-purple-600 font-bold text-lg leading-none">${event.date}</div>
                            <div class="text-gray-400 text-sm">${event.time}</div>
                        </div>
                    </div>
                    
                    <h2 class="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">${event.title}</h2>
                    
                    <div class="flex items-start gap-2 text-gray-500 text-sm bg-gray-50 p-3 rounded-xl">
                        <span class="text-xl">📍</span>
                        <div>
                            <div class="font-semibold text-gray-900">${event.location}</div>
                            <div class="text-xs">${event.address}</div>
                        </div>
                    </div>
                </div>
                
                <div class="prose prose-purple text-gray-600 mb-8 whitespace-pre-line leading-relaxed">
                    ${formatDescription(event.description)}
                </div>

                <div class="flex items-center justify-between p-4 bg-purple-50 rounded-xl mb-8 border border-purple-100">
                    <div class="text-sm text-purple-800 font-medium">Стоимость участия</div>
                    <div class="font-bold text-purple-900 text-xl">${event.price}</div>
                </div>

                ${hasSpots ? `
                    <div id="regFormBlock" class="scroll-mt-4">
                        <h3 class="font-bold text-gray-900 mb-4 text-lg">Регистрация</h3>
                        
                        ${!isVKApp ? `
                            <form id="regForm" onsubmit="submitForm(event, ${event.id}, ${isPaid})">
                                <div class="space-y-4 mb-4">
                                    <div>
                                        <label class="block text-xs font-medium text-gray-500 mb-1 ml-1">Ваше имя</label>
                                        <input type="text" id="regName" value="${userName}" required class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition" placeholder="Как к вам обращаться?">
                                    </div>
                                    <div>
                                        <label class="block text-xs font-medium text-gray-500 mb-1 ml-1">Контакт для связи</label>
                                        <input type="text" id="regContact" value="${userContact}" required class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition" placeholder="${isTGApp ? '@username' : 'Телефон или Telegram'}">
                                    </div>
                                </div>
                                
                                <button type="submit" id="submitBtn" class="w-full btn-primary text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-purple-500/20 active:scale-95 transition-transform mb-4">
                                    ${isPaid ? 'ПОДАТЬ ЗАЯВКУ' : 'ЗАПИСАТЬСЯ'}
                                </button>
                            </form>
                        ` : `
                            <div class="text-sm text-gray-500 mb-4">
                                Нажмите кнопку "Записаться" ниже, чтобы оформить заявку через ВКонтакте.
                            </div>
                        `}

                        ${!isTGApp && !isVKApp ? `
                            <div class="text-center">
                                <div class="relative flex py-2 items-center mb-4"><div class="flex-grow border-t border-gray-200"></div><span class="flex-shrink-0 mx-4 text-gray-400 text-xs">ИЛИ</span><div class="flex-grow border-t border-gray-200"></div></div>
                                <a href="${registrationLink}" target="_blank" class="block w-full py-3.5 bg-blue-50 text-blue-600 rounded-xl font-bold hover:bg-blue-100 transition flex items-center justify-center gap-2">
                                    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.161c-.18 1.897-.962 6.502-1.359 8.627-.168.9-.5 1.201-.82 1.23-.697.064-1.226-.461-1.901-.903-1.056-.692-1.653-1.123-2.678-1.799-1.185-.781-.417-1.21.258-1.911.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.139-5.062 3.345-.479.329-.913.489-1.302.481-.428-.008-1.252-.241-1.865-.44-.752-.244-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.831-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635.099-.002.321.023.465.141.121.1.154.234.17.331.015.098.034.322.019.496z"/></svg>
                                    Записаться через Telegram
                                </a>
                            </div>
                        ` : ''}
                    </div>
                ` : `
                    <div class="text-center py-8 bg-gray-50 rounded-2xl border border-gray-100">
                        <div class="text-3xl mb-2">🚫</div>
                        <div class="text-gray-900 font-bold mb-1">Регистрация закрыта</div>
                        <div class="text-sm text-gray-500">К сожалению, места закончились</div>
                    </div>
                `}
            </div>
            
            <div id="stickyFooter" class="sticky-footer">
                <button onclick="${hasSpots ? 'scrollToForm()' : ''}" 
                        class="w-full py-4 rounded-xl font-bold text-lg shadow-lg transition-transform ${hasSpots ? 'btn-primary text-white active:scale-95' : 'btn-disabled'}"
                        ${!hasSpots ? 'disabled' : ''}>
                    ${hasSpots ? (isPaid ? 'ПОДАТЬ ЗАЯВКУ' : 'ЗАПИСАТЬСЯ') : 'МЕСТ НЕТ'}
                </button>
            </div>
        </div>
    `;

    document.getElementById('eventModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    if (hasSpots) {
        initScrollObserver();
    }
}

function initScrollObserver() {
    const formBlock = document.getElementById('regFormBlock');
    const stickyFooter = document.getElementById('stickyFooter');

    if (formBlock && stickyFooter) {
        if (observer) observer.disconnect();

        observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    stickyFooter.classList.add('hide');
                } else {
                    stickyFooter.classList.remove('hide');
                }
            });
        }, { threshold: 0.1 });

        observer.observe(formBlock);
    }
}

function scrollToForm() {
    if (isVKApp) {
        const title = document.querySelector('#modalContent h2').innerText;
        const event = events.find(e => e.title === title);
        const isPaid = /\d/.test(event.price) && !event.price.toLowerCase().includes('бесплатно');
        submitForm(new Event('submit'), event.id, isPaid);
    } else {
        const formBlock = document.getElementById('regFormBlock');
        if (formBlock) {
            formBlock.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => document.getElementById('regName').focus(), 500);
        }
    }
}

async function submitForm(e, eventId, isPaid) {
    if (e) e.preventDefault();

    const btns = document.querySelectorAll('button[type="submit"], .sticky-footer button');
    btns.forEach(b => {
        b.dataset.originalText = b.textContent;
        b.disabled = true;
        b.textContent = "Отправка...";
    });

    let name = '', contact = '';

    if (!isVKApp) {
        name = document.getElementById('regName').value.trim();
        contact = document.getElementById('regContact').value.trim();
        if (!name || !contact) {
            alert('Пожалуйста, заполните имя и контакт');
            btns.forEach(b => { b.disabled = false; b.textContent = b.dataset.originalText; });
            return;
        }
    } else {
        const params = new URLSearchParams(window.location.search);
        const vkUserId = params.get('vk_user_id');
        name = "Пользователь VK";
        contact = "id" + (vkUserId || "unknown");
    }

    try {
        let vkUserId = null;
        if (isVKApp) {
            try {
                const allow = await window.vkBridge.send('VKWebAppAllowMessagesFromGroup', { group_id: VK_GROUP_ID_NUMBER, key: "form_reg" });
                if (allow.result) {
                    const params = new URLSearchParams(window.location.search);
                    vkUserId = params.get('vk_user_id');
                }
            } catch (err) { console.log('VK Allow denied'); }
        }

        const res = await fetch(`${API_URL}?action=saveParticipant`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                eventId: eventId,
                name: name,
                contact: contact,
                paymentStatus: 'pending',
                note: isVKApp ? 'VK Mini App' : (isTGApp ? 'TG Mini App' : 'Сайт')
            })
        });

        const data = await res.json();

        if (data.success) {
            if (isVKApp && vkUserId) {
                fetch(`${API_URL}?action=sendVkNotification`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ vkUserId: parseInt(vkUserId), eventId: eventId })
                });
            }
            const event = events.find(e => e.id === eventId);
            showTicket(event, isPaid);
        } else {
            alert('Ошибка сохранения. Попробуйте еще раз.');
            btns.forEach(b => { b.disabled = false; b.textContent = b.dataset.originalText; });
        }

    } catch (error) {
        console.error(error);
        alert('Ошибка сети');
        btns.forEach(b => { b.disabled = false; b.textContent = b.dataset.originalText; });
    }
}

function showTicket(event, isPaid) {
    let messengerLink = event.registrationLink || `https://t.me/${TG_BOT_NAME}`;
    let messengerName = "Telegram";

    if (isVKApp) {
        messengerLink = `https://vk.com/im?sel=-${VK_GROUP_ID_NUMBER}`;
        messengerName = "ВКонтакте";
    }

    const titleText = isPaid ? "Заявка принята" : "Вы записаны!";
    let subText = "";

    if (isTGApp) {
        subText = "Нажмите кнопку ниже, чтобы получить билет в Telegram.";
    } else {
        subText = isPaid
            ? `Мы свяжемся с вами для подтверждения. Проверьте ${messengerName}, там информация об оплате.`
            : `Ждем вас на мероприятии! Подробности отправлены в ${messengerName}.`;
    }

    const buttonText = "ПОЛУЧИТЬ БИЛЕТ";

    const ticketHtml = `
        <div class="p-6 md:p-8 flex flex-col items-center justify-center min-h-[50vh] bg-gray-50 pb-24">
            <div class="w-full bg-white p-6 rounded-2xl shadow-xl border border-gray-100 relative overflow-hidden ticket-container">
                <div class="ticket-notch ticket-notch-l bg-gray-50"></div>
                <div class="ticket-notch ticket-notch-r bg-gray-50"></div>

                <div class="text-center mb-6">
                    <div class="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3 text-3xl">✓</div>
                    <h2 class="text-2xl font-bold text-gray-900">${titleText}</h2>
                    <p class="text-sm text-gray-500 mt-2 px-2">${subText}</p>
                </div>

                <div class="bg-gray-50 rounded-xl p-4 mb-6 text-center border border-gray-100">
                    <div class="font-bold text-gray-900 text-lg mb-1">${event.title}</div>
                    <div class="text-purple-600 font-medium">${event.date}, ${event.time}</div>
                </div>

                <a href="${messengerLink}" target="_blank" class="block w-full btn-primary text-white py-3 rounded-xl font-bold text-center">
                    ${buttonText}
                </a>
                
                <button onclick="closeModal()" class="w-full mt-4 py-2 text-gray-400 text-sm hover:text-gray-600">Закрыть окно</button>
            </div>
        </div>
    `;

    document.getElementById('modalContent').innerHTML = ticketHtml;
    const footer = document.querySelector('.sticky-footer');
    if (footer) footer.style.display = 'none';

    if (isVKApp && window.vkBridge) window.vkBridge.send("VKWebAppTapticImpactOccurred", { "style": "success" });
    if (window.Telegram?.WebApp?.HapticFeedback) window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
}

function closeModal() {
    document.getElementById('eventModal').classList.add('hidden');
    document.body.style.overflow = '';
    if (observer) observer.disconnect();
}
function closeGalleryModal() { document.getElementById('galleryModal').classList.add('hidden'); }

// Render Helpers
function renderEvents() {
    const grid = document.getElementById('eventsGrid');
    const visibleEvents = events;
    const filteredEvents = currentFilter === 'all' ? visibleEvents : visibleEvents.filter(e => e.category === currentFilter);
    if (filteredEvents.length === 0) { grid.innerHTML = `<div class="col-span-full text-center py-16"><p class="text-gray-500">Пока пусто</p></div>`; return; }
    grid.innerHTML = filteredEvents.map(event => {
        const gradient = { 'poetry': 'from-purple-500 to-indigo-600', 'networking': 'from-blue-400 to-cyan-500' }[event.category] || 'from-gray-400 to-gray-500';
        return `
        <div class="bg-white rounded-2xl overflow-hidden card-hover cursor-pointer border border-gray-100 flex flex-col h-full" onclick="openModal(${event.id})">
            <div class="h-40 relative overflow-hidden">
                ${event.image ? `<img src="${event.image}" loading="lazy" class="w-full h-full object-cover">` : `<div class="w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center"><span class="text-5xl drop-shadow-lg">${event.emoji || '📅'}</span></div>`}
            </div>
            <div class="p-5 flex flex-col flex-1">
                <div class="flex gap-2 mb-2"><span class="tag px-2 py-1 rounded text-xs font-bold text-purple-700 uppercase">${event.categoryLabel}</span></div>
                <h3 class="text-lg font-bold text-gray-900 mb-2 line-clamp-2">${event.title}</h3>
                <div class="mt-auto pt-4 border-t border-gray-100 flex justify-between items-center">
                    <div class="font-bold text-purple-600">${event.price}</div>
                    <span class="text-sm text-gray-400 flex items-center gap-1">Подробнее →</span>
                </div>
            </div>
        </div>`;
    }).join('');
}
function filterEvents(cat) {
    currentFilter = cat;
    document.querySelectorAll('.filter-btn').forEach(b => { b.classList.remove('active', 'text-white'); b.classList.add('bg-gray-100', 'text-gray-600'); });
    document.querySelector(`[data-filter="${cat}"]`).classList.add('active', 'text-white');
    document.querySelector(`[data-filter="${cat}"]`).classList.remove('bg-gray-100', 'text-gray-600');
    renderEvents();
}
function renderGallery() {
    const grid = document.getElementById('galleryGrid');
    if (gallery.length === 0) return;
    grid.innerHTML = gallery.map(img => `<div class="aspect-square rounded-xl overflow-hidden cursor-pointer hover:scale-105 transition" onclick="document.getElementById('galleryModal').classList.remove('hidden');document.getElementById('galleryModalImg').src='${img}'"><img src="${img}" class="w-full h-full object-cover"></div>`).join('');
}
function applyContent() {
    document.getElementById('heroSubtitleText').textContent = siteContent.heroSubtitle;
    document.getElementById('aboutTextContent').textContent = siteContent.aboutText;
}
function checkUrlForEvent() {
    const id = new URLSearchParams(window.location.search).get('event');
    if (id) setTimeout(() => openModal(parseInt(id)), 500);
}
loadData();
