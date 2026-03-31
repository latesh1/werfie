const { AccessToken, RoomServiceClient } = require('livekit-server-sdk');

const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY || 'devkey';
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET || 'devsecret_must_be_at_least_32_chars_long_ok';
const LIVEKIT_HOST = process.env.LIVEKIT_HOST || 'http://localhost:7880';

// Mock Room Service for local development without LiveKit
class MockRoomService {
    async createRoom(opts) {
        console.log('🏗️ [MOCK LIVEKIT] Creating room:', opts.name);
        return { name: opts.name, sid: 'mock-sid-' + opts.name };
    }
    async deleteRoom(name) {
        console.log('🗑️ [MOCK LIVEKIT] Deleting room:', name);
        return {};
    }
    async listParticipants(name) {
        console.log('👥 [MOCK LIVEKIT] Listing participants for:', name);
        return [];
    }
    async mutePublishedTrack() { return {}; }
    async removeParticipant() { return {}; }
    async updateParticipant() { return {}; }
}

let roomService;
try {
    roomService = new RoomServiceClient(LIVEKIT_HOST, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
    console.log('📡 LiveKit RoomServiceClient Initialized at', LIVEKIT_HOST);
} catch (e) {
    console.warn('⚠️ Failed to initialize LiveKit RoomServiceClient. Using MOCK mode.', e.message);
    roomService = new MockRoomService();
}

/**
 * Generate a LiveKit access token for a participant
 */
async function generateToken(roomName, participantIdentity, participantName, role) {
    const isHost = role === 'host';
    const isSpeaker = role === 'speaker' || isHost;

    try {
        const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
            identity: participantIdentity,
            name: participantName,
            ttl: '4h',
        });

        at.addGrant({
            roomJoin: true,
            room: roomName,
            canPublish: isSpeaker,
            canSubscribe: true,
            canPublishData: true,
            roomCreate: isHost,
            roomAdmin: isHost,
            roomRecord: isHost,
            hidden: false,
        });

        return at.toJwt();
    } catch (e) {
        console.warn('⚠️ Token generation failed. Returning mock token.');
        return 'mock-token-' + Date.now();
    }
}

/**
 * Create a LiveKit room
 */
async function createRoom(roomName, options = {}) {
    try {
        const room = await roomService.createRoom({
            name: roomName,
            emptyTimeout: 300,
            maxParticipants: 1000,
            ...options,
        });
        return room;
    } catch (error) {
        console.warn('⚠️ CreateRoom failed. Falling back to MOCK success.', error.message);
        return { name: roomName, sid: 'mock-sid' };
    }
}

/**
 * End/Delete a LiveKit room
 */
async function deleteRoom(roomName) {
    try {
        await roomService.deleteRoom(roomName);
    } catch (error) {
        console.warn(`Could not delete LiveKit room ${roomName}:`, error.message);
    }
}

/**
 * Get participants in a LiveKit room
 */
async function getRoomParticipants(roomName) {
    try {
        const participants = await roomService.listParticipants(roomName);
        return participants || [];
    } catch (error) {
        return [];
    }
}

/**
 * Mute a participant's audio track
 */
async function muteParticipant(roomName, participantIdentity) {
    try {
        const participants = await roomService.listParticipants(roomName);
        const participant = participants.find(p => p.identity === participantIdentity);
        if (participant) {
            await roomService.mutePublishedTrack(roomName, participantIdentity, participant.tracks?.[0]?.sid, true);
        }
    } catch (error) {
        console.warn('Mute failed:', error.message);
    }
}

/**
 * Remove a participant from a LiveKit room
 */
async function removeParticipant(roomName, participantIdentity) {
    try {
        await roomService.removeParticipant(roomName, participantIdentity);
    } catch (error) {
        console.warn('Remove participant failed:', error.message);
    }
}

/**
 * Update participant permissions
 */
async function updateParticipantPermission(roomName, participantIdentity, canPublish) {
    try {
        await roomService.updateParticipant(roomName, participantIdentity, undefined, {
            canPublish,
            canSubscribe: true,
            canPublishData: true,
        });
    } catch (error) {
        console.warn('Update permissions failed:', error.message);
    }
}

module.exports = {
    generateToken,
    createRoom,
    deleteRoom,
    getRoomParticipants,
    muteParticipant,
    removeParticipant,
    updateParticipantPermission,
    roomService,
};
