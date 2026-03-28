import { prisma } from './prisma';

export async function seedSettings() {
    const settings = [
        { key: 'maintenance_mode', value: 'false', type: 'boolean' },
        { key: 'registration_enabled', value: 'true', type: 'boolean' },
        { key: 'max_post_length', value: '280', type: 'number' },
        { key: 'allowed_media_types', value: JSON.stringify(['image/jpeg', 'image/png', 'image/webp', 'video/mp4']), type: 'json' },
        { key: 'system_announcement', value: 'Welcome to Werfie Admin!', type: 'string' }
    ];

    const db = prisma as any;
    for (const setting of settings) {
        await db.systemSetting.upsert({
            where: { key: setting.key },
            update: {},
            create: setting
        });
    }
    console.log('✅ System settings seeded');
}
