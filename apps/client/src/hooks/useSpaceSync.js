import { useEffect, useCallback } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { DataPacket_Kind } from 'livekit-client';
import { toast } from 'sonner';

export const useSpaceSync = (spaceId) => {
    const room = useRoomContext();

    const broadcastEvent = useCallback((type, data) => {
        if (!room) return;
        const payload = JSON.stringify({ type, ...data });
        const encoder = new TextEncoder();
        room.localParticipant.publishData(encoder.encode(payload), DataPacket_Kind.RELIABLE);
    }, [room]);

    useEffect(() => {
        if (!room) return;

        const handleData = (payload, participant) => {
            const decoder = new TextDecoder();
            const data = JSON.parse(decoder.decode(payload));

            switch (data.type) {
                case 'REACTION':
                    // Handle reaction (e.g. show floating emoji)
                    console.log(`Reaction ${data.emoji} from ${participant?.identity}`);
                    break;
                case 'HAND_RAISE':
                    toast(`${participant?.name || 'A user'} raised their hand!`, {
                        description: 'They want to speak in this space.',
                    });
                    break;
                default:
                    break;
            }
        };

        room.on('dataReceived', handleData);
        return () => {
            room.off('dataReceived', handleData);
        };
    }, [room]);

    return { broadcastEvent };
};
