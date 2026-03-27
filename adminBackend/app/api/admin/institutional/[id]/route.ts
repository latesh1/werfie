import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { status, adminNotes, badgeType } = await request.json();

        if (!['approved', 'rejected', 'under_review', 'pending'].includes(status)) {
            return apiError('Invalid status', 400);
        }

        const profile = await prisma.institutionalProfile.update({
            where: { id },
            data: {
                status,
                adminNotes,
                badgeType,
                isVerified: status === 'approved'
            }
        });

        // Sync to Profile and User
        if (status === 'approved') {
            const existingLeader = await prisma.worldLeader.findFirst({
                where: { institutionId: profile.id }
            });
            const leaderData = {
                leaderName: profile.repFullName || profile.institutionName,
                title: profile.repJobTitle || profile.institutionType,
                profileImage: profile.logoUrl || null,
                country: profile.country || 'Unknown',
                region: profile.state || 'Global'
            };
            const leaderPromise = existingLeader
                ? prisma.worldLeader.update({
                      where: { id: existingLeader.id },
                      data: { ...leaderData, verifiedStatus: true }
                  })
                : prisma.worldLeader.create({
                      data: {
                          ...leaderData,
                          institutionId: profile.id,
                          priorityRank: 5,
                          autoPushEnabled: false,
                          verifiedStatus: true
                      }
                  });

            await Promise.all([
                prisma.profile.update({
                    where: { userId: profile.userId },
                    data: { verified: true }
                }),
                prisma.user.update({
                    where: { id: profile.userId },
                    data: { institutionType: profile.institutionType }
                }),
                leaderPromise
            ]);
        } else if (status === 'rejected' || status === 'under_review') {
            await Promise.all([
                prisma.profile.update({
                    where: { userId: profile.userId },
                    data: { verified: false }
                }),
                prisma.worldLeader.updateMany({
                    where: { institutionId: profile.id },
                    data: { verifiedStatus: false }
                })
            ]);
        }

        return apiSuccess(profile, 'Institutional profile updated successfully');
    } catch (error: any) {
        console.error('[Institutional Review] Error:', error);
        return apiError('Internal server error', 500, { details: error.message });
    }
}
