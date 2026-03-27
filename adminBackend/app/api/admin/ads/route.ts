import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function GET(req: NextRequest) {
    try {
        const campaigns = await prisma.campaign.findMany({
            include: {
                adAccount: {
                    include: {
                        business: {
                            include: {
                                user: {
                                    include: { profile: true }
                                }
                            }
                        }
                    }
                },
                ads: true
            },
            orderBy: { createdAt: 'desc' }
        });
        return apiSuccess(campaigns, 'Campaigns fetched successfully');
    } catch (error) {
        console.error('Error fetching admin campaigns:', error);
        return apiError('Failed to fetch campaigns', 500);
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { 
            name, 
            dailyBudget, 
            type = 'awareness',
            adType,
            primaryText,
            headline,
            mediaUrl,
            ctaType,
            destinationUrl
        } = body;

        // Find or create a default ad account if none exists
        let adAccount = await prisma.adAccount.findFirst();
        if (!adAccount) {
            const user = await prisma.user.findFirst();
            if (!user) return apiError('No users found to associate ad account', 400);
            
            const business = await prisma.businessProfile.create({
                data: {
                    userId: user.id,
                    companyName: 'Platform Ads',
                    status: 'approved'
                }
            });
            
            adAccount = await prisma.adAccount.create({
                data: {
                    businessId: business.id,
                    status: 'active'
                }
            });
        }

        // Create Campaign and Ad in a transaction
        const result = await prisma.$transaction(async (tx) => {
            const campaign = await tx.campaign.create({
                data: {
                    adAccountId: adAccount.id,
                    name,
                    dailyBudget: parseFloat(dailyBudget),
                    type,
                    status: 'active',
                    startTime: new Date(),
                    ads: {
                        create: {
                            name: `${name} - Creative`,
                            adType,
                            primaryText,
                            headline,
                            mediaUrl,
                            ctaType,
                            destinationUrl,
                            status: 'active'
                        }
                    }
                },
                include: { ads: true }
            });
            return campaign;
        });

        // Broadcast change
        try {
            fetch('http://127.0.0.1:3013/api/internal/emit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    event: 'ad_update',
                    data: { campaignId: result.id, status: 'active' },
                    room: null
                })
            }).catch(e => console.error('Failed to emit ad creation:', e.message));
        } catch (e) {}

        return apiSuccess(result, 'Ad created successfully');
    } catch (error) {
        console.error('Error creating ad:', error);
        return apiError('Failed to create ad', 500);
    }
}

export async function PATCH(req: NextRequest) {
    try {
        const { id, status } = await req.json();
        const campaign = await prisma.campaign.update({
            where: { id },
            data: { status }
        });

        // Broadcast change
        try {
            fetch('http://127.0.0.1:3013/api/internal/emit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    event: 'ad_update',
                    data: { campaignId: id, status },
                    room: null
                })
            }).catch(e => console.error('Failed to emit ad update:', e.message));
        } catch (e) {}

        return apiSuccess(campaign, 'Campaign updated successfully');
    } catch (error) {
        return apiError('Failed to update campaign', 500);
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');
        if (!id) return apiError('Missing campaign ID', 400);

        await prisma.campaign.delete({
            where: { id }
        });

        // Broadcast change
        try {
            fetch('http://127.0.0.1:3013/api/internal/emit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    event: 'ad_update',
                    data: { campaignId: id, status: 'deleted' },
                    room: null
                })
            }).catch(e => console.error('Failed to emit ad deletion:', e.message));
        } catch (e) {}

        return apiSuccess(null, 'Campaign deleted successfully');
    } catch (error) {
        console.error('Error deleting campaign:', error);
        return apiError('Failed to delete campaign', 500);
    }
}
