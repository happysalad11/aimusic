// API Configuration
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';

// DOM Elements
const apiKeyInput = document.getElementById('apiKey');
const toggleApiKeyBtn = document.getElementById('toggleApiKey');
const saveApiKeyBtn = document.getElementById('saveApiKey');
const apiStatus = document.getElementById('apiStatus');
const topicInput = document.getElementById('topic');
const generateBtn = document.getElementById('generateBtn');
const loadingSection = document.getElementById('loadingSection');
const resultSection = document.getElementById('resultSection');
const styleOutput = document.getElementById('styleOutput');
const lyricsOutput = document.getElementById('lyricsOutput');
const copyBtn = document.getElementById('copyBtn');
const toast = document.getElementById('toast');

// State Management
let isGenerating = false;

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    loadStoredApiKey();
});

function initializeEventListeners() {
    // API Key Toggle
    toggleApiKeyBtn.addEventListener('click', toggleApiKeyVisibility);
    
    // API Key Save Button
    saveApiKeyBtn.addEventListener('click', saveApiKeyManually);
    
    // API Key Input Enter Key
    apiKeyInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            saveApiKeyManually();
        }
    });
    
    // Generate Button
    generateBtn.addEventListener('click', generateLyrics);
    
    // Copy Button
    copyBtn.addEventListener('click', copyToClipboard);
    
    // Enter key support for topic input
    topicInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && e.ctrlKey) {
            generateLyrics();
        }
    });
}

// API Key Management
function toggleApiKeyVisibility() {
    const type = apiKeyInput.type === 'password' ? 'text' : 'password';
    const icon = toggleApiKeyBtn.querySelector('i');
    
    apiKeyInput.type = type;
    icon.className = type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
}

function saveApiKeyManually() {
    const apiKey = apiKeyInput.value.trim();
    
    if (!apiKey) {
        showApiStatus('API 키를 입력해주세요.', 'error');
        apiKeyInput.focus();
        return;
    }
    
    if (apiKey.length < 10) {
        showApiStatus('올바른 API 키를 입력해주세요.', 'error');
        apiKeyInput.focus();
        return;
    }
    
    try {
        localStorage.setItem('gemini_api_key', apiKey);
        showApiStatus('API 키가 성공적으로 저장되었습니다!', 'saved');
        showToast('API 키가 저장되었습니다!');
        
        // 저장 버튼 애니메이션
        const originalHTML = saveApiKeyBtn.innerHTML;
        saveApiKeyBtn.innerHTML = '<i class="fas fa-check"></i> 저장됨';
        saveApiKeyBtn.style.background = '#22c55e';
        
        setTimeout(() => {
            saveApiKeyBtn.innerHTML = originalHTML;
            saveApiKeyBtn.style.background = '';
        }, 2000);
        
    } catch (error) {
        console.error('API 키 저장 오류:', error);
        showApiStatus('저장 중 오류가 발생했습니다.', 'error');
        showToast('저장에 실패했습니다.', 'error');
    }
}

function loadStoredApiKey() {
    try {
        const storedKey = localStorage.getItem('gemini_api_key');
        if (storedKey) {
            apiKeyInput.value = storedKey;
            showApiStatus('저장된 API 키를 불러왔습니다.', 'success');
            
            // 3초 후 상태 메시지 숨기기
            setTimeout(() => {
                hideApiStatus();
            }, 3000);
        }
    } catch (error) {
        console.error('API 키 불러오기 오류:', error);
    }
}

function showApiStatus(message, type) {
    apiStatus.innerHTML = `<i class="fas fa-${getStatusIcon(type)}"></i> ${message}`;
    apiStatus.className = `api-status ${type} show`;
}

function hideApiStatus() {
    apiStatus.classList.remove('show');
}

function getStatusIcon(type) {
    switch (type) {
        case 'success': return 'check-circle';
        case 'error': return 'exclamation-circle';
        case 'saved': return 'save';
        default: return 'info-circle';
    }
}

// Toast Notifications
function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Validation
function validateInputs() {
    const apiKey = apiKeyInput.value.trim();
    const topic = topicInput.value.trim();
    
    if (!apiKey) {
        showToast('API 키를 입력해주세요.', 'error');
        apiKeyInput.focus();
        return false;
    }
    
    if (!topic) {
        showToast('노래 주제를 입력해주세요.', 'error');
        topicInput.focus();
        return false;
    }
    
    if (topic.length < 5) {
        showToast('더 구체적인 주제를 입력해주세요. (최소 5글자)', 'error');
        topicInput.focus();
        return false;
    }
    
    return true;
}

// UI State Management
function setLoadingState(loading) {
    isGenerating = loading;
    generateBtn.disabled = loading;
    
    if (loading) {
        loadingSection.style.display = 'block';
        resultSection.style.display = 'none';
        generateBtn.innerHTML = '<i class="fas fa-spinner spinning"></i> 생성 중...';
    } else {
        loadingSection.style.display = 'none';
        generateBtn.innerHTML = '<i class="fas fa-magic"></i> 노래 가사 생성하기';
    }
}

// Gemini API Integration
async function callGeminiAPI(prompt, apiKey) {
    try {
        const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    temperature: 0.8,
                    topK: 40,
                    topP: 0.9,
                    maxOutputTokens: 2048,
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || `API 요청 실패: ${response.status}`);
        }

        const data = await response.json();
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            throw new Error('API 응답 형식이 올바르지 않습니다.');
        }

        return data.candidates[0].content.parts[0].text;
    } catch (error) {
        console.error('Gemini API 오류:', error);
        throw error;
    }
}

// Prompt Engineering
function createPrompt(topic) {
    return `당신은 전문적인 작사가입니다. 주어진 주제를 바탕으로 SUNO AI에서 사용할 수 있는 형식의 노래 가사와 스타일을 생성해주세요.

주제: ${topic}

다음 요구사항을 반드시 지켜주세요:

1. **스타일 추천**: 이 주제에 가장 어울리는 음악 스타일을 2-3개 추천해주세요. (예: ballad, pop, rock, electronic, folk, jazz, R&B, hip-hop 등)

2. **SUNO AI 형식 가사**: 다음 구조로 가사를 작성해주세요:
   - [Verse 1], [Chorus], [Verse 2], [Chorus], [Bridge], [Chorus] 형태
   - 각 섹션은 명확히 구분되어야 함
   - 한국어로 작성
   - 감정적이고 공감할 수 있는 내용
   - 총 길이는 3-4분 분량

3. **출력 형식**:
   반드시 다음과 같은 형식으로 응답해주세요:

   **스타일:**
   [추천 스타일들을 쉼표로 구분하여 나열]

   **가사:**
   [SUNO AI 형식의 완전한 가사]

주제를 깊이 있게 해석하여 듣는 이의 감정을 움직일 수 있는 가사를 만들어주세요. 클리셰를 피하고 독창적이면서도 보편적으로 공감할 수 있는 내용으로 작성해주세요.`;
}

// Response Processing
function processGeminiResponse(response) {
    try {
        // 스타일과 가사 분리
        const styleMatch = response.match(/\*\*스타일:\*\*\s*(.*?)(?=\*\*가사:\*\*|$)/s);
        const lyricsMatch = response.match(/\*\*가사:\*\*\s*(.*?)$/s);
        
        let style = '';
        let lyrics = '';
        
        if (styleMatch && styleMatch[1]) {
            style = styleMatch[1].trim();
        } else {
            // 대안 패턴 시도
            const altStyleMatch = response.match(/스타일[:：]\s*(.*?)(?=가사[:：]|$)/s);
            if (altStyleMatch && altStyleMatch[1]) {
                style = altStyleMatch[1].trim();
            }
        }
        
        if (lyricsMatch && lyricsMatch[1]) {
            lyrics = lyricsMatch[1].trim();
        } else {
            // 대안 패턴 시도
            const altLyricsMatch = response.match(/가사[:：]\s*(.*?)$/s);
            if (altLyricsMatch && altLyricsMatch[1]) {
                lyrics = altLyricsMatch[1].trim();
            }
        }
        
        // 만약 패턴 매칭이 실패하면 전체 응답을 가사로 사용
        if (!style && !lyrics) {
            lyrics = response.trim();
            style = "pop, ballad"; // 기본 스타일
        }
        
        return { style, lyrics };
    } catch (error) {
        console.error('응답 처리 오류:', error);
        return {
            style: "pop, ballad",
            lyrics: response.trim()
        };
    }
}

// Display Results
function displayResults(style, lyrics) {
    styleOutput.textContent = style;
    lyricsOutput.textContent = lyrics;
    resultSection.style.display = 'block';
    
    // 결과 섹션으로 스크롤
    resultSection.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
    });
}

// Copy to Clipboard
async function copyToClipboard() {
    try {
        const style = styleOutput.textContent;
        const lyrics = lyricsOutput.textContent;
        
        const combinedText = `스타일: ${style}\n\n가사:\n${lyrics}`;
        
        await navigator.clipboard.writeText(combinedText);
        showToast('클립보드에 복사되었습니다!');
        
        // 복사 버튼 애니메이션
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '<i class="fas fa-check"></i> 복사 완료!';
        copyBtn.style.background = '#A0F7B4';
        
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
            copyBtn.style.background = '';
        }, 2000);
        
    } catch (error) {
        console.error('복사 오류:', error);
        showToast('복사에 실패했습니다. 수동으로 선택해서 복사해주세요.', 'error');
    }
}

// Main Generation Function
async function generateLyrics() {
    if (isGenerating) return;
    
    if (!validateInputs()) return;
    
    const apiKey = apiKeyInput.value.trim();
    const topic = topicInput.value.trim();
    
    setLoadingState(true);
    
    try {
        const prompt = createPrompt(topic);
        const response = await callGeminiAPI(prompt, apiKey);
        const { style, lyrics } = processGeminiResponse(response);
        
        displayResults(style, lyrics);
        showToast('노래 가사가 성공적으로 생성되었습니다!');
        
    } catch (error) {
        console.error('가사 생성 오류:', error);
        
        let errorMessage = '가사 생성 중 오류가 발생했습니다.';
        
        if (error.message.includes('API key')) {
            errorMessage = 'API 키를 확인해주세요.';
        } else if (error.message.includes('quota') || error.message.includes('limit')) {
            errorMessage = 'API 할당량을 초과했습니다. 잠시 후 다시 시도해주세요.';
        } else if (error.message.includes('network') || error.name === 'TypeError') {
            errorMessage = '네트워크 연결을 확인해주세요.';
        }
        
        showToast(errorMessage, 'error');
        
    } finally {
        setLoadingState(false);
    }
}

// Keyboard Shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl+Enter: 생성
    if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        generateLyrics();
    }
    
    // Ctrl+Shift+C: 복사 (결과가 있을 때)
    if (e.ctrlKey && e.shiftKey && e.key === 'C') {
        e.preventDefault();
        if (resultSection.style.display !== 'none') {
            copyToClipboard();
        }
    }
});

// Progressive Web App Support
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        // Service worker는 필요시 추가 구현
    });
}

// Analytics (optional)
function trackEvent(action, label) {
    // Google Analytics나 다른 분석 도구 연동시 사용
    console.log(`Event: ${action}, Label: ${label}`);
} 