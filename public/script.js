const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const loadingIndicator = document.getElementById('loading');

// Fungsi untuk format text dengan markdown-like syntax ke HTML
function formatText(text) {
    // Escape HTML first
    let formatted = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    
    // Convert **text** to <strong>text</strong>
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    
    // Convert * item to bullet list
    formatted = formatted.replace(/^\* (.+)$/gm, '<li>$1</li>');
    formatted = formatted.replace(/(<li>.*?<\/li>)/s, '<ul>$1</ul>');
    
    // Convert newlines to <br> but preserve <ul> formatting
    formatted = formatted.split('\n').map(line => {
        if (line.trim().startsWith('<ul>') || line.trim().startsWith('</ul>') || line.trim().startsWith('<li>')) {
            return line;
        }
        return line === '' ? '<br>' : line;
    }).join('\n');
    
    // Remove extra <br> tags around lists
    formatted = formatted.replace(/<br>\n?(<ul>)/g, '$1');
    formatted = formatted.replace(/(<\/ul>)\n?<br>/g, '$1');
    
    return formatted;
}

// Fungsi bantuan untuk menambahkan elemen pesan ke dalam chatbox
function appendMessage(role, text) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', role); // 'user' atau 'bot'
    
    if (role === 'bot') {
        const formattedText = formatText(text);
        msgDiv.innerHTML = `<strong>🤖 Terminal:</strong><div class="bot-content">${formattedText}</div>`;
    } else {
        msgDiv.textContent = text;
    }
    chatBox.appendChild(msgDiv);
    
    // Auto-scroll ke pesan terbaru
    chatBox.scrollTop = chatBox.scrollHeight; 
    
    return msgDiv; 
}

form.addEventListener('submit', async function (e) {
    e.preventDefault();
    
    const userMessage = input.value.trim();
    if (!userMessage) return;

    // 1. Tambahkan pesan user ke UI
    appendMessage('user', userMessage);
    input.value = ''; // Kosongkan form input

    // 2. Tampilkan loading indicator
    loadingIndicator.style.display = 'flex';

    // 3. Tambahkan placeholder di chatbox
    const botMessageElement = appendMessage('bot', '⏳ Menunggu respons...');

    try {
        // 4. Kirim request POST ke backend
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                conversation: [
                    { role: 'user', text: userMessage }
                ]
            })
        });

        // Tangani jika status HTTP bukan 200 OK
        if (!response.ok) {
            throw new Error(`Server error: ${response.statusText}`);
        }

        const data = await response.json();

        // 5. Ganti teks placeholder dengan respons dari Gemini
        if (data && data.result) {
            const formattedResult = formatText(data.result);
            botMessageElement.innerHTML = `<strong>🤖 Terminal:</strong><div class="bot-content">${formattedResult}</div>`;
        } else if (data && data.error) {
            botMessageElement.innerHTML = `<strong>❌ Error:</strong> ${data.error}`;
        } else {
            botMessageElement.innerHTML = `<strong>🤖 Terminal:</strong> Maaf, tidak ada respons yang diterima.`;
        }

    } catch (error) {
        console.error('Error fetching response:', error);
        // 6. Error handling jika gagal menghubungi server
        botMessageElement.innerHTML = `<strong>❌ Error:</strong> Gagal menghubungi server. Coba lagi nanti.`;
    } finally {
        // 7. Sembunyikan loading indicator
        loadingIndicator.style.display = 'none';
        // Scroll lagi memastikan pesan bot tetap terlihat
        chatBox.scrollTop = chatBox.scrollHeight;
    }
});