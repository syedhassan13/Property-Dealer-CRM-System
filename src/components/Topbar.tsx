"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useSocket } from "./SocketProvider";

interface TopbarProps {
  onMenuClick: () => void;
}

interface Notification {
  _id: string;
  message: string;
  type: string;
  read: boolean;
  relatedLead?: string;
  createdAt: string;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const user = session?.user as { name?: string; role?: string; email?: string } | undefined;

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?limit=10");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    // Use interval as fallback
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    
    const handleNewNotification = () => {
      fetchNotifications();
    };

    socket.on("lead-created", handleNewNotification);
    socket.on("lead-assigned", handleNewNotification);

    return () => {
      socket.off("lead-created", handleNewNotification);
      socket.off("lead-assigned", handleNewNotification);
    };
  }, [socket, fetchNotifications]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAllRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error("Failed to mark notifications:", err);
    }
  };

  const getTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <header className="glass flex items-center justify-between px-4 md:px-6 py-3 sticky top-0 z-30">
      {/* Left: Menu + Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="md:hidden p-2 rounded-lg hover:bg-white/10"
          id="menu-toggle"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>
        <h1 className="text-lg font-semibold text-white hidden sm:block">
          Property Dealer CRM
        </h1>
      </div>

      {/* Right: Notifications + User */}
      <div className="flex items-center gap-3">
        {/* Notification Bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg hover:bg-white/10 transition-colors"
            id="notification-bell"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold text-white gradient-warning animate-pulse-glow">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 top-12 w-80 glass-card rounded-xl shadow-2xl overflow-hidden animate-fade-in z-50">
              <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="font-semibold text-white text-sm">Notifications</h3>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="text-xs font-medium" style={{ color: "var(--color-primary)" }}>
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center" style={{ color: "var(--color-text-muted)" }}>
                    <p className="text-2xl mb-2">🔔</p>
                    <p className="text-sm">No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <Link
                      key={notif._id}
                      href={notif.relatedLead ? `/dashboard/leads/${notif.relatedLead}` : "#"}
                      className="block p-3 hover:bg-white/5 transition-colors border-b"
                      style={{
                        borderColor: "rgba(51, 65, 85, 0.3)",
                        background: notif.read ? "transparent" : "rgba(59, 130, 246, 0.05)",
                      }}
                      onClick={() => setShowNotifications(false)}
                    >
                      <div className="flex gap-3">
                        <div className="flex-shrink-0 mt-0.5">
                          {notif.type === "lead_created" ? "🆕" :
                           notif.type === "lead_assigned" ? "📋" :
                           notif.type === "follow_up_due" ? "⏰" : "🔔"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-white truncate">{notif.message}</p>
                          <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
                            {getTimeAgo(notif.createdAt)}
                          </p>
                        </div>
                        {!notif.read && (
                          <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0" style={{ background: "var(--color-primary)" }} />
                        )}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Info */}
        <div className="flex items-center gap-3 pl-3 border-l" style={{ borderColor: "var(--color-border)" }}>
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center text-white text-sm font-bold">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-white leading-tight">{user?.name}</p>
            <p className="text-xs capitalize" style={{ color: "var(--color-text-muted)" }}>
              {user?.role}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
