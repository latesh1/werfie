const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const livekit = require('../lib/livekit');
const auth = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

// ─── GET /spaces ─── List all active/scheduled spaces
router.get('/', async (req, res) => {
    try {
        const { status = 'active', limit = 20, offset = 0 } = req.query;

        const where = {};
        if (status !== 'all') where.status = status;

        const spaces = await prisma.audioSpace.findMany({
            where,
            include: {
                host: { include: { profile: true } },
                participants: {
                    where: { leftAt: null },
                    include: {
                        user: { include: { profile: true } }
                    }
                },
                _count: { select: { participants: true } }
            },
            orderBy: { createdAt: 'desc' },
            take: parseInt(limit),
            skip: parseInt(offset),
        });

        res.json({ success: true, data: spaces });
    } catch (error) {
        console.error('List Spaces Error:', error);
        res.status(500).json({ error: 'Failed to fetch spaces' });
    }
});

// ─── GET /spaces/:id ─── Get single space
router.get('/:id', async (req, res) => {
    try {
        const space = await prisma.audioSpace.findUnique({
            where: { id: req.params.id },
            include: {
                host: { include: { profile: true } },
                participants: {
                    where: { leftAt: null },
                    include: {
                        user: { include: { profile: true } }
                    }
                },
            }
        });

        if (!space) return res.status(404).json({ error: 'Space not found' });

        // Get live participant count from LiveKit
        const liveParticipants = await livekit.getRoomParticipants(space.id);

        res.json({ 
            success: true, 
            data: { ...space, liveParticipantCount: liveParticipants.length }
        });
    } catch (error) {
        console.error('Get Space Error:', error);
        res.status(500).json({ error: 'Failed to fetch space' });
    }
});

// ─── POST /spaces ─── Create a new space
router.post('/', auth, async (req, res) => {
    try {
        const { title, description, isPrivate = false, scheduledAt, topics = [] } = req.body;

        if (!title?.trim()) {
            return res.status(400).json({ error: 'Title is required' });
        }

        const spaceId = uuidv4();

        // Create LiveKit room immediately so it's ready
        await livekit.createRoom(spaceId, {
            metadata: JSON.stringify({ title, hostId: req.user.userId })
        });

        const space = await prisma.audioSpace.create({
            data: {
                id: spaceId,
                title: title.trim(),
                description: description?.trim() || '',
                hostId: req.user.userId,
                isPrivate: Boolean(isPrivate),
                status: scheduledAt ? 'scheduled' : 'active',
                scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
                topics: topics,
                livekitRoomName: spaceId,
            },
            include: {
                host: { include: { profile: true } }
            }
        });

        // Auto-join host as participant
        await prisma.spaceParticipant.create({
            data: {
                spaceId: space.id,
                userId: req.user.userId,
                role: 'host',
                joinedAt: new Date()
            }
        });

        // Generate host token
        const hostName = space.host?.profile?.name || space.host?.email || 'Host';
        const token = await livekit.generateToken(
            spaceId,
            req.user.userId,
            hostName,
            'host'
        );

        res.status(201).json({ 
            success: true, 
            data: { ...space, token, livekitWsUrl: process.env.LIVEKIT_WS_URL } 
        });
    } catch (error) {
        console.error('Create Space Error:', error);
        res.status(500).json({ error: 'Failed to create space', details: error.message });
    }
});

// ─── POST /spaces/:id/join ─── Join a space (returns LiveKit token)
router.post('/:id/join', auth, async (req, res) => {
    try {
        const space = await prisma.audioSpace.findUnique({
            where: { id: req.params.id },
            include: { host: { include: { profile: true } } }
        });

        if (!space) return res.status(404).json({ error: 'Space not found' });
        if (space.status === 'ended') return res.status(410).json({ error: 'Space has ended' });

        // Check if blocked
        const blocked = await prisma.spaceBlock.findFirst({
            where: { spaceId: space.id, userId: req.user.userId }
        });
        if (blocked) return res.status(403).json({ error: 'You have been blocked from this space' });

        // Determine role
        let role = 'listener';
        if (space.hostId === req.user.userId) role = 'host';

        // Check if already a speaker
        const existingParticipant = await prisma.spaceParticipant.findFirst({
            where: { spaceId: space.id, userId: req.user.userId }
        });
        if (existingParticipant?.role === 'speaker') role = 'speaker';

        // Upsert participant record
        await prisma.spaceParticipant.upsert({
            where: {
                spaceId_userId: { spaceId: space.id, userId: req.user.userId }
            },
            create: {
                spaceId: space.id,
                userId: req.user.userId,
                role,
                joinedAt: new Date(),
                leftAt: null
            },
            update: {
                leftAt: null,
                joinedAt: new Date(),
                role
            }
        });

        // Get user profile for display name
        const userProfile = await prisma.profile.findUnique({
            where: { userId: req.user.userId }
        });
        const displayName = userProfile?.name || req.user.email || `User`;

        // Generate LiveKit token
        const token = await livekit.generateToken(
            space.livekitRoomName,
            req.user.userId,
            displayName,
            role
        );

        res.json({
            success: true,
            data: {
                token,
                role,
                livekitWsUrl: process.env.LIVEKIT_WS_URL,
                space: {
                    id: space.id,
                    title: space.title,
                    description: space.description,
                    hostId: space.hostId,
                    status: space.status,
                }
            }
        });
    } catch (error) {
        console.error('Join Space Error:', error);
        res.status(500).json({ error: 'Failed to join space', details: error.message });
    }
});

// ─── POST /spaces/:id/leave ─── Leave a space
router.post('/:id/leave', auth, async (req, res) => {
    try {
        await prisma.spaceParticipant.updateMany({
            where: { spaceId: req.params.id, userId: req.user.userId },
            data: { leftAt: new Date() }
        });

        res.json({ success: true, message: 'Left space' });
    } catch (error) {
        console.error('Leave Space Error:', error);
        res.status(500).json({ error: 'Failed to leave space' });
    }
});

// ─── POST /spaces/:id/end ─── End a space (host only)
router.post('/:id/end', auth, async (req, res) => {
    try {
        const space = await prisma.audioSpace.findUnique({ where: { id: req.params.id } });

        if (!space) return res.status(404).json({ error: 'Space not found' });
        if (space.hostId !== req.user.userId) return res.status(403).json({ error: 'Only host can end space' });

        // Update DB
        await prisma.audioSpace.update({
            where: { id: req.params.id },
            data: { status: 'ended', endedAt: new Date() }
        });

        // Mark all participants as left
        await prisma.spaceParticipant.updateMany({
            where: { spaceId: req.params.id, leftAt: null },
            data: { leftAt: new Date() }
        });

        // Delete LiveKit room
        await livekit.deleteRoom(space.livekitRoomName);

        res.json({ success: true, message: 'Space ended' });
    } catch (error) {
        console.error('End Space Error:', error);
        res.status(500).json({ error: 'Failed to end space' });
    }
});

// ─── POST /spaces/:id/promote ─── Promote listener to speaker
router.post('/:id/promote', auth, async (req, res) => {
    try {
        const { userId } = req.body;
        const space = await prisma.audioSpace.findUnique({ where: { id: req.params.id } });

        if (!space) return res.status(404).json({ error: 'Space not found' });
        if (space.hostId !== req.user.userId) return res.status(403).json({ error: 'Only host can promote' });

        await prisma.spaceParticipant.updateMany({
            where: { spaceId: space.id, userId },
            data: { role: 'speaker' }
        });

        // Update LiveKit permissions
        await livekit.updateParticipantPermission(space.livekitRoomName, userId, true);

        res.json({ success: true, message: 'User promoted to speaker' });
    } catch (error) {
        console.error('Promote Error:', error);
        res.status(500).json({ error: 'Failed to promote user' });
    }
});

// ─── POST /spaces/:id/demote ─── Demote speaker to listener
router.post('/:id/demote', auth, async (req, res) => {
    try {
        const { userId } = req.body;
        const space = await prisma.audioSpace.findUnique({ where: { id: req.params.id } });

        if (!space) return res.status(404).json({ error: 'Space not found' });
        if (space.hostId !== req.user.userId) return res.status(403).json({ error: 'Only host can demote' });

        await prisma.spaceParticipant.updateMany({
            where: { spaceId: space.id, userId },
            data: { role: 'listener' }
        });

        // Revoke LiveKit publish permission
        await livekit.updateParticipantPermission(space.livekitRoomName, userId, false);

        res.json({ success: true, message: 'User demoted to listener' });
    } catch (error) {
        console.error('Demote Error:', error);
        res.status(500).json({ error: 'Failed to demote user' });
    }
});

// ─── POST /spaces/:id/kick ─── Kick a participant
router.post('/:id/kick', auth, async (req, res) => {
    try {
        const { userId } = req.body;
        const space = await prisma.audioSpace.findUnique({ where: { id: req.params.id } });

        if (!space) return res.status(404).json({ error: 'Space not found' });
        if (space.hostId !== req.user.userId) return res.status(403).json({ error: 'Only host can kick' });

        // Remove from LiveKit room
        await livekit.removeParticipant(space.livekitRoomName, userId);

        // Mark as left
        await prisma.spaceParticipant.updateMany({
            where: { spaceId: space.id, userId },
            data: { leftAt: new Date() }
        });

        res.json({ success: true, message: 'User removed from space' });
    } catch (error) {
        console.error('Kick Error:', error);
        res.status(500).json({ error: 'Failed to kick user' });
    }
});

// ─── POST /spaces/:id/block ─── Block user from rejoining
router.post('/:id/block', auth, async (req, res) => {
    try {
        const { userId } = req.body;
        const space = await prisma.audioSpace.findUnique({ where: { id: req.params.id } });

        if (!space) return res.status(404).json({ error: 'Space not found' });
        if (space.hostId !== req.user.userId) return res.status(403).json({ error: 'Only host can block' });

        await prisma.spaceBlock.upsert({
            where: { spaceId_userId: { spaceId: space.id, userId } },
            create: { spaceId: space.id, userId },
            update: {}
        });

        // Also kick them
        await livekit.removeParticipant(space.livekitRoomName, userId);

        res.json({ success: true, message: 'User blocked from space' });
    } catch (error) {
        console.error('Block Error:', error);
        res.status(500).json({ error: 'Failed to block user' });
    }
});

// ─── POST /spaces/:id/raise-hand ─── Request to speak
router.post('/:id/raise-hand', auth, async (req, res) => {
    try {
        await prisma.spaceHandRaise.upsert({
            where: { spaceId_userId: { spaceId: req.params.id, userId: req.user.userId } },
            create: { spaceId: req.params.id, userId: req.user.userId },
            update: { raisedAt: new Date() }
        });

        res.json({ success: true, message: 'Hand raised' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to raise hand' });
    }
});

// ─── DELETE /spaces/:id/raise-hand ─── Lower hand
router.delete('/:id/raise-hand', auth, async (req, res) => {
    try {
        await prisma.spaceHandRaise.deleteMany({
            where: { spaceId: req.params.id, userId: req.user.userId }
        });
        res.json({ success: true, message: 'Hand lowered' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to lower hand' });
    }
});

// ─── GET /spaces/:id/raised-hands ─── Get hand raise queue (host only)
router.get('/:id/raised-hands', auth, async (req, res) => {
    try {
        const hands = await prisma.spaceHandRaise.findMany({
            where: { spaceId: req.params.id },
            include: { user: { include: { profile: true } } },
            orderBy: { raisedAt: 'asc' }
        });
        res.json({ success: true, data: hands });
    } catch (error) {
        res.status(500).json({ error: 'Failed to get raised hands' });
    }
});

// ─── Admin: DELETE /spaces/:id ─── Force-end space (admin only)
router.delete('/:id', auth, async (req, res) => {
    try {
        console.log(`[Admin Space Control] User ${req.user.userId} attempting to end space ${req.params.id}. Role: ${req.user.role}`);
        if (req.user.role !== 'admin' && req.user.type !== 'admin') {
            return res.status(403).json({ error: 'Permission denied. Admin only.' });
        }

        const space = await prisma.audioSpace.findUnique({ where: { id: req.params.id } });
        if (!space) return res.status(404).json({ error: 'Space not found' });

        await prisma.audioSpace.update({
            where: { id: req.params.id },
            data: { status: 'ended', endedAt: new Date() }
        });

        await livekit.deleteRoom(space.livekitRoomName);

        res.json({ success: true, message: 'Space force-ended' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to end space' });
    }
});

module.exports = router;
