const { AccessToken, RoomServiceClient, ParticipantPermission } = require('livekit-server-sdk');

const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY || 'devkey';
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET || 'devsecret_must_be_at_least_32_chars_long_ok';
const LIVEKIT_HOST = process.env.LIVEKIT_HOST || 'http://localhost:7880';

const roomService = new RoomServiceClient(LIVEKIT_HOST, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);

/**
 * Generate a LiveKit access token for a participant
 * @param {string} roomName - the LiveKit room name (space ID)
 * @param {string} participantIdentity - unique user identifier
 * @param {string} participantName - display name
 * @param {string} role - 'host' | 'speaker' | 'listener'
 */
async function generateToken(roomName, participantIdentity, participantName, role) {
    const isHost = role === 'host';
    const isSpeaker = role === 'speaker' || isHost;

    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
        identity: participantIdentity,
        name: participantName,
        ttl: '4h',
    });

    at.addGrant({
        roomJoin: true,
        room: roomName,
        canPublish: isSpeaker,           // Only host/speakers can send audio
        canSubscribe: true,              // All can listen
        canPublishData: true,            // For text chat / data messages
        roomCreate: isHost,             // Host can create rooms
        roomAdmin: isHost,              // Host gets admin rights
        roomRecord: isHost,             // Host can record
        hidden: false,
    });

    return at.toJwt();
}

/**
 * Create a LiveKit room
 * @param {string} roomName - Room name (spaceId)
 * @param {object} options
 */
async function createRoom(roomName, options = {}) {
    try {
        const room = await roomService.createRoom({
            name: roomName,
            emptyTimeout: 300,      // 5 min auto-close if empty
            maxParticipants: 1000,
            ...options,
        });
        return room;
    } catch (error) {
        // Room may already exist
        if (error.message?.includes('already exists')) {
            return { name: roomName };
        }
        throw error;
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
        return participants;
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
