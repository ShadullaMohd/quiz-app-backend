const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  try {
      // For some versions of the SDK, listModels might not be directly exposed on genAI or might need different access.
      // However, usually it's on the client or via a specific manager.
      // Let's try to just check if we can get a simple model first, or if we can find a way to list.
      // The current node SDK might not show listModels easily in the main entry.
      // Let's try to assume 'gemini-1.5-flash' is correct but maybe the key has issues or it's a regional thing.
      
      // Actually, let's try a very basic generation with 'gemini-pro' and 'gemini-1.5-flash' again but logging specifically.
      
      const fs = require('fs');
      const log = (msg) => {
          console.log(msg);
          fs.appendFileSync('debug_log.txt', msg + '\n');
      };

      const https = require('https');
      
      const apiKey = process.env.GEMINI_API_KEY;
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
      
      log(`Fetching models from: ${url.replace(apiKey, 'HIDDEN_KEY')}`);
      
      https.get(url, (res) => {
          let data = '';
          res.on('data', (chunk) => {
              data += chunk;
          });
          res.on('end', () => {
              try {
                  const json = JSON.parse(data);
                  log(JSON.stringify(json, null, 2));
              } catch (e) {
                  log(`Error parsing response: ${e.message} - Body: ${data}`);
              }
          });
      }).on('error', (e) => {
          log(`Error fetching models: ${e.message}`);
      });
      
  } catch (error) {
    console.error("Error:", error);
  }
}

listModels();
