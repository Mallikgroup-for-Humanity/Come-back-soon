const form = document.getElementById('chatForm');
const input = document.getElementById('userInput');
const historyEl = document.getElementById('chatHistory');
const sendButton = document.getElementById('sendBtn');
const notice = document.getElementById('notice');
const imageInput = document.getElementById('imageInput');
const fileInput = document.getElementById('fileInput');
const attachmentLabel = document.getElementById('attachmentLabel');
const conversation = [];
let selectedImage = null;
let busy = false;

function setNotice(message = '') {
  notice.textContent = message;
  notice.hidden = !message;
}

function addMessage(role, text, imageUrl = '') {
  const article = document.createElement('article');
  article.className = `message ${role === 'user' ? 'user-message' : 'assistant-message'}`;
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = role === 'user' ? 'Y' : 'S';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  if (imageUrl) {
    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = 'Image attached to the question';
    image.className = 'message-image';
    bubble.append(image);
  }
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  bubble.append(paragraph);
  article.append(avatar, bubble);
  historyEl.append(article);
  historyEl.scrollTop = historyEl.scrollHeight;
}

function resetAttachment() {
  selectedImage = null;
  imageInput.value = '';
  attachmentLabel.hidden = true;
  attachmentLabel.textContent = '';
}

async function checkService() {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  try {
    const response = await fetch('/api/health', { headers: { Accept: 'application/json' } });
    const status = await response.json();
    if (response.ok && status.configured) {
      dot.classList.add('online');
      text.textContent = 'AI service ready';
      document.getElementById('chatSubtitle').textContent = 'A private, server-routed conversation';
    } else {
      text.textContent = 'AI service not configured';
      setNotice('The chat service is not configured yet. Ask the site administrator to set the server-side API key.');
    }
  } catch {
    text.textContent = 'Service unavailable';
    setNotice('Could not reach the app server. Check your connection and try again.');
  }
}

imageInput.addEventListener('change', () => {
  const file = imageInput.files?.[0];
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024) {
    setNotice('Choose a JPEG, PNG, or WebP image smaller than 4 MB.');
    resetAttachment();
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result || '');
    selectedImage = { mimeType: file.type, data: dataUrl.split(',')[1], dataUrl };
    attachmentLabel.textContent = `Image attached: ${file.name}`;
    attachmentLabel.hidden = false;
    setNotice();
  };
  reader.onerror = () => setNotice('Could not read that image. Please try another file.');
  reader.readAsDataURL(file);
});

fileInput.addEventListener('change', () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  if (file.size > 100 * 1024 || !/^(text\/|application\/json)/.test(file.type || '')) {
    setNotice('Choose a plain-text file smaller than 100 KB.');
    fileInput.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    input.value = `${input.value}${input.value ? '\n\n' : ''}[Attached file: ${file.name}]\n${String(reader.result || '')}`.slice(0, 12000);
    input.focus();
    fileInput.value = '';
    setNotice();
  };
  reader.onerror = () => setNotice('Could not read that file. Please try another one.');
  reader.readAsText(file);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (busy || (!text && !selectedImage)) return;
  const image = selectedImage;
  const parts = [];
  if (text) parts.push({ text });
  if (image) parts.push({ inlineData: { mimeType: image.mimeType, data: image.data } });

  addMessage('user', text || 'Please help me understand this image.', image?.dataUrl || '');
  conversation.push({ role: 'user', parts });
  input.value = '';
  resetAttachment();
  setNotice();
  busy = true;
  sendButton.disabled = true;
  sendButton.textContent = 'Thinking…';

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ messages: conversation.slice(-20) })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Could not get a response. Please try again.');
    if (typeof result.reply !== 'string' || !result.reply.trim()) throw new Error('The AI service returned an empty response.');
    conversation.push({ role: 'model', parts: [{ text: result.reply }] });
    addMessage('assistant', result.reply);
  } catch (error) {
    conversation.pop();
    setNotice(error.message || 'Something went wrong. Please try again.');
  } finally {
    busy = false;
    sendButton.disabled = false;
    sendButton.innerHTML = 'Send <span aria-hidden="true">↗</span>';
    input.focus();
  }
});

document.getElementById('clearBtn').addEventListener('click', () => {
  conversation.length = 0;
  historyEl.replaceChildren();
  addMessage('assistant', 'A fresh start! What would you like to learn about?');
  setNotice();
});

input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

checkService();
