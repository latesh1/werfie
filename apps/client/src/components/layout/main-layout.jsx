import { Outlet, useLocation } from "react-router-dom"
import { Sidebar } from "./sidebar"
import { RightSidebar } from "./right-sidebar"
import CrisisBanner from "../crisis/CrisisBanner"

export default function MainLayout() {
    // Get current route to determine layout configuration
    const location = useLocation()

    /**
     * Determines if right sidebar should be hidden
     * Hidden on: /chat, /werfie-ai (full-width pages)
     * Visible on: all other routes
     */
    const hideRightSidebar = location.pathname === "/chat" ||
                             location.pathname === "/chat/settings" || 
                             location.pathname === "/werfie-ai" || 
                             location.pathname === "/settings/institutional" || 
                             location.pathname === "/announcements" || 
                             location.pathname === "/enterprise" ||
                             location.pathname === "/crisis-command" ||
                             location.pathname === "/soapbox" ||
                             location.pathname.startsWith("/soapbox/") ||
                             location.pathname === "/debate" ||
                             location.pathname.startsWith("/debate/")

    // Special case for Spaces: wide layout even if right sidebar exists
    const isSpacesPage = location.pathname === "/spaces";

    return (
        // Outer container: centers content and applies theme colors
        <div className="flex flex-col min-h-screen bg-background text-foreground selection:bg-primary/30">
            <CrisisBanner />
            {/* Increased parent max-width to allow wider center column */}
            <div className={`w-full ${isSpacesPage ? 'max-w-[1600px]' : 'max-w-[1300px]'} flex items-start mx-auto transition-all duration-500`}>
                {/* Left column: Navigation sidebar */}
                <Sidebar />

                {/* Center column: Main content area with dynamic width */}
                {/* Increased max-width for Spaces page to fulfill 80% relative width request */}
                <main className={`flex-1 ${hideRightSidebar ? 'max-w-full' : isSpacesPage ? 'max-w-[1000px]' : 'max-w-[600px]'} min-h-screen border-r border-l border-border/50`}>
                    {/* React Router outlet - renders current route's component */}
                    <Outlet />
                </main>

                {/* Right column: Trending/suggestions sidebar */}
                {!hideRightSidebar && <RightSidebar />}
            </div>
        </div>
    )
}
