import { getStrings } from './i18n/index.js';
import {
    clearSavedChats,
    fetchCurrentUser,
    fetchSavedChats,
    sendChatMessage,
    updateProfile
} from './services/api.js';
import {
    clearAuthSession,
    getAuthToken,
    getStoredUser,
    saveAuthSession
} from './services/authStorage.js';
import { detectIndianDistrict } from './services/location.js';
import { createVoiceController } from './services/speech.js';
import {
    captureVideoFrame,
    compressImageFile,
    openCameraStream,
    stopCameraStream
} from './services/camera.js';
import { addChatMessage, buildOptionsHTML, showTypingIndicator } from './ui/chat.js';
import {
    buildMarketPricePrompt,
    buildPestPrompt,
    buildSoilHealthPrompt,
    buildSoilPrompt,
    renderWeatherAdvisory,
    showMarketCropOptions
} from './ui/advisory.js';

const state = {
    userLocation: '',
    userLanguage: 'en',
    userLat: null,
    userLon: null,
    isAwaitingSoilType: false,
    isAwaitingCropName: false,
    isAwaitingPestInfo: false,
    isAwaitingSoilHealthTopic: false,
    conversationFlow: null,
    chatHistory: [],
    isSendingMessage: false,
    currentUser: null,
    pendingImage: null,
    cameraStream: null,
    aiResponseCache: new Map()
};

let voiceController = null;

function resetPendingStates() {
    state.isAwaitingSoilType = false;
    state.isAwaitingCropName = false;
    state.isAwaitingPestInfo = false;
    state.isAwaitingSoilHealthTopic = false;
    state.conversationFlow = null;
}

function setChatInputDisabled(disabled) {
    state.isSendingMessage = disabled;
    const sendBtn = document.getElementById('sendBtn');
    if (sendBtn) sendBtn.disabled = disabled;
}

function renderHeaderAuth() {
    const headerNav = document.getElementById('headerNav');
    if (!headerNav) return;

    if (state.currentUser) {
        headerNav.innerHTML = `
            <span class="user-badge"><i class="fas fa-user-check"></i> <span id="headerUserName"></span></span>
            <button type="button" class="nav-btn" id="logoutBtn"><i class="fas fa-sign-out-alt"></i> Sign Out</button>
        `;
        document.getElementById('headerUserName').textContent = state.currentUser.name;
        document.getElementById('logoutBtn').addEventListener('click', () => {
            clearAuthSession();
            window.location.reload();
        });
    } else {
        headerNav.innerHTML = `
            <a href="/login.html" class="nav-btn"><i class="fas fa-sign-in-alt"></i> Sign In</a>
            <a href="/signup.html" class="nav-btn nav-btn-primary"><i class="fas fa-user-plus"></i> Sign Up</a>
        `;
    }
}

function applyLanguageLabels(updateChat = true) {
    const langSelect = document.getElementById('languageSelect');
    if (langSelect) {
        state.userLanguage = langSelect.value;
    }

    const res = getStrings(state.userLanguage);
    document.getElementById('optionsTitle').textContent = res.options_title;

    const voiceBtnText = document.getElementById('voiceBtnText');
    if (voiceBtnText) voiceBtnText.textContent = res.voice_btn_start;

    const photoPreviewHint = document.getElementById('photoPreviewHint');
    if (photoPreviewHint) photoPreviewHint.textContent = res.photo_attached_hint || photoPreviewHint.textContent;

    document.querySelectorAll('.option-card').forEach(card => {
        const optionKey = card.dataset.option;
        const textEl = card.querySelector('.option-text');
        if (optionKey && textEl) {
            textEl.textContent = res[`${optionKey}-query`];
        }
    });

    if (state.currentUser && getAuthToken()) {
        updateProfile({ language: state.userLanguage })
            .then(({ user }) => {
                state.currentUser = user;
                saveAuthSession(getAuthToken(), user);
            })
            .catch(() => {});
    }

    if (updateChat) {
        resetPendingStates();
        state.chatHistory = [];
        const chatMessages = document.getElementById('chatMessages');
        chatMessages.innerHTML = '';
        addChatMessage(chatMessages, res.personalized_welcome.replace('{location}', state.userLocation || 'India'), 'bot');
    }
}

function showManualLocationInput(message) {
    document.getElementById('locationStatus').textContent = message;
    document.getElementById('locationInputContainer').style.display = 'block';
    document.getElementById('startButton').style.display = 'block';
}

function enterChatView(loadHistory = true) {
    document.getElementById('introScreen').style.display = 'none';
    document.getElementById('mainContent').style.display = 'flex';
    document.getElementById('languageSelect').value = state.userLanguage;
    applyLanguageLabels(false);

    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = '';

    if (loadHistory && state.chatHistory.length > 0) {
        state.chatHistory.forEach(item => {
            addChatMessage(chatMessages, item.text, item.role === 'user' ? 'user' : 'bot');
        });
        return;
    }

    const res = getStrings(state.userLanguage);
    const welcomeMsg = res.personalized_welcome.replace('{location}', state.userLocation || 'India');
    addChatMessage(chatMessages, welcomeMsg, 'bot');
}

async function handleBotQuery(message, options = {}) {
    const { skipCache = false, suppressErrorMessage = false, historyLabel = null, image = null } = options;
    const chatMessages = document.getElementById('chatMessages');
    const res = getStrings(state.userLanguage);
    const hasImage = Boolean(image);
    const cacheKey = `${state.userLanguage}|${state.userLocation}|${state.chatHistory.slice(-2).map(h => h.text).join('|')}|${message.toLowerCase()}`;

    if (!hasImage && !skipCache && state.aiResponseCache.has(cacheKey)) {
        const cachedReply = state.aiResponseCache.get(cacheKey);
        addChatMessage(chatMessages, cachedReply, 'bot');
        state.chatHistory = [...state.chatHistory, { role: 'user', text: historyLabel || message }, { role: 'model', text: cachedReply }].slice(-6);
        return true;
    }

    setChatInputDisabled(true);
    const typingEl = showTypingIndicator(chatMessages, res.thinking || 'Thinking...');

    try {
        const data = await sendChatMessage({
            message,
            image: image ? { data: image.data, mimeType: image.mimeType } : null,
            language: state.userLanguage,
            location: state.userLocation,
            history: state.chatHistory
        });
        typingEl.remove();
        if (!hasImage && !skipCache) {
            state.aiResponseCache.set(cacheKey, data.reply);
        }
        addChatMessage(chatMessages, data.reply, 'bot');
        const historyUserText = hasImage
            ? `[Photo attached] ${historyLabel || message || 'Photo verification'}`
            : (historyLabel || message);
        state.chatHistory = [...state.chatHistory, { role: 'user', text: historyUserText }, { role: 'model', text: data.reply }].slice(-6);
        return true;
    } catch (error) {
        if (typingEl.isConnected) typingEl.remove();
        console.error('Gemini chat error:', error);
        if (!suppressErrorMessage) {
            addChatMessage(chatMessages, res.chat_error || res.default, 'bot');
        }
        return false;
    } finally {
        setChatInputDisabled(false);
    }
}

async function handleSoilSelection(type, echoUser = true) {
    const flow = state.conversationFlow;
    state.isAwaitingSoilType = false;
    state.conversationFlow = null;

    const chatMessages = document.getElementById('chatMessages');
    const res = getStrings(state.userLanguage);
    const { matched, prompt } = buildSoilPrompt(state.userLanguage, type, flow, state.userLocation);

    if (echoUser) {
        addChatMessage(chatMessages, `${res.user_selection_prefix || 'You selected:'} *${matched}*`, 'user');
    }
    await handleBotQuery(prompt, { historyLabel: matched });
}

async function handlePestSelection(type, echoUser = true) {
    state.isAwaitingPestInfo = false;
    const chatMessages = document.getElementById('chatMessages');
    const res = getStrings(state.userLanguage);
    const { matched, prompt } = buildPestPrompt(state.userLanguage, type, state.userLocation);

    if (echoUser) {
        addChatMessage(chatMessages, `${res.user_selection_prefix || 'You selected:'} *${matched}*`, 'user');
    }
    await handleBotQuery(prompt, { historyLabel: matched });
}

async function handleSoilHealthSelection(topic, echoUser = true) {
    state.isAwaitingSoilHealthTopic = false;
    const chatMessages = document.getElementById('chatMessages');
    const res = getStrings(state.userLanguage);

    if (echoUser) {
        addChatMessage(chatMessages, `${res.user_selection_prefix || 'Selected:'} *${topic}*`, 'user');
    }
    const prompt = buildSoilHealthPrompt(topic, state.userLocation);
    await handleBotQuery(prompt, { historyLabel: topic });
}

async function handleMarketCropSelection(cropName, echoUser = true) {
    state.isAwaitingCropName = false;
    const chatMessages = document.getElementById('chatMessages');

    if (echoUser) {
        addChatMessage(chatMessages, cropName, 'user');
    }
    const prompt = buildMarketPricePrompt(cropName, state.userLocation);
    await handleBotQuery(prompt, { historyLabel: `Market price for ${cropName}` });
}

function selectQuickOption(optionKey) {
    if (state.isSendingMessage) return;
    resetPendingStates();
    const chatMessages = document.getElementById('chatMessages');
    const res = getStrings(state.userLanguage);
    addChatMessage(chatMessages, res[`${optionKey}-query`], 'user');

    setTimeout(() => {
        const actions = {
            'crop-selection': () => {
                state.conversationFlow = 'cropSelection';
                state.isAwaitingSoilType = true;
                addChatMessage(chatMessages, buildOptionsHTML(res['soil-types'], 'soil-option', 'soil'), 'bot', true);
            },
            'pest-control': () => {
                state.isAwaitingPestInfo = true;
                addChatMessage(chatMessages, buildOptionsHTML(res['common-pests'], 'pest-option', 'pest'), 'bot', true);
            },
            'fertilizer': () => {
                state.conversationFlow = 'fertilizerGuidance';
                state.isAwaitingSoilType = true;
                addChatMessage(chatMessages, buildOptionsHTML(res['soil-types'], 'soil-option', 'soil'), 'bot', true);
            },
            'weather': () => renderWeatherAdvisory({
                chatContainer: chatMessages,
                language: state.userLanguage,
                lat: state.userLat,
                lon: state.userLon,
                location: state.userLocation,
                onAskAi: (prompt, opts) => handleBotQuery(prompt, { ...opts, suppressErrorMessage: true })
            }),
            'soil-health': () => {
                state.isAwaitingSoilHealthTopic = true;
                addChatMessage(chatMessages, buildOptionsHTML(res.soil_health_menu, 'soil-option', 'soil-health'), 'bot', true);
            },
            'market-prices': () => showMarketCropOptions({
                chatContainer: chatMessages,
                language: state.userLanguage,
                onAwaitCrop: (flag) => { state.isAwaitingCropName = flag; }
            })
        };

        if (actions[optionKey]) actions[optionKey]();
    }, 250);
}

function processTypedMessage(message) {
    if (state.isAwaitingSoilType) {
        handleSoilSelection(message, false);
    } else if (state.isAwaitingPestInfo) {
        handlePestSelection(message, false);
    } else if (state.isAwaitingCropName) {
        handleMarketCropSelection(message, false);
    } else if (state.isAwaitingSoilHealthTopic) {
        handleSoilHealthSelection(message, false);
    } else {
        handleBotQuery(message);
    }
}

function setPendingImage(imagePayload) {
    state.pendingImage = imagePayload;
    const previewBar = document.getElementById('photoPreviewBar');
    const previewImg = document.getElementById('photoPreviewImg');
    const previewHint = document.getElementById('photoPreviewHint');
    const res = getStrings(state.userLanguage);

    if (imagePayload) {
        previewImg.src = imagePayload.dataUrl;
        previewHint.textContent = res.photo_attached_hint || previewHint.textContent;
        previewBar.classList.add('visible');
        document.getElementById('userInput').focus();
    } else {
        previewImg.removeAttribute('src');
        previewBar.classList.remove('visible');
    }
}

function closeCameraModal() {
    const modal = document.getElementById('cameraModal');
    const video = document.getElementById('cameraVideo');
    const statusEl = document.getElementById('cameraStatus');

    stopCameraStream(state.cameraStream);
    state.cameraStream = null;
    if (video) video.srcObject = null;
    if (statusEl) {
        statusEl.textContent = '';
        statusEl.classList.remove('visible');
    }
    if (modal) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }
}

async function openCameraModal() {
    const modal = document.getElementById('cameraModal');
    const video = document.getElementById('cameraVideo');
    const statusEl = document.getElementById('cameraStatus');
    const captureBtn = document.getElementById('capturePhotoBtn');

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    captureBtn.disabled = true;
    statusEl.textContent = '';
    statusEl.classList.remove('visible');

    try {
        const stream = await openCameraStream();
        state.cameraStream = stream;
        video.srcObject = stream;
        captureBtn.disabled = false;
    } catch (err) {
        statusEl.textContent = err.message || 'Unable to access camera. You can choose a photo from your device instead.';
        statusEl.classList.add('visible');
    }
}

function sendCurrentInput() {
    if (state.isSendingMessage) return;
    const userInput = document.getElementById('userInput');
    const message = userInput.value.trim();
    const attachedImage = state.pendingImage;

    if (!message && !attachedImage) return;

    const res = getStrings(state.userLanguage);
    const chatMessages = document.getElementById('chatMessages');

    if (attachedImage) {
        resetPendingStates();
        const displayLabel = message || res.photo_default_label || 'Verify this photo';
        addChatMessage(chatMessages, displayLabel, 'user', false, attachedImage.dataUrl);
        userInput.value = '';
        setPendingImage(null);
        handleBotQuery(message, { image: attachedImage, historyLabel: displayLabel });
        return;
    }

    addChatMessage(chatMessages, message, 'user');
    userInput.value = '';
    processTypedMessage(message);
}

function startFromIntro() {
    state.userLanguage = document.getElementById('initialLanguage').value;
    const manualLocation = document.getElementById('initialLocation').value.trim();

    if (manualLocation) {
        const parts = manualLocation.split(',').map(p => p.trim());
        if (parts.length > 1) {
            state.userLocation = manualLocation;
        } else {
            alert("Please enter location as 'District, State' (e.g., Nashik, Maharashtra)");
            return;
        }
    }

    if (!state.userLocation) {
        alert('Location is required to start.');
        return;
    }

    enterChatView(false);
}

async function restoreUserSessionIfPresent() {
    const token = getAuthToken();
    if (!token) {
        renderHeaderAuth();
        return false;
    }

    state.currentUser = getStoredUser();
    renderHeaderAuth();

    try {
        const [{ user }, chatData] = await Promise.all([
            fetchCurrentUser(),
            fetchSavedChats()
        ]);
        state.currentUser = user;
        saveAuthSession(token, user);
        renderHeaderAuth();

        state.userLanguage = user.language || 'en';
        state.userLocation = user.location || 'India';
        state.chatHistory = Array.isArray(chatData.messages)
            ? chatData.messages.map(m => ({ role: m.role, text: m.text }))
            : [];

        enterChatView(true);
        return true;
    } catch {
        clearAuthSession();
        state.currentUser = null;
        renderHeaderAuth();
        return false;
    }
}

function bindEvents() {
    document.getElementById('startButton').addEventListener('click', startFromIntro);
    document.getElementById('sendBtn').addEventListener('click', sendCurrentInput);
    document.getElementById('userInput').addEventListener('keypress', (event) => {
        if (event.key === 'Enter') sendCurrentInput();
    });
    document.getElementById('languageSelect').addEventListener('change', () => applyLanguageLabels(true));

    document.querySelectorAll('.option-card').forEach(card => {
        card.addEventListener('click', () => selectQuickOption(card.dataset.option));
    });

    document.getElementById('chatMessages').addEventListener('click', (event) => {
        if (state.isSendingMessage) return;
        const target = event.target.closest('[data-option-action]');
        if (!target) return;

        const action = target.dataset.optionAction;
        const value = target.dataset.optionValue;

        if (action === 'soil') handleSoilSelection(value, true);
        else if (action === 'pest') handlePestSelection(value, true);
        else if (action === 'soil-health') handleSoilHealthSelection(value, true);
        else if (action === 'market-price') handleMarketCropSelection(value, true);
    });

    const clearChatBtn = document.getElementById('clearChatBtn');
    if (clearChatBtn) {
        clearChatBtn.addEventListener('click', async () => {
            resetPendingStates();
            state.chatHistory = [];
            state.aiResponseCache.clear();
            const chatMessages = document.getElementById('chatMessages');
            chatMessages.innerHTML = '';
            const res = getStrings(state.userLanguage);
            addChatMessage(chatMessages, res.personalized_welcome.replace('{location}', state.userLocation || 'India'), 'bot');

            if (state.currentUser && getAuthToken()) {
                await clearSavedChats().catch(() => {});
            }
        });
    }

    const voiceBtn = document.getElementById('voiceBtn');
    const cameraBtn = document.getElementById('cameraBtn');
    const uploadPhotoBtn = document.getElementById('uploadPhotoBtn');
    const photoFileInput = document.getElementById('photoFileInput');
    const removePhotoBtn = document.getElementById('removePhotoBtn');
    const closeCameraBtn = document.getElementById('closeCameraBtn');
    const capturePhotoBtn = document.getElementById('capturePhotoBtn');
    const modalUploadBtn = document.getElementById('modalUploadBtn');
    const cameraModal = document.getElementById('cameraModal');

    if (cameraBtn) cameraBtn.addEventListener('click', openCameraModal);
    if (uploadPhotoBtn && photoFileInput) {
        uploadPhotoBtn.addEventListener('click', () => photoFileInput.click());
    }
    if (modalUploadBtn && photoFileInput) {
        modalUploadBtn.addEventListener('click', () => {
            closeCameraModal();
            photoFileInput.click();
        });
    }
    if (closeCameraBtn) closeCameraBtn.addEventListener('click', closeCameraModal);
    if (cameraModal) {
        cameraModal.addEventListener('click', (event) => {
            if (event.target === cameraModal) closeCameraModal();
        });
    }
    if (capturePhotoBtn) {
        capturePhotoBtn.addEventListener('click', () => {
            try {
                const payload = captureVideoFrame(document.getElementById('cameraVideo'));
                closeCameraModal();
                setPendingImage(payload);
            } catch (err) {
                alert(err.message);
            }
        });
    }
    if (photoFileInput) {
        photoFileInput.addEventListener('change', async (event) => {
            const file = event.target.files?.[0];
            photoFileInput.value = '';
            if (!file) return;
            try {
                const payload = await compressImageFile(file);
                setPendingImage(payload);
            } catch (err) {
                alert(err.message);
            }
        });
    }
    if (removePhotoBtn) {
        removePhotoBtn.addEventListener('click', () => setPendingImage(null));
    }
    voiceController = createVoiceController({
        onTranscript: (transcript) => {
            document.getElementById('userInput').value = transcript;
            sendCurrentInput();
        },
        onStateChange: (active) => {
            const res = getStrings(state.userLanguage);
            voiceBtn.classList.toggle('active', active);
            document.getElementById('voiceBtnText').textContent = active ? res.voice_btn_listening : res.voice_btn_start;
        }
    });

    if (voiceController) {
        voiceBtn.addEventListener('click', () => voiceController.toggle(state.userLanguage));
    } else if (voiceBtn) {
        voiceBtn.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    bindEvents();
    const restored = await restoreUserSessionIfPresent();

    detectIndianDistrict()
        .then(({ lat, lon, location }) => {
            state.userLat = lat;
            state.userLon = lon;
            if (!restored || !state.userLocation || state.userLocation === 'India') {
                state.userLocation = location;
            }
            const statusEl = document.getElementById('locationStatus');
            const startBtn = document.getElementById('startButton');
            if (statusEl) statusEl.textContent = `Location: ${state.userLocation}`;
            if (startBtn) startBtn.style.display = 'block';
        })
        .catch((err) => {
            if (!restored) {
                showManualLocationInput(err.message);
            }
        });
});
