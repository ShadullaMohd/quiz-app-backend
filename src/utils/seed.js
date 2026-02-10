const { sequelize } = require('../config/db');
const Question = require('../models/Question');
const User = require('../models/User');

const questions = [
  {
    text: "What is the capital of France?",
    options: ["Berlin", "Madrid", "Paris", "Lisbon"],
    correctOptionIndex: 2,
    category: "Geography",
    difficulty: "easy"
  },
  {
    text: "Which planet is known as the Red Planet?",
    options: ["Earth", "Mars", "Jupiter", "Venus"],
    correctOptionIndex: 1,
    category: "Science",
    difficulty: "easy"
  },
  {
    text: "Who wrote 'Hamlet'?",
    options: ["Charles Dickens", "William Shakespeare", "Mark Twain", "Leo Tolstoy"],
    correctOptionIndex: 1,
    category: "Literature",
    difficulty: "medium"
  },
  {
    text: "What is the largest ocean on Earth?",
    options: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean", "Pacific Ocean"],
    correctOptionIndex: 3,
    category: "Geography",
    difficulty: "medium"
  },
  {
    text: "Which element has the chemical symbol 'O'?",
    options: ["Gold", "Oxygen", "Osmium", "Olive"],
    correctOptionIndex: 1,
    category: "Science",
    difficulty: "easy"
  }
];

const seedDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('PostgreSQL Connected');
    
    // Sync models to ensure tables exist
    await sequelize.sync({ force: true }); // WARNING: This drops tables!
    console.log('Database Synced (Tables Recreated)');

    await Question.bulkCreate(questions);
    console.log('Questions seeded');

    // Create a dummy user
    await User.create({
        name: 'Test User',
        email: 'test@example.com',
        firebaseUid: 'mock-uid-12345',
        coins: 500
    });
    console.log('Test User seeded');

    process.exit();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seedDB();
