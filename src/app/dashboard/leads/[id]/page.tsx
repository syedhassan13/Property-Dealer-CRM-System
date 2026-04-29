"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { generateFollowUpSuggestions, FollowUpSuggestion } from "@/lib/ai-suggestions";

interface Lead {
  _id: string;
  name: string;
  email: string;
  phone: string;
  propertyInterest: string;
  budget: number;
  status: string;
  priority: string;
  score: number;
  source: string;
  notes: string;
  assignedTo?: { _id: string; name: string; email: string; phone: string };
  followUpDate?: string;
  createdAt: string;
  updatedAt: string;
}

interface Activity {
  _id: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

interface Agent {
  _id: string;
  name: string;
  email: string;
}

export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [suggestions, setSuggestions] = useState<FollowUpSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: string } | null>(null);

  const [editForm, setEditForm] = useState({
    status: "",
    notes: "",
    followUpDate: "",
    budget: "",
  });

  const [selectedAgent, setSelectedAgent] = useState("");

  const user = session?.user as { role?: string; id?: string } | undefined;
  const isAdmin = user?.role === "admin";
  const leadId = params.id as string;

  const showToast = (message: string, type: string) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchLead = useCallback(async () => {
    try {
      const res = await fetch(`/api/leads/${leadId}`);
      if (!res.ok) {
        router.push("/dashboard/leads");
        return;
      }
      const data = await res.json();
      setLead(data.lead);
      setActivities(data.activities);

      // Generate AI suggestions
      const lastActivity = data.activities[0];
      const sugg = generateFollowUpSuggestions({
        budget: data.lead.budget,
        priority: data.lead.priority,
        status: data.lead.status,
        source: data.lead.source,
        lastActivityDate: lastActivity ? new Date(lastActivity.timestamp) : null,
        followUpDate: data.lead.followUpDate ? new Date(data.lead.followUpDate) : null,
        notes: data.lead.notes,
        daysSinceCreation: Math.floor(
          (Date.now() - new Date(data.lead.createdAt).getTime()) / (1000 * 60 * 60 * 24)
        ),
      });
      setSuggestions(sugg);

      setEditForm({
        status: data.lead.status,
        notes: data.lead.notes || "",
        followUpDate: data.lead.followUpDate
          ? new Date(data.lead.followUpDate).toISOString().split("T")[0]
          : "",
        budget: String(data.lead.budget),
      });
    } catch (err) {
      console.error("Fetch lead error:", err);
    } finally {
      setLoading(false);
    }
  }, [leadId, router]);

  useEffect(() => {
    fetchLead();
    if (isAdmin) {
      fetch("/api/users?role=agent")
        .then((r) => r.json())
        .then((d) => setAgents(d.users || []))
        .catch(console.error);
    }
  }, [fetchLead, isAdmin]);

  const handleUpdate = async () => {
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editForm.status,
          notes: editForm.notes,
          followUpDate: editForm.followUpDate || null,
          budget: parseFloat(editForm.budget),
        }),
      });
      if (res.ok) {
        showToast("Lead updated successfully", "success");
        setEditing(false);
        fetchLead();
      } else {
        const data = await res.json();
        showToast(data.error || "Update failed", "error");
      }
    } catch {
      showToast("Error updating lead", "error");
    }
  };

  const handleAssign = async () => {
    if (!selectedAgent) return;
    try {
      const res = await fetch(`/api/leads/${leadId}/assign`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: selectedAgent }),
      });
      if (res.ok) {
        showToast("Lead assigned successfully", "success");
        setAssigning(false);
        fetchLead();
      } else {
        const data = await res.json();
        showToast(data.error || "Assignment failed", "error");
      }
    } catch {
      showToast("Error assigning lead", "error");
    }
  };

  const actionIcons: Record<string, string> = {
    lead_created: "🆕",
    status_updated: "📊",
    assigned: "📋",
    reassigned: "🔄",
    notes_updated: "📝",
    follow_up_set: "📅",
    priority_changed: "⚡",
    lead_updated: "✏️",
    lead_deleted: "🗑️",
  };

  const urgencyColors: Record<string, string> = {
    critical: "#ef4444",
    high: "#f59e0b",
    medium: "#3b82f6",
    low: "#22c55e",
  };

  if (loading) {
    return <div className="flex justify-center py-12"><div className="spinner" /></div>;
  }

  if (!lead) {
    return (
      <div className="text-center py-12">
        <p className="text-lg text-white">Lead not found</p>
        <Link href="/dashboard/leads" className="btn btn-primary mt-4">← Back to Leads</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/leads" className="btn btn-icon btn-secondary">←</Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">{lead.name}</h1>
              <span className={`badge badge-${lead.priority.toLowerCase()}`}>{lead.priority}</span>
              <span className={`badge status-${lead.status.toLowerCase().replace(" ", "-")}`}>{lead.status}</span>
            </div>
            <p className="text-sm mt-1" style={{ color: "var(--color-text-muted)" }}>
              Score: {lead.score} · Created {new Date(lead.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <a
            href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp"
            id="whatsapp-btn"
          >
            💬 WhatsApp
          </a>
          <button onClick={() => setEditing(!editing)} className="btn btn-secondary">
            ✏️ Edit
          </button>
          {isAdmin && (
            <button onClick={() => setAssigning(!assigning)} className="btn btn-primary">
              📋 Assign
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Lead Details */}
        <div className="lg:col-span-2 space-y-5">
          {/* Contact Info Card */}
          <div className="glass-card p-5">
            <h3 className="text-base font-semibold text-white mb-4">Contact Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Email</p>
                <p className="text-sm text-white mt-1">{lead.email}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Phone</p>
                <p className="text-sm text-white mt-1">{lead.phone}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Property Interest</p>
                <p className="text-sm text-white mt-1">{lead.propertyInterest}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Budget</p>
                <p className="text-sm text-white mt-1 font-medium">PKR {(lead.budget / 1000000).toFixed(1)}M</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Source</p>
                <p className="text-sm text-white mt-1">{lead.source}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Assigned To</p>
                <p className="text-sm text-white mt-1">{lead.assignedTo?.name || "Unassigned"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Follow-up Date</p>
                <p className="text-sm text-white mt-1">
                  {lead.followUpDate ? (
                    <>
                      {new Date(lead.followUpDate).toLocaleDateString()}
                      {new Date(lead.followUpDate) < new Date() && lead.status !== "Closed" && (
                        <span className="ml-2 text-xs" style={{ color: "#fca5a5" }}>⚠️ Overdue</span>
                      )}
                    </>
                  ) : "Not set"}
                </p>
              </div>
              {lead.notes && (
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Notes</p>
                  <p className="text-sm text-white mt-1 whitespace-pre-wrap">{lead.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Edit Form */}
          {editing && (
            <div className="glass-card p-5 animate-fade-in" style={{ borderColor: "rgba(59,130,246,0.3)" }}>
              <h3 className="text-base font-semibold text-white mb-4">Edit Lead</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</label>
                    <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="input-field">
                      <option value="New">New</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Qualified">Qualified</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Negotiation">Negotiation</option>
                      <option value="Closed">Closed</option>
                      <option value="Lost">Lost</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Follow-up Date</label>
                    <input type="date" value={editForm.followUpDate} onChange={(e) => setEditForm({ ...editForm, followUpDate: e.target.value })} className="input-field" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Budget (PKR)</label>
                  <input type="number" value={editForm.budget} onChange={(e) => setEditForm({ ...editForm, budget: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Notes</label>
                  <textarea value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} className="input-field" rows={3} />
                </div>
                <div className="flex gap-2">
                  <button onClick={handleUpdate} className="btn btn-primary">Save Changes</button>
                  <button onClick={() => setEditing(false)} className="btn btn-secondary">Cancel</button>
                </div>
              </div>
            </div>
          )}

          {/* Assign Form */}
          {assigning && isAdmin && (
            <div className="glass-card p-5 animate-fade-in" style={{ borderColor: "rgba(139,92,246,0.3)" }}>
              <h3 className="text-base font-semibold text-white mb-4">Assign Lead</h3>
              <div className="flex gap-3">
                <select value={selectedAgent} onChange={(e) => setSelectedAgent(e.target.value)} className="input-field flex-1">
                  <option value="">Select an agent...</option>
                  {agents.map((agent) => (
                    <option key={agent._id} value={agent._id}>
                      {agent.name} ({agent.email})
                    </option>
                  ))}
                </select>
                <button onClick={handleAssign} disabled={!selectedAgent} className="btn btn-primary">
                  Assign
                </button>
                <button onClick={() => setAssigning(false)} className="btn btn-secondary">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Activity Timeline */}
          <div className="glass-card p-5">
            <h3 className="text-base font-semibold text-white mb-4">Activity Timeline</h3>
            {activities.length === 0 ? (
              <p className="text-sm text-center py-4" style={{ color: "var(--color-text-muted)" }}>No activity recorded yet</p>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-4 top-0 bottom-0 w-px" style={{ background: "var(--color-border)" }} />
                <div className="space-y-4">
                  {activities.map((activity, idx) => (
                    <div key={activity._id} className="flex gap-4 relative animate-fade-in" style={{ animationDelay: `${idx * 50}ms` }}>
                      <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10 text-sm"
                        style={{ background: "var(--color-bg-card)", border: "2px solid var(--color-border)" }}>
                        {actionIcons[activity.action] || "🔵"}
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-white">{activity.userName}</span>
                          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                            {new Date(activity.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>
                          {activity.details}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: AI Suggestions */}
        <div className="space-y-5">
          {/* AI Follow-up Suggestions */}
          <div className="glass-card p-5">
            <h3 className="text-base font-semibold text-white mb-4">🤖 AI Suggestions</h3>
            <div className="space-y-3">
              {suggestions.map((sugg, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg animate-fade-in"
                  style={{
                    animationDelay: `${idx * 100}ms`,
                    background: `rgba(${urgencyColors[sugg.urgency] === "#ef4444" ? "239,68,68" : urgencyColors[sugg.urgency] === "#f59e0b" ? "245,158,11" : urgencyColors[sugg.urgency] === "#3b82f6" ? "59,130,246" : "34,197,94"},0.08)`,
                    border: `1px solid ${urgencyColors[sugg.urgency]}30`,
                  }}
                >
                  <div className="flex items-start gap-2">
                    <span className="text-lg">{sugg.icon}</span>
                    <div>
                      <p className="text-sm text-white">{sugg.message}</p>
                      <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
                        💡 {sugg.action}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="glass-card p-5">
            <h3 className="text-base font-semibold text-white mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <a
                href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp w-full"
              >
                💬 Chat on WhatsApp
              </a>
              <a
                href={`mailto:${lead.email}`}
                className="btn btn-secondary w-full"
              >
                ✉️ Send Email
              </a>
              <a
                href={`tel:${lead.phone}`}
                className="btn btn-secondary w-full"
              >
                📞 Call Client
              </a>
            </div>
          </div>

          {/* Lead Score Card */}
          <div className="glass-card p-5 text-center">
            <p className="text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Lead Score</p>
            <p className="text-5xl font-bold mt-2" style={{
              color: lead.priority === "High" ? "#ef4444" : lead.priority === "Medium" ? "#f59e0b" : "#22c55e"
            }}>
              {lead.score}
            </p>
            <p className="text-sm mt-1" style={{ color: "var(--color-text-muted)" }}>
              {lead.priority} Priority
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
