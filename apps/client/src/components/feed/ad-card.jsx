import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export function AdCard({ ad }) {
    if (!ad) return null;

    return (
        <Card className="overflow-hidden border-none rounded-none hover:bg-muted/30 transition-colors cursor-pointer group">
            <CardContent className="p-4 flex gap-4">
                <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">Promoted</span>
                        <Badge variant="outline" className="text-[10px] uppercase py-0 px-1 border-muted-foreground/30 text-muted-foreground">Ad</Badge>
                    </div>
                    <p className="text-[15px]">{ad.content}</p>
                    {ad.image && (
                        <div className="mt-2 rounded-2xl overflow-hidden border border-border">
                            <img src={ad.image} alt="Ad content" className="w-full h-auto object-cover max-h-[400px]" />
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
