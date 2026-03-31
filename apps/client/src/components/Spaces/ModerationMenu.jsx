import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Shield, MicOff, UserMinus, Crown, MoreHorizontal } from 'lucide-react';

const ModerationMenu = ({ children, onAction, participant, currentRole }) => {
    const role = participant.metadata || 'listener';

    return (
        <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
                {children}
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
                <DropdownMenu.Content 
                    className="min-w-[200px] bg-[#1c1c1e] border border-white/10 rounded-2xl p-2 shadow-2xl z-[100] animate-in fade-in zoom-in duration-200"
                    sideOffset={5}
                >
                    <div className="px-3 py-2 border-b border-white/5 mb-1">
                        <p className="text-xs font-black text-gray-500 uppercase tracking-widest">Management</p>
                        <p className="text-sm font-bold text-white truncate">{participant.name}</p>
                    </div>

                    {role === 'listener' ? (
                        <DropdownMenu.Item 
                            onClick={() => onAction('promote')}
                            className="flex items-center gap-3 px-3 py-2.5 text-sm text-purple-400 hover:bg-purple-500/10 rounded-xl cursor-pointer outline-none font-bold"
                        >
                            <Crown className="w-4 h-4" />
                            Invite to Speak
                        </DropdownMenu.Item>
                    ) : (
                        <DropdownMenu.Item 
                            onClick={() => onAction('demote')}
                            className="flex items-center gap-3 px-3 py-2.5 text-sm text-yellow-400 hover:bg-yellow-500/10 rounded-xl cursor-pointer outline-none font-bold"
                        >
                            <MicOff className="w-4 h-4" />
                            Move to Listeners
                        </DropdownMenu.Item>
                    )}

                    <DropdownMenu.Separator className="h-px bg-white/5 my-1" />

                    <DropdownMenu.Item 
                        onClick={() => onAction('kick')}
                        className="flex items-center gap-3 px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10 rounded-xl cursor-pointer outline-none font-bold"
                    >
                        <UserMinus className="w-4 h-4" />
                        Remove from Space
                    </DropdownMenu.Item>
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
};

export default ModerationMenu;
