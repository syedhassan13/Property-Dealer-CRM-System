"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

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
  assignedTo?: { _id: string; name: string; email: string };
  followUpDate?: string;
  createdAt: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export default function LeadsPage() {
  const { data: session } = useSession();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, limit: 20, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: "",
    priority: "",
    source: "",
    search: "",
    dateFrom: "",
    dateTo: "",
  });
  const [toast, setToast] = useState<{ message: string; type: string } | null>(null);

  const user = session?.user as { role?: string } | undefined;
  const isAdmin = user?.role === "admin";

  const fetchLeads = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (filters.status) params.set("status", filters.status);
      if (filters.priority) params.set("priority", filters.priority);
      if (filters.source) params.set("source", filters.source);
      if (filters.search) params.set("search", filters.search);
      if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
      if (filters.dateTo) params.set("dateTo", filters.dateTo);

      const res = await fetch(`/api/leads?${params}`);
      if (res.ok) {
        const data = await res.json();
        setLeads(data.leads);
        setPagination(data.pagination);
      }
    } catch (err) {
      console.error("Fetch leads error:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchLeads();
    const interval = setInterval(() => fetchLeads(pagination.page), 20000);
    return () => clearInterval(interval);
  }, [fetchLeads, pagination.page]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete lead "${name}"? This action cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
      if (res.ok) {
        setToast({ message: `Lead "${name}" deleted`, type: "success" });
        fetchLeads(pagination.page);
      } else {
        const data = await res.json();
        setToast({ message: data.error || "Failed to delete", type: "error" });
      }
    } catch {
      setToast({ message: "Error deleting lead", type: "error" });
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleExport = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.priority) params.set("priority", filters.priority);
      params.set("format", "xlsx");

      const res = await fetch(`/api/leads/export?${params}`);
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `leads_export_${new Date().toISOString().split("T")[0]}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        setToast({ message: "Leads exported successfully", type: "success" });
      }
    } catch {
      setToast({ message: "Export failed", type: "error" });
    }
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{isAdmin ? "All Leads" : "My Leads"}</h1>
          <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
            {pagination.total} total leads
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn btn-secondary btn-sm" id="export-leads-btn">
            📥 Export
          </button>
          {isAdmin && (
            <Link href="/dashboard/leads/new" className="btn btn-primary btn-sm" id="new-lead-btn">
              ➕ New Lead
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input
            type="text"
            placeholder="🔍 Search leads..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="input-field"
            id="search-input"
          />
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="input-field"
            id="filter-status"
          >
            <option value="">All Status</option>
            <option value="New">New</option>
            <option value="Contacted">Contacted</option>
            <option value="Qualified">Qualified</option>
            <option value="In Progress">In Progress</option>
            <option value="Negotiation">Negotiation</option>
            <option value="Closed">Closed</option>
            <option value="Lost">Lost</option>
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            className="input-field"
            id="filter-priority"
          >
            <option value="">All Priority</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select
            value={filters.source}
            onChange={(e) => setFilters({ ...filters, source: e.target.value })}
            className="input-field"
            id="filter-source"
          >
            <option value="">All Sources</option>
            <option value="Facebook Ads">Facebook Ads</option>
            <option value="Walk-in">Walk-in</option>
            <option value="Website">Website</option>
            <option value="Referral">Referral</option>
            <option value="Phone Inquiry">Phone Inquiry</option>
            <option value="Other">Other</option>
          </select>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
            className="input-field"
            id="filter-date-from"
          />
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
            className="input-field"
            id="filter-date-to"
          />
        </div>
      </div>

      {/* Leads Table */}
      {loading ? (
        <div className="flex justify-center py-12"><div className="spinner" /></div>
      ) : leads.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-lg font-medium text-white">No leads found</p>
          <p className="text-sm mt-1" style={{ color: "var(--color-text-muted)" }}>
            {isAdmin ? "Create your first lead to get started" : "No leads assigned to you yet"}
          </p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Budget</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Source</th>
                  <th>Assigned To</th>
                  <th>Follow-up</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead, idx) => {
                  const isOverdue = lead.followUpDate && new Date(lead.followUpDate) < new Date() && lead.status !== "Closed" && lead.status !== "Lost";
                  return (
                    <tr key={lead._id} className="animate-fade-in" style={{ animationDelay: `${idx * 30}ms` }}>
                      <td>
                        <Link href={`/dashboard/leads/${lead._id}`} className="hover:underline">
                          <p className="text-sm font-medium text-white">{lead.name}</p>
                          <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{lead.email}</p>
                        </Link>
                      </td>
                      <td className="text-white font-medium">PKR {(lead.budget / 1000000).toFixed(1)}M</td>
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
                      <td className="text-sm" style={{ color: "var(--color-text-muted)" }}>{lead.source}</td>
                      <td className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                        {lead.assignedTo?.name || <span style={{ color: "#fcd34d" }}>Unassigned</span>}
                      </td>
                      <td>
                        {lead.followUpDate ? (
                          <span className="text-xs" style={{ color: isOverdue ? "#fca5a5" : "var(--color-text-muted)" }}>
                            {isOverdue && "⚠️ "}{new Date(lead.followUpDate).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>—</span>
                        )}
                      </td>
                      <td>
                        <div className="flex gap-1.5">
                          <Link href={`/dashboard/leads/${lead._id}`} className="btn btn-sm btn-secondary">
                            👁
                          </Link>
                          <a
                            href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-whatsapp"
                            title="Chat on WhatsApp"
                          >
                            💬
                          </a>
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(lead._id, lead.name)}
                              className="btn btn-sm btn-danger"
                              title="Delete lead"
                            >
                              🗑
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between p-4 border-t" style={{ borderColor: "var(--color-border)" }}>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                Page {pagination.page} of {pagination.pages} ({pagination.total} leads)
              </p>
              <div className="flex gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => fetchLeads(pagination.page - 1)}
                  className="btn btn-sm btn-secondary"
                >
                  ← Prev
                </button>
                <button
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => fetchLeads(pagination.page + 1)}
                  className="btn btn-sm btn-secondary"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
