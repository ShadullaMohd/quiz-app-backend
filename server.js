require('dotenv').config();
const http = require('http');
const app = require('./app');
const socketService = require('./src/services/socketService');
const { connectDB } = require('./src/config/db');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize Socket.io
socketService.init(server);

// Connect to Database
connectDB().then(() => {
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
});
