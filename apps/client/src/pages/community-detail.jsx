import { useParams, useNavigate } from "react-router-dom"
import { ArrowLeft, MoreHorizontal, Search, Share, Users } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useState, useEffect } from "react"
import { communityService } from "@/services/api"
import { toast } from "sonner"

export default function CommunityDetail() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [community, setCommunity] = useState(null)
    const [loading, setLoading] = useState(true)
    const [joining, setJoining] = useState(false)
    const [isJoined, setIsJoined] = useState(false)

    useEffect(() => {
        const fetchCommunity = async () => {
            try {
                const data = await communityService.getCommunity(id)
                setCommunity(data)
                setIsJoined(data.isJoined || false)
            } catch (error) {
                console.error("Failed to load community", error)
                toast.error("Failed to load community")
            } finally {
                setLoading(false)
            }
        }
        fetchCommunity()
    }, [id])

    const handleJoinLeave = async () => {
        if (!community) return
        setJoining(true)
        try {
            if (isJoined) {
                const result = await communityService.leaveCommunity(id)
                setIsJoined(false)
                setCommunity(c => ({ ...c, membersCount: result.membersCount ?? Math.max(0, (c.membersCount || 1) - 1) }))
                toast.success(`Left ${community.name}`)
            } else {
                const result = await communityService.joinCommunity(id)
                setIsJoined(true)
                setCommunity(c => ({ ...c, membersCount: result.membersCount ?? ((c.membersCount || 0) + 1) }))
                toast.success(`Joined ${community.name}!`)
            }
        } catch (error) {
            toast.error("Failed to update membership")
        } finally {
            setJoining(false)
        }
    }

    if (loading) {
        return (
            <div className="p-8 text-center text-muted-foreground animate-pulse">
                Loading community...
            </div>
        )
    }

    if (!community) {
        return <div className="p-8 text-center text-muted-foreground">Community not found.</div>
    }

    const membersCount = typeof community.membersCount === 'number'
        ? community.membersCount
        : parseInt(community.membersCount) || 0

    return (
        <div>
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 flex items-center gap-4 px-4 py-2 bg-background/80 backdrop-blur-md border-b border-border/50">
                <div onClick={() => navigate(-1)} className="cursor-pointer hover:bg-muted/50 p-2 rounded-full transition">
                    <ArrowLeft className="w-5 h-5" />
                </div>
                <div>
                    <h1 className="text-[20px] font-bold leading-5">{community.name}</h1>
                    <span className="text-[13px] text-muted-foreground">{membersCount.toLocaleString()} members</span>
                </div>
                <div className="ml-auto flex gap-2 text-foreground/70">
                    <Search className="w-5 h-5 cursor-pointer hover:text-foreground transition" />
                    <MoreHorizontal className="w-5 h-5 cursor-pointer hover:text-foreground transition" />
                </div>
            </div>

            {/* Banner */}
            <div className="h-[200px] bg-gradient-to-br from-zinc-800 to-zinc-900 w-full relative">
                {community.banner && (
                    <img src={community.banner} className="w-full h-full object-cover" alt="banner" />
                )}
            </div>

            {/* Avatar & Actions */}
            <div className="px-4 relative mb-4">
                <div className="flex justify-between items-end -mt-10 mb-3">
                    <Avatar className="w-[80px] h-[80px] border-4 border-background rounded-2xl">
                        <AvatarImage src={community.avatar} />
                        <AvatarFallback className="text-2xl font-bold rounded-2xl bg-zinc-700">
                            {community.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex gap-2 pb-1">
                        <div className="p-2 border border-border/50 rounded-full hover:bg-muted/50 cursor-pointer transition">
                            <Share className="w-5 h-5" />
                        </div>
                        <Button
                            variant={isJoined ? "outline" : "secondary"}
                            className="rounded-full font-bold w-[100px]"
                            onClick={handleJoinLeave}
                            disabled={joining}
                        >
                            {joining ? "..." : isJoined ? "Joined" : "Join"}
                        </Button>
                    </div>
                </div>
                <h1 className="text-[22px] font-bold leading-6 mb-1">{community.name}</h1>
                <p className="text-[15px] text-muted-foreground mb-3">{community.description}</p>
                <div className="flex gap-4 text-[14px]">
                    <span className="flex items-center gap-1">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span className="font-bold text-foreground">{membersCount.toLocaleString()}</span>
                        <span className="text-muted-foreground">Members</span>
                    </span>
                </div>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="about" className="w-full">
                <TabsList className="w-full h-auto bg-transparent border-b border-border/50 p-0 overflow-x-auto justify-start no-scrollbar">
                    {["Posts", "About", "Members", "Rules"].map(tab => (
                        <TabsTrigger
                            key={tab}
                            value={tab.toLowerCase()}
                            className="flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent py-4 text-[15px] hover:bg-muted/50 transition font-bold text-muted-foreground data-[state=active]:text-foreground"
                        >
                            {tab}
                        </TabsTrigger>
                    ))}
                </TabsList>

                <TabsContent value="posts" className="mt-0">
                    <div className="p-8 text-center text-muted-foreground">
                        No posts yet. Be the first to post!
                    </div>
                </TabsContent>

                <TabsContent value="about" className="mt-0 p-4">
                    <div className="space-y-6">
                        <section>
                            <h3 className="font-bold text-lg mb-2">About</h3>
                            <p className="text-muted-foreground leading-relaxed">{community.description}</p>
                        </section>
                        <section>
                            <h3 className="font-bold text-lg mb-2">Created</h3>
                            <p className="text-muted-foreground">
                                {new Date(community.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                            </p>
                        </section>
                    </div>
                </TabsContent>

                <TabsContent value="members" className="mt-0 p-4">
                    <div className="text-center text-muted-foreground py-8 flex flex-col items-center gap-2">
                        <Users className="w-10 h-10 opacity-30" />
                        <p>{membersCount.toLocaleString()} member{membersCount !== 1 ? 's' : ''}</p>
                        {!isJoined && (
                            <Button variant="secondary" className="rounded-full mt-2" onClick={handleJoinLeave}>
                                Join to see members
                            </Button>
                        )}
                    </div>
                </TabsContent>

                <TabsContent value="rules" className="mt-0 p-4">
                    <div className="text-center text-muted-foreground py-8">
                        No specific rules listed.
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    )
}
