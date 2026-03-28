
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ArrowUp, ArrowDown } from 'lucide-react';

export function StatCard({ title, value, icon: Icon, trend, trendValue, className, color = "blue" }) {
    const isUp = trend === 'up';

    return (
        <Card className={cn("glass-card border-white/10 shadow-lg overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:-translate-y-1 hover:shadow-2xl relative group", className)}>
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <CardContent className="p-6 relative z-10">
                <div className="flex items-start justify-between">
                    <div className="space-y-1">
                        <p className="text-sm tracking-wide text-muted-foreground transition-colors group-hover:text-foreground/80">{title}</p>
                        <h3 className="text-3xl font-bold tracking-tight text-foreground">{value}</h3>
                    </div>

                    <div className={cn(
                        "h-12 w-12 rounded-2xl flex items-center justify-center shadow-inner transition-transform duration-500 group-hover:rotate-12",
                         // Dynamic icon colors
                         color === "blue" && "bg-blue-500/20 text-blue-400 border border-blue-500/20",
                         color === "purple" && "bg-purple-500/20 text-purple-400 border border-purple-500/20",
                         color === "green" && "bg-green-500/20 text-green-400 border border-green-500/20",
                         color === "orange" && "bg-orange-500/20 text-orange-400 border border-orange-500/20",
                         color === "red" && "bg-red-500/20 text-red-400 border border-red-500/20",
                         !color && "bg-primary/20 text-primary border border-primary/20"
                    )}>
                        <Icon className="h-6 w-6" />
                    </div>
                </div>

                <div className="mt-6 flex items-center gap-3">
                    <div className={cn(
                        "flex items-center text-xs font-bold px-2.5 py-1 rounded-full border",
                        isUp
                            ? "bg-green-500/10 text-green-400 border-green-500/20"
                            : "bg-red-500/10 text-red-400 border-red-500/20"
                    )}>
                        {isUp ? <ArrowUp className="h-3 w-3 mr-1" /> : <ArrowDown className="h-3 w-3 mr-1" />}
                        {trendValue}
                    </div>
                    <span className="text-xs font-medium text-muted-foreground/60 transition-colors group-hover:text-muted-foreground/80">vs last month</span>
                </div>
            </CardContent>
        </Card>
    );
}
