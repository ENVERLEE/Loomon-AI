/**
 * Loomon AI - Main Application Logic
 * Modern & Innovative UI Version
 */

class LoomonAIApp {
    constructor() {
        this.sessionId = null;
        this.currentQuestions = [];
        this.answeredQuestions = new Map();
        this.currentPromptHistoryId = null;
        this.conversationHistory = [];
        this.selectedGoal = null;
        
        // DOM Elements
        this.elements = {
            // Onboarding
            onboardingScreen: document.getElementById('onboardingScreen'),
            goalCards: document.querySelectorAll('.goal-card'),
            skipOnboarding: document.getElementById('skipOnboarding'),
            
            // Main App
            appContainer: document.getElementById('appContainer'),
            sidebar: document.getElementById('sidebar'),
            menuToggle: document.getElementById('menuToggle'),
            
            // Chat
            chatContainer: document.getElementById('chatContainer'),
            welcomeScreen: document.getElementById('welcomeScreen'),
            messages: document.getElementById('messages'),
            messageInput: document.getElementById('messageInput'),
            sendBtn: document.getElementById('sendBtn'),
            loadingIndicator: document.getElementById('loadingIndicator'),
            
            // UI Elements
            newSessionBtn: document.getElementById('newSessionBtn'),
            sessionInfo: document.getElementById('sessionInfo'),
            chatTitle: document.getElementById('chatTitle'),
            chatSubtitle: document.getElementById('chatSubtitle'),
            toast: document.getElementById('toast'),
            
            // Goal UI
            goalBadge: document.getElementById('goalBadge'),
            goalIcon: document.getElementById('goalIcon'),
            goalText: document.getElementById('goalText'),
            quickActions: document.getElementById('quickActions'),
            actionButtons: document.getElementById('actionButtons'),
            suggestionChipsContainer: document.getElementById('suggestionChipsContainer'),
            settingsBtn: document.getElementById('settingsBtn'),
            
            // Generation Controls
            internetModeToggle: document.getElementById('internetModeToggle'),
            specificityLevel: document.getElementById('specificityLevel'),
            
            // Suggestion chips
            suggestionChips: document.querySelectorAll('.suggestion-chip'),
        };

        this.init();
    }

    /**
     * Initialize the application
     */
    init() {
        // Check if user has completed onboarding
        const hasCompletedOnboarding = localStorage.getItem('loomon_ai_onboarding_completed');
        
        if (hasCompletedOnboarding) {
            this.skipOnboarding();
        }

        // Load session from localStorage
        this.loadSession();

        // Setup event listeners
        this.setupEventListeners();

        // Auto-resize textarea
        this.setupTextareaAutoResize();
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Onboarding - Goal cards
        this.elements.goalCards.forEach(card => {
            card.addEventListener('click', () => this.selectGoal(card));
        });

        // Skip onboarding
        this.elements.skipOnboarding?.addEventListener('click', () => {
            this.skipOnboarding();
        });

        // Sidebar toggle (mobile)
        this.elements.menuToggle?.addEventListener('click', () => {
            this.elements.sidebar.classList.toggle('open');
        });

        // Send button
        this.elements.sendBtn.addEventListener('click', () => this.handleSendMessage());

        // Enter key to send (Shift+Enter for new line)
        this.elements.messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleSendMessage();
            }
        });

        // Enable/disable send button based on input
        this.elements.messageInput.addEventListener('input', () => {
            const hasText = this.elements.messageInput.value.trim().length > 0;
            this.elements.sendBtn.disabled = !hasText;
        });

        // New session button
        this.elements.newSessionBtn?.addEventListener('click', () => this.startNewSession());

        // Suggestion chips
        this.elements.suggestionChips.forEach(chip => {
            chip.addEventListener('click', () => {
                this.elements.messageInput.value = chip.textContent;
                this.elements.sendBtn.disabled = false;
                this.handleSendMessage();
            });
        });

        // Close sidebar when clicking outside (mobile)
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                if (!this.elements.sidebar.contains(e.target) && 
                    !this.elements.menuToggle.contains(e.target) &&
                    this.elements.sidebar.classList.contains('open')) {
                    this.elements.sidebar.classList.remove('open');
                }
            }
        });
    }

    /**
     * Setup textarea auto-resize
     */
    setupTextareaAutoResize() {
        this.elements.messageInput.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 150) + 'px';
        });
    }

    /**
     * Select a goal from onboarding
     */
    async selectGoal(card) {
        const goal = card.getAttribute('data-goal');
        this.selectedGoal = goal;
        
        // Visual feedback
        card.style.transform = 'scale(1.1)';
        card.style.opacity = '0.7';
        
        try {
            // Create a new session if needed
            if (!this.sessionId) {
                // Parse a dummy intent to create session
                const result = await LoomonAIAPI.parseIntent(`목표: ${goal}`, null, []);
                this.sessionId = result.session_id;
                this.saveSession();
            }
            
            // Set the goal for this session
            await LoomonAIAPI.setGoal(this.sessionId, goal);
            
            setTimeout(() => {
                this.completeOnboarding(goal);
            }, 300);
            
        } catch (error) {
            console.error('Error setting goal:', error);
            // Still complete onboarding even if goal setting fails
            setTimeout(() => {
                this.completeOnboarding(goal);
            }, 300);
        }
    }

    /**
     * Complete onboarding and transition to main app
     */
    completeOnboarding(goal) {
        localStorage.setItem('loomon_ai_onboarding_completed', 'true');
        if (goal) {
            localStorage.setItem('loomon_ai_user_goal', goal);
        }
        
        // Fade out onboarding
        this.elements.onboardingScreen.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        this.elements.onboardingScreen.style.opacity = '0';
        this.elements.onboardingScreen.style.transform = 'scale(0.95)';
        
        setTimeout(() => {
            this.elements.onboardingScreen.style.display = 'none';
            this.elements.appContainer.classList.remove('hidden');
            
            // Setup goal-based UI
            if (goal) {
                this.setupGoalBasedUI(goal);
            }
            
            this.showToast(`환영합니다! 무엇이든 물어보세요.`, 'success');
        }, 500);
    }

    /**
     * Setup goal-based UI customization
     */
    setupGoalBasedUI(goal) {
        const goalConfig = {
            '알기': {
                icon: '🧠',
                subtitle: '정보를 찾고 이해하는 것을 도와드릴게요',
                actions: [
                    { icon: '🔍', text: '검색', prompt: '에 대해 알려줘' },
                    { icon: '📊', text: '비교', prompt: '와/과 의 차이점을 설명해줘' },
                    { icon: '💡', text: '설명', prompt: '는/은 무엇인가요?' },
                    { icon: '📚', text: '요약', prompt: '를/을 간단히 요약해줘' },
                ],
                suggestions: [
                    'Python과 JavaScript의 차이점',
                    'REST API란 무엇인가요?',
                    '딥러닝의 기본 개념 설명',
                    'Docker와 Kubernetes 비교',
                ]
            },
            '하기': {
                icon: '⚡',
                subtitle: '문제를 해결하고 실행하는 것을 도와드릴게요',
                actions: [
                    { icon: '🐛', text: '디버깅', prompt: ' 에러를 해결해줘' },
                    { icon: '⚙️', text: '최적화', prompt: '를/을 최적화해줘' },
                    { icon: '🔧', text: '수정', prompt: '를/을 고쳐줘' },
                    { icon: '🚀', text: '배포', prompt: '배포 방법 알려줘' },
                ],
                suggestions: [
                    'React 렌더링 최적화 방법',
                    'Django ORM N+1 문제 해결',
                    'Git merge conflict 해결',
                    'API 응답 속도 개선',
                ]
            },
            '만들기': {
                icon: '🎨',
                subtitle: '새로운 것을 만드는 것을 도와드릴게요',
                actions: [
                    { icon: '💻', text: '코드', prompt: '코드를 작성해줘' },
                    { icon: '🎨', text: '디자인', prompt: 'UI를 디자인해줘' },
                    { icon: '📝', text: '문서', prompt: '문서를 작성해줘' },
                    { icon: '🏗️', text: '구조', prompt: '아키텍처를 설계해줘' },
                ],
                suggestions: [
                    'React 로그인 컴포넌트 만들기',
                    'REST API CRUD 구현',
                    'PostgreSQL 데이터베이스 스키마 설계',
                    '반응형 네비게이션 바 만들기',
                ]
            },
            '배우기': {
                icon: '📚',
                subtitle: '새로운 것을 배우는 것을 도와드릴게요',
                actions: [
                    { icon: '📖', text: '튜토리얼', prompt: ' 튜토리얼을 알려줘' },
                    { icon: '✍️', text: '연습', prompt: ' 연습 문제를 내줘' },
                    { icon: '🎯', text: '예제', prompt: ' 예제를 보여줘' },
                    { icon: '🗺️', text: '로드맵', prompt: ' 학습 로드맵을 알려줘' },
                ],
                suggestions: [
                    'TypeScript 기초 배우기',
                    'Django 시작하기 튜토리얼',
                    'GraphQL 개념과 실습',
                    '알고리즘 학습 로드맵',
                ]
            }
        };

        const config = goalConfig[goal];
        if (!config) return;

        // Update goal badge
        this.elements.goalBadge.classList.remove('hidden');
        this.elements.goalIcon.textContent = config.icon;
        this.elements.goalText.textContent = goal;

        // Update subtitle
        this.elements.chatSubtitle.textContent = config.subtitle;

        // Setup quick actions
        this.elements.quickActions.classList.remove('hidden');
        this.elements.actionButtons.innerHTML = '';
        config.actions.forEach(action => {
            const btn = document.createElement('button');
            btn.className = 'action-btn';
            btn.innerHTML = `
                <span class="action-btn-icon">${action.icon}</span>
                <span class="action-btn-text">${action.text}</span>
            `;
            btn.addEventListener('click', () => {
                this.elements.messageInput.value = action.prompt;
                this.elements.messageInput.focus();
                this.elements.sendBtn.disabled = false;
            });
            this.elements.actionButtons.appendChild(btn);
        });

        // Update suggestion chips
        this.elements.suggestionChipsContainer.innerHTML = '';
        config.suggestions.forEach(suggestion => {
            const chip = document.createElement('button');
            chip.className = 'suggestion-chip';
            chip.textContent = suggestion;
            chip.addEventListener('click', () => {
                this.elements.messageInput.value = suggestion;
                this.elements.sendBtn.disabled = false;
                this.handleSendMessage();
            });
            this.elements.suggestionChipsContainer.appendChild(chip);
        });
    }

    /**
     * Skip onboarding
     */
    skipOnboarding() {
        localStorage.setItem('loomon_ai_onboarding_completed', 'true');
        this.elements.onboardingScreen.style.display = 'none';
        this.elements.appContainer.classList.remove('hidden');
        
        // Check if user has a saved goal
        const savedGoal = localStorage.getItem('loomon_ai_user_goal');
        if (savedGoal) {
            this.setupGoalBasedUI(savedGoal);
        }
    }

    /**
     * Load session from localStorage
     */
    loadSession() {
        const savedSessionId = localStorage.getItem('loomon_ai_session_id');
        if (savedSessionId) {
            this.sessionId = savedSessionId;
            this.updateSessionInfo();
        }
    }

    /**
     * Save session to localStorage
     */
    saveSession() {
        if (this.sessionId) {
            localStorage.setItem('loomon_ai_session_id', this.sessionId);
            this.updateSessionInfo();
        }
    }

    /**
     * Update session info display
     */
    updateSessionInfo() {
        if (this.sessionId) {
            const shortId = this.sessionId.substring(0, 8);
            this.elements.sessionInfo.textContent = `세션: ${shortId}...`;
        } else {
            this.elements.sessionInfo.textContent = '새 세션';
        }
    }

    /**
     * Start a new session
     */
    startNewSession() {
        this.sessionId = null;
        this.currentQuestions = [];
        this.answeredQuestions.clear();
        this.currentPromptHistoryId = null;
        this.conversationHistory = [];
        
        localStorage.removeItem('loomon_ai_session_id');
        
        // Clear messages
        this.elements.messages.innerHTML = '';
        this.elements.messages.classList.add('hidden');
        this.elements.welcomeScreen.classList.remove('hidden');
        
        // Reset chat title
        this.elements.chatTitle.textContent = '새로운 대화';
        
        this.updateSessionInfo();
        this.showToast('새 세션이 시작되었습니다', 'success');
    }

    /**
     * Handle sending a message
     */
    async handleSendMessage() {
        const message = this.elements.messageInput.value.trim();
        if (!message) return;

        // Clear input
        this.elements.messageInput.value = '';
        this.elements.messageInput.style.height = 'auto';
        this.elements.sendBtn.disabled = true;

        // Hide welcome screen, show messages
        this.elements.welcomeScreen.classList.add('hidden');
        this.elements.messages.classList.remove('hidden');

        // Add user message to UI
        this.addMessage(message, 'user');

        // Update chat title with first message
        if (this.conversationHistory.length === 0) {
            this.elements.chatTitle.textContent = message.substring(0, 50) + 
                (message.length > 50 ? '...' : '');
        }

        // Scroll to bottom
        this.scrollToBottom();

        try {
            // Show loading
            this.showLoading();

            // Step 1: Parse Intent
            const intentResult = await LoomonAIAPI.parseIntent(
                message,
                this.sessionId,
                this.conversationHistory
            );

            // Save session ID
            if (!this.sessionId) {
                this.sessionId = intentResult.session_id;
                this.saveSession();
            }

            // Add to conversation history
            this.conversationHistory.push({
                role: 'user',
                content: message,
            });

            // Step 2: Get questions if needed
            if (intentResult.needs_clarification || !this.currentQuestions.length) {
                // Show AI is analyzing
                this.addSystemMessage('🤔 AI가 추가 정보가 필요한지 확인하고 있습니다...');
                
                const questionsResult = await LoomonAIAPI.getQuestions(this.sessionId);
                
                if (questionsResult.questions && questionsResult.questions.length > 0) {
                    this.currentQuestions = questionsResult.questions;
                    this.hideLoading();
                    
                    // Add explanation message
                    this.addSystemMessage(
                        `💬 더 정확한 답변을 위해 ${questionsResult.questions.length}가지 질문을 드릴게요!`
                    );
                    
                    // Display questions one by one
                    await this.displayQuestions();
                    return;
                }
            }

            // Step 3: Generate LLM response directly if no questions
            await this.generateResponse();

        } catch (error) {
            console.error('Error handling message:', error);
            this.hideLoading();
            this.showToast(`오류: ${error.message}`, 'error');
            this.addMessage('죄송합니다. 오류가 발생했습니다. 다시 시도해주세요.', 'system');
        }
    }

    /**
     * Display context questions
     */
    async displayQuestions() {
        for (const question of this.currentQuestions) {
            await this.displaySingleQuestion(question);
        }

        // After all questions answered, generate response
        await this.generateResponse();
    }

    /**
     * Display a single question with options
     */
    displaySingleQuestion(question) {
        return new Promise((resolve) => {
            const questionDiv = document.createElement('div');
            questionDiv.className = 'question-message';
            
            // Priority indicator
            const priorityBadge = document.createElement('div');
            priorityBadge.className = 'question-priority';
            const priorityStars = '⭐'.repeat(Math.min(question.priority || 3, 5));
            priorityBadge.innerHTML = `<span class="priority-label">중요도</span> ${priorityStars}`;
            questionDiv.appendChild(priorityBadge);

            // Question text with icon
            const questionHeader = document.createElement('div');
            questionHeader.className = 'question-header';
            questionHeader.innerHTML = `
                <span class="question-icon">❓</span>
                <span class="question-text">${question.text}</span>
            `;
            questionDiv.appendChild(questionHeader);

            // Rationale (if exists)
            if (question.rationale) {
                const rationale = document.createElement('div');
                rationale.className = 'question-rationale';
                rationale.innerHTML = `
                    <span class="rationale-icon">💡</span>
                    <span class="rationale-text">${question.rationale}</span>
                `;
                questionDiv.appendChild(rationale);
            }

            // Options
            const optionsDiv = document.createElement('div');
            optionsDiv.className = 'question-options';

            const options = question.options || ['예', '아니오', '잘 모르겠어요'];
            
            options.forEach((option, index) => {
                const button = document.createElement('button');
                button.className = 'option-btn';
                button.innerHTML = `
                    <span class="option-number">${index + 1}</span>
                    <span class="option-text">${option}</span>
                `;
                
                button.addEventListener('click', async () => {
                    // Mark as selected
                    optionsDiv.querySelectorAll('.option-btn').forEach(btn => {
                        btn.classList.remove('selected');
                        btn.disabled = true;
                    });
                    button.classList.add('selected');

                    // Save answer
                    this.answeredQuestions.set(question.text, option);

                    try {
                        // Send answer to backend
                        await LoomonAIAPI.answerQuestion(
                            this.sessionId,
                            question.text,
                            option
                        );

                        // Add user's answer as message with context
                        setTimeout(() => {
                            this.addMessage(`✓ ${option}`, 'user');
                            resolve();
                        }, 300);

                    } catch (error) {
                        console.error('Error answering question:', error);
                        this.showToast('답변 저장 실패', 'error');
                        resolve();
                    }
                });

                optionsDiv.appendChild(button);
            });

            questionDiv.appendChild(optionsDiv);
            
            // Add skip option
            const skipBtn = document.createElement('button');
            skipBtn.className = 'skip-question-btn';
            skipBtn.textContent = '⏭️ 건너뛰기';
            skipBtn.addEventListener('click', () => {
                this.addMessage('⏭️ 건너뛰기', 'user');
                resolve();
            });
            questionDiv.appendChild(skipBtn);
            
            this.elements.messages.appendChild(questionDiv);
            this.scrollToBottom();
        });
    }

    /**
     * Generate final LLM response
     */
    async generateResponse() {
        try {
            this.showLoading();

            // Get generation settings
            const internetMode = this.elements.internetModeToggle?.checked || false;
            const specificityLevel = this.elements.specificityLevel?.value || '매우 구체적';

            const result = await LoomonAIAPI.generateLLM(this.sessionId, {
                quality: 'balanced',
                internetMode: internetMode,
                specificityLevel: specificityLevel,
            });

            this.hideLoading();

            // Save prompt history ID for feedback
            this.currentPromptHistoryId = result.prompt_history_id;

            // Add response to UI
            this.addMessage(result.response, 'system', true);

            // Add to conversation history
            this.conversationHistory.push({
                role: 'assistant',
                content: result.response,
            });

            // Show model info with settings
            let modelInfo = `모델: ${result.provider} - ${result.model_used} | 토큰: ${result.tokens_used}`;
            if (internetMode) {
                modelInfo += ' | 🌐 인터넷 검색 사용';
            }
            modelInfo += ` | 구체성: ${specificityLevel}`;
            this.addSystemInfo(modelInfo);

            // Clear current questions
            this.currentQuestions = [];
            this.answeredQuestions.clear();

        } catch (error) {
            console.error('Error generating response:', error);
            this.hideLoading();
            this.showToast(`응답 생성 실패: ${error.message}`, 'error');
            this.addMessage('응답을 생성하는 중 오류가 발생했습니다.', 'system');
        }
    }

    /**
     * Add a message to the chat
     */
    addMessage(content, type = 'system', withFeedback = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;

        const bubble = document.createElement('div');
        bubble.className = 'message-bubble';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.textContent = content;

        bubble.appendChild(contentDiv);

        // Add timestamp
        const time = document.createElement('div');
        time.className = 'message-time';
        time.textContent = new Date().toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit',
        });
        bubble.appendChild(time);

        // Add feedback buttons for system messages
        if (withFeedback && type === 'system') {
            const feedbackDiv = document.createElement('div');
            feedbackDiv.className = 'feedback-buttons';

            const positiveBtn = this.createFeedbackButton('👍 좋아요', 'positive');
            const negativeBtn = this.createFeedbackButton('👎 아쉬워요', 'negative');

            feedbackDiv.appendChild(positiveBtn);
            feedbackDiv.appendChild(negativeBtn);
            bubble.appendChild(feedbackDiv);
        }

        messageDiv.appendChild(bubble);
        this.elements.messages.appendChild(messageDiv);

        this.scrollToBottom();
    }

    /**
     * Add system message (AI status updates)
     */
    addSystemMessage(content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'system-status-message';
        messageDiv.innerHTML = `
            <div class="status-icon">🤖</div>
            <div class="status-text">${content}</div>
        `;
        this.elements.messages.appendChild(messageDiv);
        this.scrollToBottom();
    }

    /**
     * Add system info message
     */
    addSystemInfo(content) {
        const infoDiv = document.createElement('div');
        infoDiv.style.cssText = `
            text-align: center;
            padding: 8px;
            margin: 8px 0;
            font-size: 12px;
            color: var(--text-tertiary);
            font-family: monospace;
        `;
        infoDiv.textContent = content;
        this.elements.messages.appendChild(infoDiv);
    }

    /**
     * Create feedback button
     */
    createFeedbackButton(text, sentiment) {
        const button = document.createElement('button');
        button.className = `feedback-btn ${sentiment}`;
        button.textContent = text;

        button.addEventListener('click', async () => {
            try {
                await LoomonAIAPI.submitFeedback(
                    this.sessionId,
                    `User ${sentiment} feedback`,
                    sentiment,
                    this.currentPromptHistoryId
                );

                button.disabled = true;
                button.style.opacity = '0.5';
                this.showToast('피드백이 전송되었습니다', 'success');

            } catch (error) {
                console.error('Error submitting feedback:', error);
                this.showToast('피드백 전송 실패', 'error');
            }
        });

        return button;
    }

    /**
     * Show loading indicator
     */
    showLoading() {
        this.elements.loadingIndicator.style.display = 'flex';
        this.scrollToBottom();
    }

    /**
     * Hide loading indicator
     */
    hideLoading() {
        this.elements.loadingIndicator.style.display = 'none';
    }

    /**
     * Scroll chat to bottom
     */
    scrollToBottom() {
        setTimeout(() => {
            this.elements.chatContainer.scrollTop = this.elements.chatContainer.scrollHeight;
        }, 100);
    }

    /**
     * Show toast notification
     */
    showToast(message, type = 'info') {
        const toast = this.elements.toast;
        toast.textContent = message;
        toast.className = `toast ${type} show`;

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new LoomonAIApp();
});
