"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

interface Analytics {
  totalLeads: number;
  leadsToday: number;
  totalAgents: number;
  overdueCount: number;
  unassignedCount: number;
  statusDistribution: { _id: string; count: number }[];
  priorityDistribution: { _id: string; count: number }[];
  sourceDistribution: { _id: string; count: number }[];
  agentPerformance: {
    agentName: string;
    agentEmail: string;
    totalLeads: number;
    closedLeads: number;
    highPriority: number;
    conversionRate: number;
  }[];
  recentLeads: {
    _id: string;
    name: string;
    priority: string;
    status: string;
    budget: number;
    createdAt: string;
    assignedTo?: { name: string };
  }[];
  recentActivities: {
    _id: string;
    userName: string;
    action: string;
    details: string;
    timestamp: string;
  }[];
}

interface StaleLead {
  _id: string;
  name: string;
  status: string;
  priority: string;
  followUpDate?: string;
  assignedTo?: { name: string };
}

interface StaleData {
  overdueLeads: StaleLead[];
  staleLeads: StaleLead[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function StatsCard({ title, value, icon, gradient, subtitle }: any) {
  return (
    <div className="glass-card p-5 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>
            {title}
          </p>
          <p className="text-3xl font-bold text-white mt-2 animate-count-up">{value}</p>
          {subtitle && (
            <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>{subtitle}</p>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${gradient}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function StatusBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3 mb-3">
      <span className="text-sm w-24 truncate" style={{ color: "var(--color-text-muted)" }}>{label}</span>
      <div className="flex-1 h-2 rounded-full" style={{ background: "rgba(51,65,85,0.5)" }}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-sm font-semibold text-white w-8 text-right">{count}</span>
    </div>
  );
}

const statusColors: Record<string, string> = {
  New: "#3b82f6",
  Contacted: "#8b5cf6",
  Qualified: "#06b6d4",
  "In Progress": "#f59e0b",
  Negotiation: "#ec4899",
  Closed: "#22c55e",
  Lost: "#6b7280",
};

const priorityColors: Record<string, string> = {
  High: "#ef4444",
  Medium: "#f59e0b",
  Low: "#22c55e",
};

export default function DashboardPage() {
  const { data: session } = useSession();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [staleData, setStaleData] = useState<StaleData | null>(null);
  const [agentLeads, setAgentLeads] = useState<StaleLead[]>([]);
  const [loading, setLoading] = useState(true);

  const user = session?.user as { role?: string; name?: string } | undefined;
  const isAdmin = user?.role === "admin";

  const fetchData = useCallback(async () => {
    try {
      if (isAdmin) {
        const [analyticsRes, staleRes] = await Promise.all([
          fetch("/api/analytics"),
          fetch("/api/leads/stale"),
        ]);
        if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
        if (staleRes.ok) setStaleData(await staleRes.json());
      } else {
        // Agent dashboard
        const [leadsRes, staleRes] = await Promise.all([
          fetch("/api/leads?limit=50"),
          fetch("/api/leads/stale"),
        ]);
        if (leadsRes.ok) {
          const data = await leadsRes.json();
          setAgentLeads(data.leads);
        }
        if (staleRes.ok) setStaleData(await staleRes.json());
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchData();
    // Poll for real-time updates every 20 seconds
    const interval = setInterval(fetchData, 20000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner" />
      </div>
    );
  }

  // ─── ADMIN DASHBOARD ───
  if (isAdmin && analytics) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
            <p style={{ color: "var(--color-text-muted)" }} className="text-sm mt-1">
              Welcome back, {user?.name}. Here&apos;s your overview.
            </p>
          </div>
          <Link href="/dashboard/leads/new" className="btn btn-primary">
            ➕ New Lead
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard title="Total Leads" value={analytics.totalLeads} icon="👥" gradient="gradient-primary" subtitle={`${analytics.leadsToday} today`} />
          <StatsCard title="Active Agents" value={analytics.totalAgents} icon="🧑‍💼" gradient="gradient-info" />
          <StatsCard title="Unassigned" value={analytics.unassignedCount} icon="📋" gradient="gradient-warning" />
          <StatsCard title="Overdue Follow-ups" value={analytics.overdueCount} icon="⏰" gradient="gradient-warning" subtitle="Need attention" />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Status Distribution */}
          <div className="glass-card p-5">
            <h3 className="text-base font-semibold text-white mb-4">Lead Status Distribution</h3>
            {analytics.statusDistribution.map((item) => (
              <StatusBar
                key={item._id}
                label={item._id}
                count={item.count}
                total={analytics.totalLeads}
                color={statusColors[item._id] || "#6b7280"}
              />
            ))}
            {analytics.statusDistribution.length === 0 && (
              <p className="text-sm text-center py-4" style={{ color: "var(--color-text-muted)" }}>No data yet</p>
            )}
          </div>

          {/* Priority Distribution */}
          <div className="glass-card p-5">
            <h3 className="text-base font-semibold text-white mb-4">Priority Distribution</h3>
            {analytics.priorityDistribution.map((item) => (
              <StatusBar
                key={item._id}
                label={item._id}
                count={item.count}
                total={analytics.totalLeads}
                color={priorityColors[item._id] || "#6b7280"}
              />
            ))}
            <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--color-border)" }}>
              <h4 className="text-sm font-semibold text-white mb-3">Lead Sources</h4>
              {analytics.sourceDistribution.map((item) => (
                <StatusBar
                  key={item._id}
                  label={item._id}
                  count={item.count}
                  total={analytics.totalLeads}
                  color="#3b82f6"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Agent Performance */}
        {analytics.agentPerformance.length > 0 && (
          <div className="glass-card p-5">
            <h3 className="text-base font-semibold text-white mb-4">Agent Performance</h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Total Leads</th>
                    <th>Closed</th>
                    <th>High Priority</th>
                    <th>Conversion Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.agentPerformance.map((agent, idx) => (
                    <tr key={idx}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg gradient-info flex items-center justify-center text-white text-xs font-bold">
                            {agent.agentName.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-white">{agent.agentName}</p>
                            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{agent.agentEmail}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-white font-medium">{agent.totalLeads}</td>
                      <td className="font-medium" style={{ color: "#86efac" }}>{agent.closedLeads}</td>
                      <td>
                        <span className="badge badge-high">{agent.highPriority}</span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full max-w-[80px]" style={{ background: "rgba(51,65,85,0.5)" }}>
                            <div className="h-full rounded-full" style={{ width: `${Math.min(agent.conversionRate, 100)}%`, background: "#22c55e" }} />
                          </div>
                          <span className="text-sm text-white">{agent.conversionRate.toFixed(0)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Bottom Row: Recent Leads + Activity Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recent Leads */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white">Recent Leads</h3>
              <Link href="/dashboard/leads" className="text-xs font-medium" style={{ color: "var(--color-primary)" }}>
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              {analytics.recentLeads.map((lead) => (
                <Link
                  key={lead._id}
                  href={`/dashboard/leads/${lead._id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{
                      background: lead.priority === "High" ? "rgba(239,68,68,0.2)" : lead.priority === "Medium" ? "rgba(245,158,11,0.2)" : "rgba(34,197,94,0.2)",
                    }}>
                      {lead.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{lead.name}</p>
                      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                        PKR {(lead.budget / 1000000).toFixed(1)}M · {lead.assignedTo?.name || "Unassigned"}
                      </p>
                    </div>
                  </div>
                  <span className={`badge badge-${lead.priority.toLowerCase()}`}>{lead.priority}</span>
                </Link>
              ))}
              {analytics.recentLeads.length === 0 && (
                <p className="text-sm text-center py-4" style={{ color: "var(--color-text-muted)" }}>No leads yet</p>
              )}
            </div>
          </div>

          {/* Activity Feed */}
          <div className="glass-card p-5">
            <h3 className="text-base font-semibold text-white mb-4">Recent Activity</h3>
            <div className="space-y-3">
              {analytics.recentActivities.map((activity) => (
                <div key={activity._id} className="flex gap-3 p-2">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm" style={{
                    background: "rgba(59,130,246,0.15)",
                  }}>
                    {activity.action === "lead_created" ? "🆕" :
                     activity.action === "assigned" ? "📋" :
                     activity.action === "status_updated" ? "📊" :
                     activity.action === "notes_updated" ? "📝" : "🔄"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-white">
                      <span className="font-medium">{activity.userName}</span>{" "}
                      <span style={{ color: "var(--color-text-muted)" }}>{activity.details}</span>
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
                      {new Date(activity.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
              {analytics.recentActivities.length === 0 && (
                <p className="text-sm text-center py-4" style={{ color: "var(--color-text-muted)" }}>No activity yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Overdue Follow-ups Section */}
        {staleData && (staleData.overdueLeads.length > 0 || staleData.staleLeads.length > 0) && (
          <div className="glass-card p-5" style={{ borderColor: "rgba(245,158,11,0.3)" }}>
            <h3 className="text-base font-semibold mb-4" style={{ color: "#fcd34d" }}>
              ⚠️ Attention Required
            </h3>
            {staleData.overdueLeads.length > 0 && (
              <div className="mb-4">
                <p className="text-sm font-medium text-white mb-2">Overdue Follow-ups ({staleData.overdueLeads.length})</p>
                <div className="space-y-2">
                  {staleData.overdueLeads.slice(0, 5).map((lead) => (
                    <Link key={lead._id} href={`/dashboard/leads/${lead._id}`}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5">
                      <span className="text-sm text-white">{lead.name}</span>
                      <span className="text-xs" style={{ color: "#fca5a5" }}>
                        Due: {lead.followUpDate ? new Date(lead.followUpDate).toLocaleDateString() : "N/A"}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {staleData.staleLeads.length > 0 && (
              <div>
                <p className="text-sm font-medium text-white mb-2">Stale Leads — No activity for 7+ days ({staleData.staleLeads.length})</p>
                <div className="space-y-2">
                  {staleData.staleLeads.slice(0, 5).map((lead) => (
                    <Link key={lead._id} href={`/dashboard/leads/${lead._id}`}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5">
                      <span className="text-sm text-white">{lead.name}</span>
                      <span className={`badge badge-${lead.priority.toLowerCase()}`}>{lead.priority}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ─── AGENT DASHBOARD ───
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">My Dashboard</h1>
        <p style={{ color: "var(--color-text-muted)" }} className="text-sm mt-1">
          Welcome back, {user?.name}. Here are your assigned leads.
        </p>
      </div>

      {/* Agent Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          title="My Leads"
          value={agentLeads.length}
          icon="👥"
          gradient="gradient-primary"
        />
        <StatsCard
          title="Overdue Follow-ups"
          value={staleData?.overdueLeads.length || 0}
          icon="⏰"
          gradient="gradient-warning"
        />
        <StatsCard
          title="Stale Leads"
          value={staleData?.staleLeads.length || 0}
          icon="📊"
          gradient="gradient-info"
        />
      </div>

      {/* Overdue Alert for Agent */}
      {staleData && staleData.overdueLeads.length > 0 && (
        <div className="glass-card p-5" style={{ borderColor: "rgba(239,68,68,0.3)" }}>
          <h3 className="text-sm font-semibold mb-3" style={{ color: "#fca5a5" }}>
            🚨 Overdue Follow-ups
          </h3>
          <div className="space-y-2">
            {staleData.overdueLeads.map((lead) => (
              <Link key={lead._id} href={`/dashboard/leads/${lead._id}`}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5">
                <div>
                  <p className="text-sm font-medium text-white">{lead.name}</p>
                  <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                    Due: {lead.followUpDate ? new Date(lead.followUpDate).toLocaleDateString() : "N/A"}
                  </p>
                </div>
                <span className={`badge badge-${lead.priority.toLowerCase()}`}>{lead.priority}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Agent's Lead List */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-white">My Assigned Leads</h3>
          <Link href="/dashboard/leads" className="text-xs font-medium" style={{ color: "var(--color-primary)" }}>
            View All →
          </Link>
        </div>
        {agentLeads.length === 0 ? (
          <p className="text-sm text-center py-8" style={{ color: "var(--color-text-muted)" }}>
            No leads assigned yet. Check back soon!
          </p>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Budget</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {agentLeads.slice(0, 10).map((lead: { _id: string; name: string; budget?: number; status: string; priority: string; phone?: string }) => (
                  <tr key={lead._id}>
                    <td className="font-medium text-white">{lead.name}</td>
                    <td style={{ color: "var(--color-text-muted)" }}>
                      PKR {((lead.budget || 0) / 1000000).toFixed(1)}M
                    </td>
                    <td>
                      <span className={`badge status-${lead.status.toLowerCase().replace(" ", "-")}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${lead.priority.toLowerCase()}`}>
                        {lead.priority}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <Link href={`/dashboard/leads/${lead._id}`} className="btn btn-sm btn-secondary">
                          View
                        </Link>
                        {lead.phone && (
                          <a
                            href={`https://wa.me/${(lead.phone as string).replace(/[^0-9]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-whatsapp"
                          >
                            💬
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
