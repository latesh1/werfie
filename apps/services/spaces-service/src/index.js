const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const spacesRoutes = require('./routes/spaces');

const app = express();
const PORT = 3015; // Force 3015 instead of process.env.PORT which gets overridden by pm2

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'spaces-service', port: PORT });
});

// Routes
app.use('/api/spaces', spacesRoutes);
app.use('/spaces', spacesRoutes);

app.listen(PORT, () => {
    console.log(`🎙️ Spaces Service running on port ${PORT}`);
    console.log(`🔗 LiveKit WS: ${process.env.LIVEKIT_WS_URL}`);
});
