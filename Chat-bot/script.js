// Initialize State
let chats = JSON.parse(localStorage.getItem('chatHistory')) || [];
let currentChatId = null;

// DOM Elements
const chatHistoryList = document.getElementById('chat-history-list');
const messagesContainer = document.getElementById('messages-container');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const newChatBtn = document.getElementById('new-chat-btn');
const currentChatTitle = document.getElementById('current-chat-title');

// Initialize Icons
lucide.createIcons();

/**
 * Handles saving state to localStorage
 */
function saveToStorage() {
  localStorage.setItem('chatHistory', JSON.stringify(chats));
}

/**
 * Renders the sidebar with chat history items
 */
function renderSidebar() {
  chatHistoryList.innerHTML = '';
  chats.forEach((chat) => {
    const item = document.createElement('div');
    item.className = `history-item ${chat.id === currentChatId ? 'active' : ''}`;
    item.textContent = chat.title;
    item.onclick = () => loadChat(chat.id);
    chatHistoryList.appendChild(item);
  });
}

/**
 * Renders messages for the current active chat
 */
function renderMessages() {
  messagesContainer.innerHTML = '';
  const activeChat = chats.find((c) => c.id === currentChatId);

  if (activeChat) {
    currentChatTitle.textContent = activeChat.title;
    activeChat.messages.forEach((msg) => {
      const msgDiv = document.createElement('div');
      msgDiv.className = `message ${msg.role}`;
      msgDiv.innerHTML = `<div class="content">${msg.content}</div>`;
      messagesContainer.appendChild(msgDiv);
    });
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }
}

/**
 * Switches the UI to a specific chat
 */
function loadChat(id) {
  currentChatId = id;
  renderSidebar();
  renderMessages();
}

/**
 * Creates a new chat object and switches to it
 */
function createNewChat() {
  const newChat = {
    id: Date.now(),
    title: 'New Chat',
    messages: [],
  };
  chats.unshift(newChat);
  currentChatId = newChat.id;
  saveToStorage();
  renderSidebar();
  renderMessages();
}

/**
 * Logic for sending a message
 */
async function handleSendMessage() {
  const text = userInput.value.trim();
  if (!text) return;

  // If no chat selected, create one
  if (!currentChatId) {
    createNewChat();
  }

  const activeChat = chats.find((c) => c.id === currentChatId);

  // If first message, update the chat title
  if (activeChat.messages.length === 0) {
    activeChat.title = text.substring(0, 30);
  }

  // Push User Message
  activeChat.messages.push({ role: 'user', content: text });

  userInput.value = '';
  userInput.style.height = 'auto'; // Reset height
  saveToStorage();
  renderSidebar();
  renderMessages();

  const typingIndicator = document.createElement('div');
  typingIndicator.className = 'message assistant typing';
  typingIndicator.innerHTML = `<div class="content">AI is thinking...</div>`;
  messagesContainer.appendChild(typingIndicator);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  const aiResponse = await getAIResponse(activeChat.messages);

  messagesContainer.removeChild(typingIndicator);
  activeChat.messages.push({
    role: 'assistant',
    content: aiResponse,
  });

  saveToStorage();
  renderMessages();
}

/**
 * Fetches response from Hugging Face Inference API
 */
async function getAIResponse(messages) {
  const API_TOKEN = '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';
  // Note: In production, never expose API tokens in client-side code. Use a backend proxy to keep it secure.
  // const MODEL_ID = 'meta-llama/Llama-3.1-8B-Instruct';
  // const API_URL = `https://api-inference.huggingface.co/models/${MODEL_ID}`;
  const API_URL = 'http://localhost:3000/chat';

  try {
    const formattedMessages = messages.map((msg) => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    }));

    // Hugging Face API expects the last user message as input
    // const lastMessage = messages[messages.length - 1].content;

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_TOKEN}`,
      },
      body: JSON.stringify({
        messages: formattedMessages,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get response');
    }

    const data = await response.json();

    if (data.choices && data.choices[0] && data.choices[0].message) {
      return data.choices[0].message.content;
    } else {
      return 'Unexpected response format from Groq API';
    }

    // Hugging Face API returns an array of generated texts
    // if (Array.isArray(data) && data[0].generated_text) {
    //   return data[0].generated_text;
    // } else {
    //   return 'Unexpected response format or model is loading...';
    // }
  } catch (error) {
    // console.error('Hugging Face API Error:', error);
    console.error('Groq API Error:', error);
    return 'Error connecting to Hugging Face.';
  }
}

// Event Listeners
sendBtn.onclick = handleSendMessage;
newChatBtn.onclick = createNewChat;

userInput.addEventListener('input', function () {
  this.style.height = 'auto';
  this.style.height = this.scrollHeight + 'px';
});

userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSendMessage();
  }
});

// Initial Render
renderSidebar();
