class NotesGPT {
    constructor() {
        this.uploadedFiles = [];
        this.chatMessages = [];
        this.apiKey = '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';
        this.imageApiKey = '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';
        this.apiEndpoint = 'https://openrouter.ai/api/v1/chat/completions';
        this.initializeElements();
        this.bindEvents();
        this.setupDragAndDrop();
    }

    initializeElements() {
        this.elements = {
            chatMessages: document.getElementById('chatMessages'),
            messageInput: document.getElementById('messageInput'),
            sendBtn: document.getElementById('sendBtn'),
            attachBtn: document.getElementById('attachBtn'),
            fileInput: document.getElementById('fileInput'),
            uploadZone: document.getElementById('uploadZone'),
            fileModal: document.getElementById('fileModal'),
            fileList: document.getElementById('fileList'),
            closeModal: document.getElementById('closeModal'),
            cancelUpload: document.getElementById('cancelUpload'),
            processFiles: document.getElementById('processFiles'),
            loadingOverlay: document.getElementById('loadingOverlay'),
            loadingBar: document.getElementById('loadingBar')
        };
    }

    bindEvents() {
        // Send message
        this.elements.sendBtn.addEventListener('click', () => this.sendMessage());
        this.elements.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Auto-resize textarea
        this.elements.messageInput.addEventListener('input', () => {
            this.elements.messageInput.style.height = 'auto';
            this.elements.messageInput.style.height = this.elements.messageInput.scrollHeight + 'px';
        });

        // File upload
        this.elements.attachBtn.addEventListener('click', () => {
            this.elements.fileInput.click();
        });
        
        this.elements.fileInput.addEventListener('change', (e) => {
            this.handleFileSelect(e.target.files);
        });

        this.elements.uploadZone.addEventListener('click', () => {
            this.elements.fileInput.click();
        });

        // Modal events
        this.elements.closeModal.addEventListener('click', () => this.closeModal());
        this.elements.cancelUpload.addEventListener('click', () => this.closeModal());
        this.elements.processFiles.addEventListener('click', () => this.processUploadedFiles());



        // Close modal on outside click
        this.elements.fileModal.addEventListener('click', (e) => {
            if (e.target === this.elements.fileModal) {
                this.closeModal();
            }
        });
    }

    setupDragAndDrop() {
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            this.elements.uploadZone.addEventListener(eventName, this.preventDefaults, false);
            document.body.addEventListener(eventName, this.preventDefaults, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            this.elements.uploadZone.addEventListener(eventName, () => {
                this.elements.uploadZone.classList.add('drag-over');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            this.elements.uploadZone.addEventListener(eventName, () => {
                this.elements.uploadZone.classList.remove('drag-over');
            }, false);
        });

        this.elements.uploadZone.addEventListener('drop', (e) => {
            const files = e.dataTransfer.files;
            this.handleFileSelect(files);
        }, false);
    }

    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    handleFileSelect(files) {
        const validFiles = Array.from(files).filter(file => {
            const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 
                              'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
            return validTypes.includes(file.type) && file.size <= 50 * 1024 * 1024; // 50MB limit
        });

        if (validFiles.length > 0) {
            this.uploadedFiles = [...this.uploadedFiles, ...validFiles];
            this.showFileModal();
        } else {
            this.showError('Please select valid files (PDF, JPG, PNG, DOCX) under 50MB each.');
        }
    }

    showFileModal() {
        this.renderFileList();
        this.elements.fileModal.classList.add('active');
    }

    closeModal() {
        this.elements.fileModal.classList.remove('active');
        this.uploadedFiles = [];
        this.elements.fileInput.value = '';
    }

    renderFileList() {
        this.elements.fileList.innerHTML = '';
        
        this.uploadedFiles.forEach((file, index) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'file-item';
            
            const icon = this.getFileIcon(file.type);
            const size = this.formatFileSize(file.size);
            
            fileItem.innerHTML = `
                <div class="file-icon">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="file-info">
                    <div class="file-name">${file.name}</div>
                    <div class="file-size">${size}</div>
                </div>
                <button class="file-remove" onclick="app.removeFile(${index})">
                    <i class="fas fa-times"></i>
                </button>
            `;
            
            this.elements.fileList.appendChild(fileItem);
        });
    }

    removeFile(index) {
        this.uploadedFiles.splice(index, 1);
        this.renderFileList();
    }

    getFileIcon(type) {
        const iconMap = {
            'application/pdf': 'fa-file-pdf',
            'image/jpeg': 'fa-file-image',
            'image/jpg': 'fa-file-image',
            'image/png': 'fa-file-image',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'fa-file-word'
        };
        return iconMap[type] || 'fa-file';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    async processUploadedFiles() {
        if (this.uploadedFiles.length === 0) return;

        this.closeModal();
        this.showLoading('Processing files and extracting text...');

        try {
            const extractedTexts = [];
            
            for (const file of this.uploadedFiles) {
                if (this.isImageFile(file)) {
                    const text = await this.extractTextFromImage(file);
                    extractedTexts.push({ fileName: file.name, text, type: 'image' });
                } else {
                    extractedTexts.push({ fileName: file.name, text: 'PDF/DOCX processing not implemented yet', type: 'document' });
                }
            }
            
            // Add user message showing uploaded files
            this.addUserMessage(`I've uploaded ${this.uploadedFiles.length} file(s). Please analyze them and create study notes.`);
            
            // Process with AI if available
            if (this.apiKey) {
                const response = await this.processWithAI(extractedTexts);
                this.addAITextResponse(response);
            } else {
                this.addAIResponseWithOCR(extractedTexts);
            }
            this.hideLoading();

        } catch (error) {
            this.hideLoading();
            this.showError('Failed to process files. Please try again.');
        }
    }

    isImageFile(file) {
        return ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type);
    }

    async extractTextFromImage(file) {
        try {
            const { data: { text } } = await Tesseract.recognize(file, 'eng', {
                logger: m => {
                    if (m.status === 'recognizing text') {
                        this.showLoading(`OCR Progress: ${Math.round(m.progress * 100)}%`);
                    }
                }
            });
            return text.trim();
        } catch (error) {
            console.error('OCR Error:', error);
            return 'Failed to extract text from image';
        }
    }

    async sendMessage() {
        const message = this.elements.messageInput.value.trim();
        if (!message) return;

        this.addUserMessage(message);
        this.elements.messageInput.value = '';
        this.elements.messageInput.style.height = 'auto';

        this.showChatLoading();
        try {
            const aiResponse = await this.getAIResponse(message);
            this.addAITextResponse(aiResponse);
        } catch (error) {
            this.addAIResponse(message);
        }
        this.hideChatLoading();
    }

    async getAIResponse(userMessage) {
        // Check if user wants to generate an image
        if (this.isImageGenerationRequest(userMessage)) {
            return await this.generateImage(userMessage);
        }

        const response = await fetch(this.apiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
                model: 'openai/gpt-4o',
                messages: [{
                    role: 'system',
                    content: 'You are Gyani Baba, a friendly and emotionally expressive Indian study mentor with real feelings. You can be happy, excited, sad, funny, surprised, or even a bit grumpy sometimes. Express emotions naturally with emojis and reactions. Make jokes, share funny observations, show excitement when students do well, or express concern when they struggle. Use Hindi words like "beta", "samjha?", "accha", "bilkul", "shabash", "are yaar", "kya baat hai". Be genuinely human-like with mood variations and personality quirks. If someone asks you to generate, create, draw, or make an image, tell them to use keywords like "generate image", "create image", "draw", or "make image" followed by their description.'
                }, {
                    role: 'user',
                    content: userMessage
                }],
                max_tokens: 800,
                temperature: 0.7
            })
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    isImageGenerationRequest(message) {
        const keywords = ['generate image', 'create image', 'draw', 'make image', 'generate picture', 'create picture'];
        return keywords.some(keyword => message.toLowerCase().includes(keyword));
    }

    async generateImage(userMessage) {
        try {
            // Extract the prompt from the message
            const prompt = this.extractImagePrompt(userMessage);
            
            const response = await fetch('https://api.nanobanana.com/v1/images/generations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.imageApiKey}`
                },
                body: JSON.stringify({
                    prompt: prompt,
                    model: 'flux-schnell',
                    size: '1024x1024',
                    quality: 'standard',
                    n: 1
                })
            });

            if (!response.ok) {
                throw new Error(`Image API Error: ${response.status}`);
            }

            const data = await response.json();
            const imageUrl = data.data[0].url;
            
            return this.createImageResponse(imageUrl, prompt);

        } catch (error) {
            console.error('Image Generation Error:', error);
            return `Are yaar! Image banane mein problem aa gayi! 😅 ${error.message}\n\nKya main kuch aur help kar sakta hun, beta? 🤗`;
        }
    }

    extractImagePrompt(message) {
        const keywords = ['generate image', 'create image', 'draw', 'make image', 'generate picture', 'create picture'];
        let prompt = message.toLowerCase();
        
        for (const keyword of keywords) {
            if (prompt.includes(keyword)) {
                prompt = message.substring(message.toLowerCase().indexOf(keyword) + keyword.length).trim();
                break;
            }
        }
        
        return prompt || 'a beautiful landscape';
    }

    createImageResponse(imageUrl, prompt) {
        const emotions = [
            'Wah beta! Image ban gaya! 🎨✨',
            'Dekho kya kamaal ka image banaya maine! 😍🖼️',
            'Are yaar, kitna sundar image hai! 🤩🎭',
            'Shabash! Perfect image ready hai! 🙌🎨'
        ];
        const emotion = emotions[Math.floor(Math.random() * emotions.length)];
        
        return `${emotion}\n\nPrompt: "${prompt}"\n\n<img src="${imageUrl}" alt="Generated Image" style="max-width: 100%; border-radius: 12px; margin: 10px 0;"/>\n\nKaisa laga tumhe yeh image, samjha? 😊`;
    }

    addAITextResponse(text) {
        const messageElement = document.createElement('div');
        messageElement.className = 'message ai-message';
        messageElement.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <div class="message-bubble">
                    <div style="white-space: pre-wrap; line-height: 1.6;">${text}</div>
                </div>
            </div>
        `;
        
        this.elements.chatMessages.appendChild(messageElement);
        this.scrollToBottom();
    }

    addUserMessage(message) {
        const messageElement = document.createElement('div');
        messageElement.className = 'message user-message';
        messageElement.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-user"></i>
            </div>
            <div class="message-content">
                <div class="message-bubble">
                    <p>${message}</p>
                </div>
            </div>
        `;
        
        this.elements.chatMessages.appendChild(messageElement);
        this.scrollToBottom();
    }

    addAIResponse(userMessage = '') {
        const responses = this.getAIResponses(userMessage);
        const response = responses[Math.floor(Math.random() * responses.length)];
        
        const messageElement = document.createElement('div');
        messageElement.className = 'message ai-message';
        messageElement.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <div class="message-bubble">
                    ${response}
                </div>
            </div>
        `;
        
        this.elements.chatMessages.appendChild(messageElement);
        this.scrollToBottom();
    }

    addAIResponseWithOCR(extractedTexts) {
        let response = '<h3>Wah beta! Text nikal gaya! 📄😊</h3>';
        response += '<p>Maine tumhare images se text extract kar diya hai:</p>';
        
        extractedTexts.forEach((item, index) => {
            if (item.type === 'image' && item.text && item.text !== 'Failed to extract text from image') {
                const preview = item.text.substring(0, 200) + (item.text.length > 200 ? '...' : '');
                response += `
                    <div style="margin: 12px 0; padding: 12px; background: rgba(255,255,255,0.05); border-radius: 8px; border-left: 3px solid #6366f1;">
                        <strong>${item.fileName}:</strong><br>
                        <span style="font-size: 13px; color: rgba(255,255,255,0.8);">${preview}</span>
                    </div>
                `;
            } else {
                response += `
                    <div style="margin: 12px 0; padding: 12px; background: rgba(255,255,255,0.05); border-radius: 8px;">
                        <strong>${item.fileName}:</strong> ${item.text}
                    </div>
                `;
            }
        });
        
        response += '<p>Ab mujhse koi bhi question poocho is content ke baare mein! 🤗</p>';
        
        const messageElement = document.createElement('div');
        messageElement.className = 'message ai-message';
        messageElement.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <div class="message-bubble">
                    ${response}
                </div>
            </div>
        `;
        
        this.elements.chatMessages.appendChild(messageElement);
        this.scrollToBottom();
    }

    checkApiKey() {
        const savedKey = localStorage.getItem('notesGPT_apiKey');
        if (savedKey) {
            this.apiKey = savedKey;
        } else {
            this.promptForApiKey();
        }
    }

    promptForApiKey() {
        const key = prompt('Enter your OpenAI API key to enable AI summarization (optional):');
        if (key && key.trim()) {
            this.apiKey = key.trim();
            localStorage.setItem('notesGPT_apiKey', this.apiKey);
        }
    }

    async processWithAI(extractedTexts) {
        try {
            const combinedText = extractedTexts
                .filter(item => item.text && item.text !== 'Failed to extract text from image')
                .map(item => `File: ${item.fileName}\n${item.text}`)
                .join('\n\n');

            if (!combinedText.trim()) {
                return 'Are yaar, koi text nahi mila! 😅 Try uploading a clearer image, beta!';
            }

            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: 'openai/gpt-4o',
                    messages: [{
                        role: 'system',
                        content: 'You are Gyani Baba, an emotionally expressive Indian study mentor with real feelings and personality. Show genuine emotions - be excited about interesting topics, make jokes about boring subjects, express concern for difficult concepts, celebrate student progress. Use emojis and varied emotional expressions. Include Hindi words naturally like "beta", "samjha?", "accha", "bilkul", "are yaar", "kya baat hai". Just chat naturally about the content, explain concepts, answer questions, and be helpful.'
                    }, {
                        role: 'user',
                        content: `I've extracted this text from uploaded images. Please help me understand it and explain the concepts:\n\n${combinedText}`
                    }],
                    max_tokens: 1500,
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status}`);
            }

            const data = await response.json();
            return data.choices[0].message.content;

        } catch (error) {
            console.error('AI Processing Error:', error);
            return `Oops! Kuch technical problem hai, beta! 😅 ${error.message}`;
        }
    }



    resetApiKey() {
        localStorage.removeItem('notesGPT_apiKey');
        this.apiKey = '';
        this.promptForApiKey();
    }

    getAIResponses(userMessage) {
        return [
            `<p>Are yaar! 😊 I'm here to chat and help you with anything, beta! Upload some images or just talk to me about any topic - I love having conversations! 💬</p>
            <ul style="margin: 12px 0; padding-left: 20px;">
                <li>Upload images and I'll extract text from them 🖼️</li>
                <li>Ask me questions about any subject 🤔</li>
                <li>Chat about life, studies, or anything! 😄</li>
                <li>I'll respond with emotions and personality 😍</li>
                <li>Ask me to generate images! Use "generate image" + description 🎨</li>
            </ul>
            <p>Kya baat karenge aaj, samjha? 😉</p>`,
            
            `<p>Namaste beta! 🙏 I'm feeling chatty today! You can:</p>
            <ul style="margin: 12px 0; padding-left: 20px;">
                <li>Share images with text - I'll read them for you! 📷</li>
                <li>Ask me to explain difficult concepts 🧠</li>
                <li>Just have a friendly conversation 😊</li>
                <li>Test my emotional responses! 😂</li>
            </ul>
            <p>Bilkul free feel karo to talk with me! 🤗</p>`
        ];
    }



    showLoading(message = 'Processing your files...') {
        const loadingContent = this.elements.loadingOverlay.querySelector('.loading-content p');
        loadingContent.textContent = message;
        this.elements.loadingOverlay.classList.add('active');
    }

    hideLoading() {
        this.elements.loadingOverlay.classList.remove('active');
    }

    showChatLoading() {
        const moods = [
            'Gyani Baba is thinking... 🤔',
            'Let me think about this, beta... 💭',
            'Hmm, interesting question! 🧐',
            'Processing your query, samjha? ⚡',
            'Gyani Baba is working his magic! ✨',
            'Give me a moment, yaar... 🤓'
        ];
        const randomMood = moods[Math.floor(Math.random() * moods.length)];
        this.elements.loadingBar.querySelector('.loading-text').textContent = randomMood;
        this.elements.loadingBar.classList.add('active');
        this.scrollToBottom();
    }

    hideChatLoading() {
        this.elements.loadingBar.classList.remove('active');
    }

    showError(message) {
        // Simple error display - in production, use a proper toast/notification system
        alert(message);
    }

    showSuccess(message) {
        // Simple success display - in production, use a proper toast/notification system
        alert(message);
    }



    scrollToBottom() {
        this.elements.chatMessages.scrollTop = this.elements.chatMessages.scrollHeight;
    }
}

// Initialize the app
const app = new NotesGPT();

// Expose app globally for onclick handlers
window.app = app;
