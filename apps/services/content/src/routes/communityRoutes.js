const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Get all communities
router.get('/', async (req, res) => {
    try {
        const communities = await prisma.community.findMany({
            orderBy: { createdAt: 'desc' }
        });
        res.json(communities);
    } catch (error) {
        console.error('Fetch Communities Error:', error);
        res.status(500).json({ error: 'Failed to fetch communities' });
    }
});

// Get single community
router.get('/:id', async (req, res) => {
    try {
        const community = await prisma.community.findUnique({
            where: { id: req.params.id }
        });
        if (!community) return res.status(404).json({ error: 'Community not found' });
        res.json(community);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch community' });
    }
});

module.exports = router;
