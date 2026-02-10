const socketIo = require('socket.io');
const { Sequelize } = require('sequelize');
const Question = require('../models/Question');
const User = require('../models/User');

let io;
const activeRooms = {}; 
const waitingQueue = []; 

exports.init = (server) => {
  io = socketIo(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
  });

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // --- SOLO MODE ---
    // --- SOLO MODE ---
    socket.on('start_solo', async ({ userId, numQuestions, category, difficulty }) => {
        const roomId = `solo_${socket.id}_${Date.now()}`;
        
        let questions = [];
        const geminiService = require('./geminiService');
        
        if (category && difficulty) {
            console.log(`Fetching questions from Gemini: ${category} - ${difficulty}`);
            try {
                // Ensure numQuestions is an integer
                const count = parseInt(numQuestions) || 5;
                const aiQuestions = await geminiService.generateQuestions(category, difficulty, count);
                
                if (aiQuestions && aiQuestions.length > 0) {
                    // Force exact count
                    questions = aiQuestions.slice(0, count);
                } else {
                    console.log('Gemini returned empty questions, falling back to DB');
                }
            } catch (err) {
                console.error('Gemini Service Error (Solo):', err.message);
                // Fallback to DB automatically since questions is empty
            }
        }

        // Fallback to DB if no AI questions
        if (questions.length === 0) {
             const where = category ? { category } : {};
             questions = await Question.findAll({
                where,
                order: [ [ Sequelize.fn('RANDOM') ] ],
                limit: numQuestions || 5,
                raw: true // Get plain objects
            });
        }
        
        activeRooms[roomId] = {
            questions, // already plain objects
            currentQuestionIndex: 0,
            players: { [socket.id]: { score: 0, userId, answers: [] } },
            type: 'solo',
            timer: null,
            status: 'playing'
        };

        socket.join(roomId);
        socket.emit('game_started', { roomId });
        sendQuestion(roomId, 0);
    });

    // --- RANDOM MATCH ---
    socket.on('join_queue', ({ userId }) => {
        waitingQueue.push({ socketId: socket.id, userId });
        
        if (waitingQueue.length >= 2) {
            const player1 = waitingQueue.shift();
            const player2 = waitingQueue.shift();
            createMatchRoom(player1, player2);
        }
    });

    // --- PRIVATE ROOM ---
    socket.on('create_room', ({ userId, numQuestions, category, difficulty }) => {
       const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
       socket.join(roomId);
       
       activeRooms[roomId] = {
           host: socket.id,
           players: { [socket.id]: { score: 0, userId, name: 'Host', answers: [] } },
           config: { 
               numQuestions: parseInt(numQuestions) || 5,
               category, 
               difficulty 
           },
           type: 'friend',
           status: 'waiting'
       };
       
       socket.emit('room_created', { roomId });
    });

    socket.on('join_room', ({ roomId, userId, name }) => {
        if (!activeRooms[roomId] || activeRooms[roomId].status !== 'waiting') {
            return socket.emit('error', 'Room not found');
        }
        socket.join(roomId);
        activeRooms[roomId].players[socket.id] = { score: 0, userId, name, answers: [] };
        io.to(roomId).emit('player_joined', { players: activeRooms[roomId].players });
    });

    socket.on('start_room_game', async ({ roomId }) => {
        const room = activeRooms[roomId];
        if (!room || room.host !== socket.id) return;
        
        // Fetch questions based on config
        const { category, difficulty, numQuestions } = room.config;
        let questions = [];
        
        if (category && difficulty) {
            const geminiService = require('./geminiService');
            console.log(`[Private] Fetching questions: ${category} - ${difficulty}`);
            try {
                const aiQuestions = await geminiService.generateQuestions(category, difficulty, numQuestions);
                if (aiQuestions && aiQuestions.length > 0) {
                    questions = aiQuestions.slice(0, numQuestions);
                }
            } catch (err) {
                 console.error('Gemini Service Error (Private):', err.message);
                 // Fallback to DB
            }
        }

        if (questions.length === 0) {
             const where = category ? { category } : {};
             questions = await Question.findAll({
                where,
                order: [ [ Sequelize.fn('RANDOM') ] ],
                limit: numQuestions,
                raw: true
            });
        }
        
        room.questions = questions;
        room.currentQuestionIndex = 0;
        room.status = 'playing';

        io.to(roomId).emit('game_started', { roomId });
        sendQuestion(roomId, 0);
    });

    // --- GAMEPLAY ---
    // --- GAMEPLAY ---
    socket.on('submit_answer', ({ roomId, answerIndex, timeRemaining }) => {
        handleAnswerSubmission(socket, roomId, answerIndex, timeRemaining);
    });

    socket.on('next_question', ({ roomId, answerIndex, timeRemaining }) => {
        const room = activeRooms[roomId];
        if (!room || room.status !== 'playing') return;

        // ALWAYS process the answer (even if null/timeout) to ensure it appears in history
        handleAnswerSubmission(socket, roomId, answerIndex, timeRemaining);


        // Only skip timer/advance immediately if it's solo mode
        if (room.type === 'solo') {
            if (room.timer) clearInterval(room.timer);
            room.currentQuestionIndex++;
            sendQuestion(roomId, room.currentQuestionIndex);
        }
    });

    function handleAnswerSubmission(socket, roomId, answerIndex, timeRemaining) {
        const room = activeRooms[roomId];
        if (!room || room.status !== 'playing') return;

        const currentQ = room.questions[room.currentQuestionIndex];
        // If already answered this question, ignore (prevent double submit)
        // logic needed to track if current Q already answered by this player
        
        const isCorrect = (answerIndex !== null && answerIndex !== undefined) 
                          ? currentQ.correctOptionIndex === answerIndex 
                          : false;

        if (room.players[socket.id]) {
            room.players[socket.id].answers.push({
                question: currentQ.text,
                options: currentQ.options,
                correctOptionIndex: currentQ.correctOptionIndex,
                selectedOptionIndex: answerIndex,
                isCorrect
            });

            if (isCorrect) {
                 const score = 10 + (timeRemaining || 0);
                 room.players[socket.id].score += score;
            }
        }
        io.to(roomId).emit('opponent_progress', { socketId: socket.id, isCorrect });
    }

    socket.on('disconnect', () => {
        // Cleanup logic
    });
  });
};

async function createMatchRoom(p1, p2) {
    const roomId = `match_${Date.now()}`;
    const io = exports.getIO();
    
    const s1 = io.sockets.sockets.get(p1.socketId);
    const s2 = io.sockets.sockets.get(p2.socketId);
    
    if (s1) s1.join(roomId);
    if (s2) s2.join(roomId);

    const questions = await Question.findAll({
        order: [ [ Sequelize.fn('RANDOM') ] ],
        limit: 5,
        raw: true
    });

    activeRooms[roomId] = {
        questions,
        currentQuestionIndex: 0,
        players: { 
            [p1.socketId]: { score: 0, userId: p1.userId, answers: [] },
            [p2.socketId]: { score: 0, userId: p2.userId, answers: [] }
        },
        type: 'match',
        status: 'playing',
        timer: null
    };

    io.to(roomId).emit('match_found', { roomId, opponent: 'Opponent' });
    
    setTimeout(() => {
        io.to(roomId).emit('game_started', { roomId });
        sendQuestion(roomId, 0);
    }, 2000);
}

function sendQuestion(roomId, index) {
    const room = activeRooms[roomId];
    if (!room) return;
    
    // Clear any existing timer to prevent phantom intervals
    if (room.timer) clearInterval(room.timer);

    if (index >= room.questions.length) {
        endGame(roomId);
        return;
    }

    const question = room.questions[index];
    // With raw: true, questions are plain objects. Options is a JSON array already parsed by Sequelize if defined correctly, 
    // but typically Sequelize calls it parsing when coming from DB. 
    // If it's stored as JSONB, it returns as array/object.
    
    // Dynamic Time Calculation
    let timeLimit = 15; // Increased Base time to 15s

    // Use difficulty from question OR room config (for AI questions)
    const difficulty = question.difficulty || room?.config?.difficulty || 'medium';

    // Adjust for difficulty
    if (difficulty === 'medium') timeLimit += 5;
    if (difficulty === 'hard') timeLimit += 10;

    // Adjust for length (approx 5s for every 100 chars over 50) - check if text exists
    if (question.text && typeof question.text === 'string') {
        if (question.text.length > 50) timeLimit += 5;
        if (question.text.length > 150) timeLimit += 5;
        if (question.text.length > 250) timeLimit += 5;
    }
    
    // Enforce Minimum Time
    if (timeLimit < 15) timeLimit = 15;

    console.log(`[Timer] Room: ${roomId}, Q: ${index}, Time: ${timeLimit}s`);

    const questionPayload = {
        text: question.text,
        options: question.options,
        category: question.category,
        index: index + 1,
        total: room.questions.length,
        timeLimit: timeLimit
    };

    io.to(roomId).emit('new_question', questionPayload);

    let timeLeft = timeLimit;
    room.timer = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
            clearInterval(room.timer);
            room.currentQuestionIndex++;
            sendQuestion(roomId, room.currentQuestionIndex);
        }
    }, 1000);
}

async function endGame(roomId) {
    const room = activeRooms[roomId];
    if (room.timer) clearInterval(room.timer);
    room.status = 'finished';
    
    // Update Stats in DB
    for (const socketId in room.players) {
        const p = room.players[socketId];
        // p.userId should now be the Postgres ID (from start_solo/join)
        const user = await User.findByPk(p.userId);
        if (user) {
            user.coins += p.score; // Simple reward logic
            // Update wins/losses logic here
            await user.save();
        }
    }

    io.to(roomId).emit('game_over', { players: room.players });
    delete activeRooms[roomId];
}

exports.getIO = () => io;
