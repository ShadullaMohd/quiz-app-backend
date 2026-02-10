const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

exports.generateQuestions = async (category, difficulty, count = 5) => {
  if (!process.env.OPENAI_API_KEY) {
    console.warn("OPENAI_API_KEY not set. Returning empty array.");
    return null;
  }

  const prompt = `Generate ${count} multiple-choice questions for a quiz app.
  Category: ${category}
  Difficulty: ${difficulty}
  
  Output format must be a strictly valid JSON array of objects with this structure:
  [
    {
      "text": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctOptionIndex": 0,
      "category": "${category}",
      "difficulty": "${difficulty}"
    }
  ]
  Do not include any markdown formatting (like \`\`\`json). Just the raw JSON string.`;

  try {
    const completion = await openai.chat.completions.create({
      messages: [{ role: "system", content: "You are a helpful assistant that generates quiz questions in JSON format." }, { role: "user", content: prompt }],
      model: "gpt-3.5-turbo",
    });

    const content = completion.choices[0].message.content.trim();
    // Remove markdown code blocks if present, just in case
    const jsonString = content.replace(/^```json/, '').replace(/```$/, '').trim();
    
    const questions = JSON.parse(jsonString);
    return questions;
  } catch (error) {
    console.error("OpenAI Error:", error);
    return null;
  }
};
