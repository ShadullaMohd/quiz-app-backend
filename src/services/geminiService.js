const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const generateQuestions = async (topic, count = 5, difficulty = 'medium') => {
  const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

  const prompt = `Generate ${count} multiple-choice quiz questions about "${topic}" with difficulty level "${difficulty}".
  
  The output must be a valid JSON array of objects. Each object must have the following structure:
  {
    "text": "Question text here",
    "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
    "correctOptionIndex": 0 // Index (0-3) of the correct option
  }
  
  Do not include any markdown formatting like \`\`\`json or \`\`\`. Just return the raw JSON array.`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Clean up response if it contains markdown code blocks
    const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(jsonString);
  } catch (error) {
    console.error("Error generating questions:", error);
    const fs = require('fs');
    fs.appendFileSync('gemini_error.log', `Error for ${topic}: ${JSON.stringify(error, null, 2)}\nMessage: ${error.message}\nStack: ${error.stack}\n`);
    return [];
  }
};

module.exports = { generateQuestions };
