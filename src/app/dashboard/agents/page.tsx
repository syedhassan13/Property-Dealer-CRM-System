"use client";

import { useEffect, useState } from "react";

interface Agent {
  _id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/users?role=agent")
      .then((r) => r.json())
      .then((d) => setAgents(d.users || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex justify-center py-12"><div className="spinner" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Agent Management</h1>
        <p className="text-sm mt-1" style={{ color: "var(--color-text-muted)" }}>
          {agents.length} registered agents
        </p>
      </div>

      {agents.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-3">🧑‍💼</p>
          <p className="text-lg font-medium text-white">No agents registered</p>
          <p className="text-sm mt-1" style={{ color: "var(--color-text-muted)" }}>
            Agents can register through the signup page
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent, idx) => (
            <div key={agent._id} className="glass-card p-5 animate-fade-in" style={{ animationDelay: `${idx * 80}ms` }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl gradient-info flex items-center justify-center text-white text-lg font-bold">
                  {agent.name.charAt(0)}
                </div>
                <div>
                  <p className="text-base font-semibold text-white">{agent.name}</p>
                  <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{agent.email}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span style={{ color: "var(--color-text-muted)" }}>Phone</span>
                  <span className="text-white">{agent.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: "var(--color-text-muted)" }}>Joined</span>
                  <span className="text-white">{new Date(agent.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t flex gap-2" style={{ borderColor: "var(--color-border)" }}>
                <a
                  href={`https://wa.me/${agent.phone.replace(/[^0-9]/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-whatsapp flex-1"
                >
                  💬 WhatsApp
                </a>
                <a href={`mailto:${agent.email}`} className="btn btn-sm btn-secondary flex-1">
                  ✉️ Email
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
