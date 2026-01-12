const DICTIONARY_URL = 'https://raw.githubusercontent.com/kateryna-bobrovnyk/obscene-ukr/master/obscene_dictionary.txt';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

let apiKey = localStorage.getItem('openai_api_key') || '';

// Load saved API key on page load
window.addEventListener('DOMContentLoaded', () => {
    if (apiKey) {
        document.getElementById('apiKey').value = apiKey;
    }
});

function saveApiKey() {
    const keyInput = document.getElementById('apiKey');
    apiKey = keyInput.value.trim();
    
    if (apiKey) {
        localStorage.setItem('openai_api_key', apiKey);
        showMessage('API key saved successfully!', 'success');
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
