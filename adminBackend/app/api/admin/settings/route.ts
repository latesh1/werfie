import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { seedSettings } from '@/lib/seed-settings';

const db = prisma as any;

export async function GET(req: NextRequest) {
    try {
        let settings = await db.systemSetting.findMany();
        
        // If no settings, seed them
        if (settings.length === 0) {
            await seedSettings();
            settings = await db.systemSetting.findMany();
        }

        // Format as a simple object for the frontend
        const settingsMap = settings.reduce((acc: any, s: any) => {
            let value: any = s.value;
            if (s.type === 'boolean') value = s.value === 'true';
            if (s.type === 'number') value = parseFloat(s.value);
            if (s.type === 'json') value = JSON.parse(s.value);
            acc[s.key] = value;
            return acc;
        }, {});

        return apiSuccess(settingsMap, 'Settings fetched successfully');
    } catch (error: any) {
        console.error('Fetch Settings Error:', error);
        return apiError('Failed to fetch settings', 500);
    }
}

export async function PATCH(req: NextRequest) {
    try {
        const body = await req.json(); // e.g. { maintenance_mode: true }
        
        for (const [key, value] of Object.entries(body)) {
            const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
            
            await db.systemSetting.upsert({
                where: { key },
                update: { value: stringValue },
                create: { 
                    key, 
                    value: stringValue, 
                    type: typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'number' : 'string' 
                }
            });

            // Log action
            await db.auditLog.create({
                data: {
                    adminId: 'admin-system',
                    action: 'UPDATE_SYSTEM_SETTING',
                    targetType: 'SystemSetting',
                    targetId: key,
                    details: JSON.stringify({ newValue: value })
                }
            });
        }

        return apiSuccess(null, 'Settings updated successfully');
    } catch (error: any) {
        console.error('Update Settings Error:', error);
        return apiError('Failed to update settings', 500);
    }
}
