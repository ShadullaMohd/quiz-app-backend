const { sequelize } = require('../config/db');
const Question = require('../models/Question');
const { generateQuestions } = require('../services/geminiService');

const topics = [
  'React',
  'JavaScript',
  'HTML',
  'CSS',
  'Frontend Development',
  'Backend Development',
  'Node.js',
  'Express.js'
];

const seedWithAI = async () => {
  try {
    await sequelize.authenticate();
    console.log('PostgreSQL Connected');

    // Sync models (optional: force true to reset DB, verify with user preference usually, but for seed script often reset)
    // The original seed.js used force: true. I will stick to that to ensure clean state or just append?
    // The user asked to "add more", implying appending. But `seed.js` had `force: true`.
    // If I use `force: true` I lose existing data. The user has "d:\Quiz App\QuizApp\backend\src\utils\seed.js" which uses `force: true`.
    // I should probably NOT use `force: true` if I want to "add more", but if the user wants a fresh set with these new topics, `force: true` is cleaner.
    // However, "add more" suggests keeping existing.
    // Let's safe side: check if I should append.
    // Actually, `seed.js` drops everything. If I want to "add more" to the *application*, I can just seed these new ones.
    // But if I want to *keep* the old ones, I should not `force: true`.
    // If I don't `force: true`, I might have duplicates if run multiple times, but I can live with that or check for existence.
    // The original `seed.js` had `force: true` so I should probably follow that pattern OR ask.
    // Given the user said "add more like...", they probably want these topics available.
    // I will use `force: false` to append, so I don't wipe out their existing users or other data if any.
    // But wait, if I don't sync, I rely on tables existing.
    // I'll assume tables exist or `sync()` without force.
    
    await sequelize.sync({ force: false }); 
    console.log('Database Synced');

    for (const topic of topics) {
      console.log(`Generating questions for ${topic}...`);
      try {
        const questions = await generateQuestions(topic, 5, 'medium');
        
        if (questions.length > 0) {
          const questionsWithCategory = questions.map(q => ({
            ...q,
            category: topic,
            difficulty: 'medium'
          }));

          await Question.bulkCreate(questionsWithCategory);
          console.log(`Seeded ${questions.length} questions for ${topic}`);
        } else {
          console.log(`No questions generated for ${topic}`);
        }
      } catch (err) {
        console.error(`Failed to seed ${topic}:`, err.message);
      }
      
      // Delay to avoid rate limits
      console.log('Waiting 20 seconds to avoid rate limits...');
      await new Promise(resolve => setTimeout(resolve, 20000));
    }

    console.log('AI Seeding Complete');
    process.exit();
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
};

seedWithAI();
