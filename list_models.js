const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

// We need to fetch models via REST API because the SDK might not expose listModels easily or clearly
// But let's try the REST approach as in debugGemini.js but cleaner
const https = require('https');

const apiKey = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

console.log('Fetching models...');

https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
    });
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            if (json.models) {
                const fs = require('fs');
                let output = 'Available Models:\n';
                json.models.forEach(m => {
                    if (m.supportedGenerationMethods.includes('generateContent')) {
                        output += `- ${m.name} (${m.displayName})\n`;
                    }
                });
                fs.writeFileSync('models_list.txt', output);
                console.log('Models written to models_list.txt');
            } else {
                console.log('No models found or error:', json);
            }
        } catch (e) {
            console.error(`Error parsing response: ${e.message}`);
        }
    });
}).on('error', (e) => {
    console.error(`Error fetching models: ${e.message}`);
});
