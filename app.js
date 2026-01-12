const DICTIONARY_URL = 'https://raw.githubusercontent.com/kateryna-bobrovnyk/obscene-ukr/master/obscene_dictionary.txt';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

let apiKey = localStorage.getItem('openai_api_key') || '';
let backgroundWordsCache = [];

// Load saved API key on page load
window.addEventListener('DOMContentLoaded', () => {
    if (apiKey) {
        document.getElementById('apiKey').value = apiKey;
    }
    // Load background words
    loadBackgroundWords();
});

async function loadBackgroundWords() {
    try {
        const words = await fetchWordList();
        // Get 20 random words
        const selectedWords = [];
        const usedIndices = new Set();
        
        while (selectedWords.length < 20 && selectedWords.length < words.length) {
            const randomIndex = Math.floor(Math.random() * words.length);
            if (!usedIndices.has(randomIndex)) {
                usedIndices.add(randomIndex);
                selectedWords.push(words[randomIndex].trim());
            }
        }
        
        backgroundWordsCache = selectedWords;
        displayBackgroundWords(selectedWords);
    } catch (error) {
        console.error('Failed to load background words:', error);
    }
}

function displayBackgroundWords(words) {
    const container = document.getElementById('backgroundWords');
    container.innerHTML = '';
    
    words.forEach((word, index) => {
        const bubble = document.createElement('div');
        bubble.className = 'comic-bubble';
        
        // Random position
        const randomX = Math.random() * 90; // 0-90%
        const randomY = Math.random() * 90; // 0-90%
        
        // Random rotation
        const randomRotation = (Math.random() - 0.5) * 30; // -15 to 15 degrees
        
        // Random size
        const sizes = ['small', 'medium', 'large'];
        const randomSize = sizes[Math.floor(Math.random() * sizes.length)];
        
        // Random style
        const styles = ['style1', 'style2', 'style3', 'style4'];
        const randomStyle = styles[Math.floor(Math.random() * styles.length)];
        
        bubble.classList.add(randomSize, randomStyle);
        bubble.style.left = `${randomX}%`;
        bubble.style.top = `${randomY}%`;
        bubble.style.transform = `rotate(${randomRotation}deg)`;
        bubble.textContent = word;
        
        // Add animation delay
        bubble.style.animationDelay = `${index * 0.1}s`;
        
        container.appendChild(bubble);
    });
}

function openSettings() {
    document.getElementById('settingsModal').style.display = 'flex';
    // Focus on the input field
    setTimeout(() => {
        document.getElementById('apiKey').focus();
    }, 100);
}

function closeSettings() {
    document.getElementById('settingsModal').style.display = 'none';
}

// Close modal when clicking outside
window.addEventListener('click', (event) => {
    const modal = document.getElementById('settingsModal');
    if (event.target === modal) {
        closeSettings();
    }
});

function saveApiKey() {
    const keyInput = document.getElementById('apiKey');
    apiKey = keyInput.value.trim();
    
    if (apiKey) {
        localStorage.setItem('openai_api_key', apiKey);
        showMessage('API key saved successfully!', 'success');
        closeSettings();
    } else {
        showMessage('Please enter a valid API key', 'error');
    }
}

function showMessage(message, type) {
    const errorDiv = document.getElementById('error');
    errorDiv.textContent = message;
    errorDiv.className = type === 'success' ? 'success' : 'error';
    errorDiv.style.display = 'block';
    
    setTimeout(() => {
        errorDiv.style.display = 'none';
    }, 3000);
}

async function fetchWordList() {
    try {
        const response = await fetch(DICTIONARY_URL);
        if (!response.ok) {
            throw new Error('Failed to fetch word list');
        }
        const text = await response.text();
        const words = text.split('\n').filter(word => word.trim() !== '');
        return words;
    } catch (error) {
        throw new Error(`Error fetching words: ${error.message}`);
    }
}

function getRandomWord(words) {
    const randomIndex = Math.floor(Math.random() * words.length);
    return words[randomIndex].trim();
}

async function generateExampleSentence(word) {
    if (!apiKey) {
        throw new Error('Please enter your OpenAI API key first');
    }

    try {
        const response = await fetch(OPENAI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [
                    {
                        role: 'system',
                        content: 'You are a helpful assistant that creates example sentences in Ukrainian.'
                    },
                    {
                        role: 'user',
                        content: `Create a simple example sentence in Ukrainian using the word "${word}". Just provide the sentence without any additional explanation.`
                    }
                ],
                temperature: 0.7,
                max_tokens: 150
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'Failed to generate example');
        }

        const data = await response.json();
        return data.choices[0].message.content.trim();
    } catch (error) {
        throw new Error(`OpenAI API error: ${error.message}`);
    }
}

async function getWordOfTheDay() {
    // Check if API key is set, if not, open settings modal
    if (!apiKey) {
        openSettings();
        showMessage('Please enter your OpenAI API key to continue', 'error');
        return;
    }

    const loadingDiv = document.getElementById('loading');
    const resultDiv = document.getElementById('result');
    const errorDiv = document.getElementById('error');
    
    // Hide previous results
    resultDiv.style.display = 'none';
    errorDiv.style.display = 'none';
    loadingDiv.style.display = 'block';

    try {
        // Fetch word list
        const words = await fetchWordList();
        
        // Get random word
        const randomWord = getRandomWord(words);
        
        // Generate example sentence
        const exampleSentence = await generateExampleSentence(randomWord);
        
        // Display results
        document.getElementById('word').textContent = randomWord;
        document.getElementById('example').textContent = exampleSentence;
        
        loadingDiv.style.display = 'none';
        resultDiv.style.display = 'block';
        
    } catch (error) {
        loadingDiv.style.display = 'none';
        errorDiv.textContent = error.message;
        errorDiv.style.display = 'block';
    }
}
