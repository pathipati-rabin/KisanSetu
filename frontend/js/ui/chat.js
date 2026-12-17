export function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function formatMessageContent(content, isHTML = false) {
    if (isHTML) return content;
    let formatted = escapeHtml(content);
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
    formatted = formatted.replace(/\*(.*?)\*/g, '<i>$1</i>');
    formatted = formatted.replace(/(^|\n)\s*[-*]\s+/g, '$1• ');
    formatted = formatted.replace(/\n/g, '<br>');
    return formatted;
}

export function addChatMessage(containerEl, content, sender, isHTML = false, imageUrl = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;

    if (imageUrl) {
        const img = document.createElement('img');
        img.className = 'user-message-image';
        img.src = imageUrl;
        img.alt = 'Attached farming photo';
        messageDiv.appendChild(img);
    }

    if (content) {
        const textWrap = document.createElement('div');
        textWrap.innerHTML = formatMessageContent(content, isHTML);
        messageDiv.appendChild(textWrap);
    }

    containerEl.appendChild(messageDiv);
    containerEl.scrollTop = containerEl.scrollHeight;
    return messageDiv;
}

export function showTypingIndicator(containerEl, label = 'Thinking...') {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot-message typing-indicator';
    typingDiv.textContent = label;
    containerEl.appendChild(typingDiv);
    containerEl.scrollTop = containerEl.scrollHeight;
    return typingDiv;
}

export function buildOptionsHTML(data, className, actionName) {
    let html = `<p>${escapeHtml(data.question)}</p><div class="${className}s">`;
    data.options.forEach(opt => {
        html += `<div class="${className}" data-option-action="${escapeHtml(actionName)}" data-option-value="${escapeHtml(opt)}">${escapeHtml(opt)}</div>`;
    });
    return `${html}</div>`;
}
