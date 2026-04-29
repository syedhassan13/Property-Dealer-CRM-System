"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewLeadPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    propertyInterest: "",
    budget: "",
    source: "Other",
    notes: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          budget: parseFloat(formData.budget),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || data.details?.join(", ") || "Failed to create lead");
        return;
      }

      router.push("/dashboard/leads");
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  // Calculate preview priority
  const budgetNum = parseFloat(formData.budget) || 0;
  const previewPriority =
    budgetNum > 20000000 ? "High" : budgetNum >= 10000000 ? "Medium" : "Low";
  const previewScore = budgetNum > 20000000 ? 100 : budgetNum >= 10000000 ? 50 : 20;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Create New Lead</h1>
        <p className="text-sm mt-1" style={{ color: "var(--color-text-muted)" }}>
          Add a new potential client to the system
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg text-sm animate-fade-in"
          style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#fca5a5" }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="glass-card p-6 space-y-5">
        {/* Name and Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--color-text-muted)" }}>
              Full Name *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="input-field"
              placeholder="Muhammad Ali"
              required
              id="lead-name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--color-text-muted)" }}>
              Email Address *
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="input-field"
              placeholder="ali@example.com"
              required
              id="lead-email"
            />
          </div>
        </div>

        {/* Phone and Source */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--color-text-muted)" }}>
              Phone Number * <span className="text-xs">(e.g. 923001234567)</span>
            </label>
            <input
              type="text"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="input-field"
              placeholder="923001234567"
              required
              id="lead-phone"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--color-text-muted)" }}>
              Lead Source
            </label>
            <select
              name="source"
              value={formData.source}
              onChange={handleChange}
              className="input-field"
              id="lead-source"
            >
              <option value="Facebook Ads">Facebook Ads</option>
              <option value="Walk-in">Walk-in</option>
              <option value="Website">Website</option>
              <option value="Referral">Referral</option>
              <option value="Phone Inquiry">Phone Inquiry</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        {/* Property Interest */}
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--color-text-muted)" }}>
            Property Interest *
          </label>
          <input
            type="text"
            name="propertyInterest"
            value={formData.propertyInterest}
            onChange={handleChange}
            className="input-field"
            placeholder="e.g., 3-bed apartment in DHA Phase 5, Lahore"
            required
            id="lead-property"
          />
        </div>

        {/* Budget with Preview */}
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--color-text-muted)" }}>
            Budget (PKR) *
          </label>
          <input
            type="number"
            name="budget"
            value={formData.budget}
            onChange={handleChange}
            className="input-field"
            placeholder="e.g., 25000000 for 25M"
            required
            min="0"
            id="lead-budget"
          />
          {formData.budget && (
            <div className="mt-2 flex items-center gap-3 animate-fade-in">
              <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                PKR {(budgetNum / 1000000).toFixed(1)}M →
              </span>
              <span className={`badge badge-${previewPriority.toLowerCase()}`}>
                {previewPriority} Priority
              </span>
              <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                Score: {previewScore}
              </span>
            </div>
          )}
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--color-text-muted)" }}>
            Notes
          </label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            className="input-field"
            placeholder="Additional details about the lead..."
            rows={3}
            id="lead-notes"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary flex-1"
            id="create-lead-submit"
          >
            {loading ? (
              <>
                <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
                Creating...
              </>
            ) : (
              "Create Lead"
            )}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="btn btn-secondary"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
