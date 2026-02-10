const { sequelize } = require('../config/db');
const Question = require('../models/Question');

const countQuestions = async () => {
  try {
    await sequelize.authenticate();
    const counts = await Question.count({
      group: ['category']
    });
    console.log('Question Counts by Category:');
    counts.forEach(c => {
      console.log(`${c.category}: ${c.count}`);
    });
    process.exit();
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
};

countQuestions();
