const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const spacesRoutes = require('./routes/spaces');

const app = express();
const PORT = 3015;

const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { error: 'Too many requests from this IP, please try again after 15 minutes' }
});

app.use(limiter);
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
