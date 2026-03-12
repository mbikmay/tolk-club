const API_URL = 'api.php';
let events = [];
let gallery = [];
let siteContent = {};
let currentEventImage = null;
let currentParticipantsEventId = null;

async function login(e) {
    e.preventDefault();
    const password = document.getElementById('passwordInput').value;
    try {
        const res = await fetch(`${API_URL}?action=login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password })
        });
        const data = await res.json();
        if (data.success) {
            sessionStorage.setItem('tolkAdminLoggedIn', 'true');
            sessionStorage.setItem('tolkAdminPassword', password);
            showAdminPanel();
        } else { document.getElementById('loginError').classList.remove('hidden'); }
    } catch (error) { showToast('Ошибка сервера', 'error'); }
}

function logout() { sessionStorage.removeItem('tolkAdminLoggedIn'); location.reload(); }
function showAdminPanel() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('adminPanel').classList.remove('hidden');
    loadData();
}

async function loadData() {
    try {
        const [eventsRes, galleryRes, contentRes] = await Promise.all([
            fetch(`${API_URL}?action=getEvents&showHidden=true`),
            fetch(`${API_URL}?action=getGallery`),
            fetch(`${API_URL}?action=getContent`)
        ]);
        events = await eventsRes.json();
        gallery = await galleryRes.json();
        siteContent = await contentRes.json();
        renderEventsList();
        renderGalleryAdmin();
        loadContentToForm();
    } catch (error) { showToast('Ошибка загрузки данных', 'error'); }
}

function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active'); btn.classList.add('bg-white', 'text-gray-600');
    });
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.querySelector(`[data-tab="${tab}"]`).classList.remove('bg-white', 'text-gray-600');
    document.querySelectorAll('.tab-content').forEach(content => content.classList.add('hidden'));
    document.getElementById(`${tab}Tab`).classList.remove('hidden');
}

function renderEventsList() {
    const list = document.getElementById('eventsList');
    if (!Array.isArray(events) || events.length === 0) {
        list.innerHTML = '<div class="text-center py-16 bg-white rounded-2xl"><p class="text-gray-400">Мероприятий пока нет</p></div>';
        return;
    }
    list.innerHTML = events.map(event => {
        const isHidden = event.hidden;
        const participantsCount = event.participants ? event.participants.length : 0;
        return `
        <div class="bg-white rounded-2xl p-5 ${isHidden ? 'opacity-60' : ''}">
            <div class="flex items-center gap-4">
                <div class="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center text-3xl overflow-hidden flex-shrink-0">
                    ${event.image ? `<img src="${event.image}" class="w-full h-full object-cover">` : event.emoji || '🎤'}
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2">
                        <h4 class="font-semibold text-gray-900 truncate">${event.title}</h4>
                        ${isHidden ? '<span class="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">Скрыто</span>' : ''}
                    </div>
                    <p class="text-sm text-gray-500">${event.date}, ${event.time} • ${event.location}</p>
                    <p class="text-sm text-purple-600 font-medium">${event.price}</p>
                </div>
                <div class="flex gap-2 flex-shrink-0">
                    <div class="drag-handle w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 cursor-grab hover:bg-gray-200 transition" title="Перетащить"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8h16M4 16h16"/></svg></div>
                    <button onclick="copyEventLink(${event.id})" class="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition" title="Копировать"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/></svg></button>
                    <button onclick="toggleEventVisibility(${event.id})" class="w-10 h-10 rounded-xl ${isHidden ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-500'} flex items-center justify-center hover:bg-yellow-100 hover:text-yellow-600 transition"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">${isHidden ? '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>' : '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>'}</svg></button>
                    <button onclick="openParticipants(${event.id})" class="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 hover:text-green-600 hover:bg-green-50 transition relative"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>${participantsCount > 0 ? `<span class="absolute -top-1 -right-1 w-5 h-5 bg-green-500 text-white text-xs rounded-full flex items-center justify-center">${participantsCount}</span>` : ''}</button>
                    <button onclick="editEvent(${event.id})" class="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 hover:text-purple-600 hover:bg-purple-50 transition"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg></button>
                    <button onclick="deleteEvent(${event.id})" class="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50 transition"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>
                </div>
            </div>
        </div>
    `}).join('');
}

function openEventEditor(eventId = null) {
    document.getElementById('eventEditorTitle').textContent = eventId ? 'Редактировать' : 'Новое мероприятие';
    document.getElementById('eventForm').reset();
    document.getElementById('eventId').value = eventId || '';
    currentEventImage = null;
    document.getElementById('imagePreview').classList.add('hidden');
    document.getElementById('uploadPlaceholder').classList.remove('hidden');

    if (eventId) {
        const event = events.find(e => e.id == eventId);
        if (event) {
            document.getElementById('eventTitle').value = event.title;
            document.getElementById('eventDescription').value = event.description || '';
            document.getElementById('eventDate').value = event.date;
            document.getElementById('eventTime').value = event.time;
            document.getElementById('eventCategory').value = event.category;
            document.getElementById('eventLocation').value = event.location;
            document.getElementById('eventAddress').value = event.address;
            document.getElementById('eventPrice').value = event.price;
            document.getElementById('eventPriceNote').value = event.priceNote || '';
            document.getElementById('eventSpots').value = event.spots;
            document.getElementById('eventSpotsLeft').value = event.spotsLeft;
            document.getElementById('eventEmoji').value = event.emoji || '🎤';
            document.getElementById('eventRegistrationLink').value = event.registrationLink || '';
            document.getElementById('eventVkLink').value = event.vkLink || '';
            document.getElementById('eventVkMessage').value = event.vkMessage || '';
            document.getElementById('eventVkBtnText').value = event.vkBtnText || '';
            document.getElementById('eventVkMsg2').value = event.vkMsg2 || '';
            document.getElementById('eventHideSpots').checked = event.hideSpots || false; // Галочка

            if (event.image) {
                currentEventImage = event.image;
                document.getElementById('previewImg').src = event.image;
                document.getElementById('imagePreview').classList.remove('hidden');
                document.getElementById('uploadPlaceholder').classList.add('hidden');
            }
        }
    }
    document.getElementById('eventEditorModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeEventEditor() {
    document.getElementById('eventEditorModal').classList.add('hidden');
    document.body.style.overflow = '';
}
function editEvent(eventId) { openEventEditor(eventId); }

async function deleteEvent(eventId) {
    if (!confirm('Удалить это мероприятие?')) return;
    try {
        await fetch(`${API_URL}?action=deleteEvent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: eventId })
        });
        await loadData();
        showToast('Мероприятие удалено');
    } catch (error) { showToast('Ошибка удаления', 'error'); }
}

async function toggleEventVisibility(eventId) {
    try {
        await fetch(`${API_URL}?action=toggleEventVisibility`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: eventId })
        });
        await loadData();
        showToast('Видимость изменена');
    } catch (error) { showToast('Ошибка', 'error'); }
}

function copyEventLink(eventId) {
    const url = `${window.location.origin}/index.html?event=${eventId}`;
    navigator.clipboard.writeText(url);
    showToast('Ссылка скопирована');
}

function selectEmoji(emoji) {
    document.getElementById('eventEmoji').value = emoji;
    document.querySelectorAll('.emoji-btn').forEach(btn => {
        btn.classList.remove('ring-2', 'ring-purple-500', 'bg-purple-100');
        if (btn.textContent === emoji) btn.classList.add('ring-2', 'ring-purple-500', 'bg-purple-100');
    });
}

function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { showToast('Файл слишком большой', 'error'); return; }
    const reader = new FileReader();
    reader.onload = function (event) {
        const img = new Image();
        img.onload = function () {
            const canvas = document.createElement('canvas');
            const maxSize = 800;
            let width = img.width, height = img.height;
            if (width > height && width > maxSize) { height = (height * maxSize) / width; width = maxSize; }
            else if (height > maxSize) { width = (width * maxSize) / height; height = maxSize; }
            canvas.width = width; canvas.height = height;
            canvas.getContext('2d').drawImage(img, 0, 0, width, height);
            currentEventImage = canvas.toDataURL('image/jpeg', 0.7);
            document.getElementById('previewImg').src = currentEventImage;
            document.getElementById('imagePreview').classList.remove('hidden');
            document.getElementById('uploadPlaceholder').classList.add('hidden');
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

function clearEventImage(e) {
    e.stopPropagation();
    currentEventImage = null;
    document.getElementById('previewImg').src = '';
    document.getElementById('imagePreview').classList.add('hidden');
    document.getElementById('uploadPlaceholder').classList.remove('hidden');
}

function insertTag(tag) {
    const textarea = document.getElementById('eventVkMessage');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const before = text.substring(0, start);
    const after = text.substring(end, text.length);
    textarea.value = before + tag + after;
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = start + tag.length;
}

document.getElementById('eventForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const categoryLabels = { 'poetry': 'Поэзия', 'networking': 'Нетворкинг', 'workshop': 'Мастер-класс' };
    let regLink = document.getElementById('eventRegistrationLink').value.trim();
    let vkLink = document.getElementById('eventVkLink').value.trim();

    if (regLink) { while (regLink.startsWith('/')) { regLink = regLink.substring(1); } if (!regLink.startsWith('http')) regLink = 'https://' + regLink; }
    if (vkLink) { while (vkLink.startsWith('/')) { vkLink = vkLink.substring(1); } if (!vkLink.startsWith('http')) vkLink = 'https://' + vkLink; }

    const eventId = document.getElementById('eventId').value;
    const eventData = {
        id: eventId ? parseInt(eventId) : null,
        title: document.getElementById('eventTitle').value,
        description: document.getElementById('eventDescription').value,
        date: document.getElementById('eventDate').value,
        time: document.getElementById('eventTime').value,
        category: document.getElementById('eventCategory').value,
        categoryLabel: categoryLabels[document.getElementById('eventCategory').value],
        location: document.getElementById('eventLocation').value,
        address: document.getElementById('eventAddress').value,
        price: document.getElementById('eventPrice').value,
        priceNote: document.getElementById('eventPriceNote').value,
        spots: parseInt(document.getElementById('eventSpots').value) || 30,
        spotsLeft: parseInt(document.getElementById('eventSpotsLeft').value) || 30,
        emoji: document.getElementById('eventEmoji').value || '🎤',
        image: currentEventImage,
        registrationLink: regLink,
        vkLink: vkLink,
        vkMessage: document.getElementById('eventVkMessage').value.trim(),
        vkBtnText: document.getElementById('eventVkBtnText').value.trim(),
        vkMsg2: document.getElementById('eventVkMsg2').value.trim(),
        hideSpots: document.getElementById('eventHideSpots').checked // Галочка
    };

    try {
        await fetch(`${API_URL}?action=saveEvent`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(eventData)
        });
        await loadData();
        closeEventEditor();
        showToast(eventId ? 'Мероприятие обновлено' : 'Мероприятие добавлено');
    } catch (error) { showToast('Ошибка сохранения', 'error'); }
});

// Gallery & Participants logic kept same as previous (omitted for brevity but assumed present)
function renderGalleryAdmin() {
    const grid = document.getElementById('galleryGrid');
    const emptyState = document.getElementById('emptyGalleryAdmin');
    if (!Array.isArray(gallery) || gallery.length === 0) { grid.classList.add('hidden'); emptyState.classList.remove('hidden'); return; }
    grid.classList.remove('hidden'); emptyState.classList.add('hidden');
    grid.innerHTML = gallery.map((img, index) => `<div class="relative group aspect-square rounded-xl overflow-hidden"><img src="${img}" class="w-full h-full object-cover"><button onclick="deleteGalleryImage('${img.replace(/'/g, "\\'")}')" class="absolute top-2 right-2 w-8 h-8 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition flex items-center justify-center"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button></div>`).join('');
}
async function handleGalleryUpload(e) {
    const files = e.target.files;
    for (const file of files) {
        if (file.size > 5 * 1024 * 1024) continue;
        const reader = new FileReader();
        reader.onload = async function (event) {
            await fetch(`${API_URL}?action=addGalleryImage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: event.target.result }) });
            await loadData();
        };
        reader.readAsDataURL(file);
    }
    showToast('Фото добавлены');
}
async function deleteGalleryImage(image) {
    if (!confirm('Удалить?')) return;
    await fetch(`${API_URL}?action=deleteGalleryImage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image }) });
    await loadData();
    showToast('Удалено');
}
const galleryZone = document.getElementById('galleryUploadZone');
galleryZone.addEventListener('click', () => document.getElementById('galleryInput').click());
galleryZone.addEventListener('dragover', e => { e.preventDefault(); galleryZone.classList.add('dragover'); });
galleryZone.addEventListener('dragleave', () => galleryZone.classList.remove('dragover'));
galleryZone.addEventListener('drop', e => { e.preventDefault(); galleryZone.classList.remove('dragover'); document.getElementById('galleryInput').files = e.dataTransfer.files; handleGalleryUpload({ target: { files: e.dataTransfer.files } }); });

function loadContentToForm() {
    if (!siteContent) return;
    document.getElementById('heroSubtitle').value = siteContent.heroSubtitle || '';
    document.getElementById('aboutText').value = siteContent.aboutText || '';
    document.getElementById('statEvents').value = siteContent.statEvents || '';
    document.getElementById('statParticipants').value = siteContent.statParticipants || '';
    document.getElementById('statLocations').value = siteContent.statLocations || '';
    document.getElementById('statInspiration').value = siteContent.statInspiration || '';
    document.getElementById('socialTelegram').value = siteContent.socialTelegram || '';
    document.getElementById('socialVK').value = siteContent.socialVK || '';
    const check = (id, key) => { const val = siteContent[key]; document.getElementById(id).checked = (val !== '0' && val !== 'false'); };
    check('showHero', 'showHero'); check('showEvents', 'showEvents'); check('showGallery', 'showGallery'); check('showAbout', 'showAbout'); check('showStats', 'showStats'); check('showContact', 'showContact');
}
async function saveContent() {
    const content = {
        showHero: document.getElementById('showHero').checked ? '1' : '0', showEvents: document.getElementById('showEvents').checked ? '1' : '0',
        showGallery: document.getElementById('showGallery').checked ? '1' : '0', showAbout: document.getElementById('showAbout').checked ? '1' : '0',
        showStats: document.getElementById('showStats').checked ? '1' : '0', showContact: document.getElementById('showContact').checked ? '1' : '0',
        heroSubtitle: document.getElementById('heroSubtitle').value, aboutText: document.getElementById('aboutText').value,
        statEvents: document.getElementById('statEvents').value, statParticipants: document.getElementById('statParticipants').value,
        statLocations: document.getElementById('statLocations').value, statInspiration: document.getElementById('statInspiration').value,
        socialTelegram: document.getElementById('socialTelegram').value, socialVK: document.getElementById('socialVK').value
    };
    await fetch(`${API_URL}?action=saveContent`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(content) });
    showToast('Сохранено');
}

// Participants logic
function openParticipants(eventId) {
    currentParticipantsEventId = eventId;
    const event = events.find(e => e.id == eventId);
    if (!event) return;
    document.getElementById('participantsEventTitle').textContent = event.title;
    clearParticipantForm();
    renderParticipantsList(event);
    document.getElementById('participantsModal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}
function closeParticipants() { document.getElementById('participantsModal').classList.add('hidden'); document.body.style.overflow = ''; }
function clearParticipantForm() {
    document.getElementById('newParticipantName').value = '';
    document.getElementById('newParticipantContact').value = '';
    document.getElementById('newParticipantTicketPrice').value = '';
    document.getElementById('newParticipantPaymentStatus').value = 'paid';
    document.getElementById('newParticipantNote').value = '';
    document.getElementById('editParticipantId').value = '';
    document.getElementById('participantFormTitle').textContent = 'Добавить участника';
    document.getElementById('participantSaveBtn').textContent = 'Добавить';
    document.getElementById('cancelEditBtn').classList.add('hidden');
}
function renderParticipantsList(event) {
    const participants = event.participants || [];
    const list = document.getElementById('participantsList');
    const emptyState = document.getElementById('emptyParticipants');
    const summary = document.getElementById('participantsSummary');
    document.getElementById('participantsCount').textContent = `${participants.length} чел.`;
    let paidCount = 0, pendingCount = 0, totalAmount = 0;
    participants.forEach(p => {
        const price = parseFloat(p.ticketPrice || p.ticket_price) || 0;
        const status = p.paymentStatus || p.payment_status;
        if (status === 'paid') { paidCount++; totalAmount += price; }
        else if (status === 'pending') { pendingCount++; }
        else { paidCount++; }
    });
    if (participants.length > 0) {
        summary.classList.remove('hidden');
        document.getElementById('summaryPaidCount').textContent = paidCount;
        document.getElementById('summaryPendingCount').textContent = pendingCount;
        document.getElementById('summaryTotalAmount').textContent = totalAmount.toLocaleString('ru-RU') + ' ₽';
    } else { summary.classList.add('hidden'); }
    if (participants.length === 0) { list.classList.add('hidden'); emptyState.classList.remove('hidden'); return; }
    list.classList.remove('hidden'); emptyState.classList.add('hidden');
    const statusLabels = { 'paid': { text: 'Оплачено', class: 'bg-green-100 text-green-700' }, 'pending': { text: 'Ожидает', class: 'bg-yellow-100 text-yellow-700' }, 'free': { text: 'Бесплатно', class: 'bg-blue-100 text-blue-700' } };
    list.innerHTML = participants.map(p => {
        const status = statusLabels[p.paymentStatus || p.payment_status] || statusLabels['pending'];
        const price = p.ticketPrice || p.ticket_price;
        return `<div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl"><div class="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 flex items-center justify-center text-white font-medium text-sm flex-shrink-0">${p.name.charAt(0).toUpperCase()}</div><div class="flex-1 min-w-0"><div class="flex items-center gap-2 flex-wrap"><span class="font-medium text-gray-900">${p.name}</span><span class="text-xs px-2 py-0.5 rounded-full ${status.class}">${status.text}</span>${price ? `<span class="text-xs text-gray-500">${price} ₽</span>` : ''}</div><div class="text-sm text-gray-500">${p.contact || 'Нет контакта'}</div>${p.note ? `<div class="text-xs text-gray-400 mt-0.5">${p.note}</div>` : ''}</div><div class="flex gap-1 flex-shrink-0"><button onclick="editParticipant(${p.id})" class="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-purple-500 transition"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg></button><button onclick="removeParticipant(${p.id})" class="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-red-500 transition"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button></div></div>`;
    }).join('');
}
function editParticipant(participantId) {
    const event = events.find(e => e.id === currentParticipantsEventId);
    if (!event || !event.participants) return;
    const p = event.participants.find(p => p.id === participantId);
    if (!p) return;
    document.getElementById('newParticipantName').value = p.name || '';
    document.getElementById('newParticipantContact').value = p.contact || '';
    document.getElementById('newParticipantTicketPrice').value = p.ticketPrice || p.ticket_price || '';
    document.getElementById('newParticipantPaymentStatus').value = p.paymentStatus || p.payment_status || 'paid';
    document.getElementById('newParticipantNote').value = p.note || '';
    document.getElementById('editParticipantId').value = participantId;
    document.getElementById('participantFormTitle').textContent = 'Редактировать';
    document.getElementById('participantSaveBtn').textContent = 'Сохранить';
    document.getElementById('cancelEditBtn').classList.remove('hidden');
}
function cancelEditParticipant() { clearParticipantForm(); }
async function saveParticipant() {
    const name = document.getElementById('newParticipantName').value.trim();
    if (!name) { showToast('Введите имя', 'error'); return; }
    const editId = document.getElementById('editParticipantId').value;
    const data = { id: editId ? parseInt(editId) : null, eventId: currentParticipantsEventId, name, contact: document.getElementById('newParticipantContact').value.trim(), ticketPrice: document.getElementById('newParticipantTicketPrice').value.trim(), paymentStatus: document.getElementById('newParticipantPaymentStatus').value, note: document.getElementById('newParticipantNote').value.trim() };
    try { await fetch(`${API_URL}?action=saveParticipant`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); await loadData(); const event = events.find(e => e.id === currentParticipantsEventId); if (event) renderParticipantsList(event); clearParticipantForm(); showToast(editId ? 'Участник обновлён' : 'Участник добавлен'); } catch (error) { showToast('Ошибка сохранения', 'error'); }
}
async function removeParticipant(participantId) {
    if (!confirm('Удалить?')) return;
    try { await fetch(`${API_URL}?action=deleteParticipant`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: participantId }) }); await loadData(); const event = events.find(e => e.id === currentParticipantsEventId); if (event) renderParticipantsList(event); showToast('Удалено'); } catch (error) { showToast('Ошибка удаления', 'error'); }
}
async function changePassword() {
    const current = document.getElementById('currentPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirm = document.getElementById('confirmPassword').value;
    if (newPass.length < 4 || newPass !== confirm) { showToast('Ошибка пароля', 'error'); return; }
    try { const res = await fetch(`${API_URL}?action=changePassword`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword: current, newPassword: newPass }) }); const data = await res.json(); if (data.success) { document.getElementById('currentPassword').value = ''; document.getElementById('newPassword').value = ''; document.getElementById('confirmPassword').value = ''; showToast('Пароль изменён'); } else { showToast(data.error || 'Ошибка', 'error'); } } catch (error) { showToast('Ошибка', 'error'); }
}
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast bg-white rounded-xl shadow-lg p-4 flex items-center gap-3 border ${type === 'success' ? 'border-green-200' : 'border-red-200'}`;
    toast.innerHTML = `<div class="w-8 h-8 rounded-full ${type === 'success' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'} flex items-center justify-center font-bold">${type === 'success' ? '✓' : '✕'}</div><span class="text-gray-700 font-medium">${message}</span>`;
    container.appendChild(toast); setTimeout(() => toast.remove(), 3000);
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeEventEditor(); closeParticipants(); } if (e.target.id === 'eventDescription') { if (e.ctrlKey || e.metaKey) { if (e.key === 'b') { e.preventDefault(); formatText('bold'); } if (e.key === 'i') { e.preventDefault(); formatText('italic'); } if (e.key === 'u') { e.preventDefault(); formatText('underline'); } } } });
function formatText(type) {
    const textarea = document.getElementById('eventDescription');
    const start = textarea.selectionStart; const end = textarea.selectionEnd; const text = textarea.value;
    let before = '', after = '', insert = '';
    switch (type) { case 'bold': before = '**'; after = '**'; break; case 'italic': before = '*'; after = '*'; break; case 'underline': before = '__'; after = '__'; break; case 'link': const url = prompt('URL:'); if (url) { before = '['; after = `](${url})`; } else return; break; case 'list': insert = '\n• '; break; }
    if (insert) { textarea.value = text.substring(0, start) + insert + text.substring(end); textarea.selectionStart = textarea.selectionEnd = start + insert.length; }
    else { textarea.value = text.substring(0, start) + before + (text.substring(start, end) || 'текст') + after + text.substring(end); }
    textarea.focus();
}
let draggedItem = null; let orderChanged = false;
function initDragAndDrop() {
    const list = document.getElementById('eventsList'); const items = list.querySelectorAll('.bg-white.rounded-2xl');
    items.forEach((item, index) => { item.setAttribute('draggable', 'true'); item.dataset.index = index; item.addEventListener('dragstart', (e) => { draggedItem = item; item.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; }); item.addEventListener('dragend', () => { item.classList.remove('dragging'); draggedItem = null; }); item.addEventListener('dragover', (e) => { e.preventDefault(); if (draggedItem && draggedItem !== item) { const rect = item.getBoundingClientRect(); const midY = rect.top + rect.height / 2; if (e.clientY < midY) item.parentNode.insertBefore(draggedItem, item); else item.parentNode.insertBefore(draggedItem, item.nextSibling); orderChanged = true; document.getElementById('saveOrderBtn').classList.remove('hidden'); } }); });
}
async function saveEventOrder() {
    const list = document.getElementById('eventsList'); const items = list.querySelectorAll('.bg-white.rounded-2xl'); const orders = [];
    items.forEach((item, index) => { const editBtn = item.querySelector('button[onclick^="editEvent"]'); if (editBtn) { const match = editBtn.getAttribute('onclick').match(/editEvent\((\d+)\)/); if (match) orders.push({ id: parseInt(match[1]), order: index }); } });
    try { await fetch(`${API_URL}?action=reorderEvents`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orders }) }); orderChanged = false; document.getElementById('saveOrderBtn').classList.add('hidden'); showToast('Порядок сохранён'); await loadData(); } catch (error) { showToast('Ошибка', 'error'); }
}
const originalRenderEventsList = renderEventsList; renderEventsList = function () { originalRenderEventsList(); setTimeout(initDragAndDrop, 100); };
if (sessionStorage.getItem('tolkAdminLoggedIn') === 'true') { showAdminPanel(); }
