const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const rooms = {};

io.on('connection', (socket) => {
    socket.on('joinRoom', (roomId) => {
        socket.join(roomId);
        if (!rooms[roomId]) {
            rooms[roomId] = { players: [], s1: 0, s2: 0 };
        }
        const room = rooms[roomId];
        if (room.players.length < 2 && !room.players.includes(socket.id)) {
            room.players.push(socket.id);
        }
        const playerIndex = room.players.indexOf(socket.id);
        socket.emit('playerAssigned', { playerIndex, roomId });

        if (room.players.length === 2) {
            io.to(roomId).emit('startMatch', {
                s1: room.s1,
                s2: room.s2,
                gameIndex: Math.floor(Math.random() * 2)
            });
        }
    });

    socket.on('gameAction', ({ roomId, data }) => {
        socket.to(roomId).emit('opponentAction', data);
    });

    socket.on('roundWon', ({ roomId, winnerIndex }) => {
        const room = rooms[roomId];
        if (!room) return;
        if (winnerIndex === 0) room.s1++;
        else room.s2++;

        if (room.s1 >= 5 || room.s2 >= 5) {
            io.to(roomId).emit('matchOver', { winnerIndex, s1: room.s1, s2: room.s2 });
            delete rooms[roomId];
        } else {
            io.to(roomId).emit('nextRound', {
                s1: room.s1,
                s2: room.s2,
                gameIndex: Math.floor(Math.random() * 2)
            });
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => console.log('Server bereit'));
