// ─── AI-based Follow-up Suggestion System ───
// Uses rule-based logic to generate intelligent follow-up suggestions
// based on lead attributes and activity patterns

interface LeadData {
  budget: number;
  priority: string;
  status: string;
  source: string;
  lastActivityDate: Date | null;
  followUpDate: Date | null;
  notes: string;
  daysSinceCreation: number;
}

export interface FollowUpSuggestion {
  urgency: "critical" | "high" | "medium" | "low";
  message: string;
  action: string;
  icon: string;
}

export function generateFollowUpSuggestions(
  lead: LeadData
): FollowUpSuggestion[] {
  const suggestions: FollowUpSuggestion[] = [];
  const now = new Date();

  // ─── Overdue Follow-up ───
  if (lead.followUpDate && new Date(lead.followUpDate) < now) {
    const overdueDays = Math.floor(
      (now.getTime() - new Date(lead.followUpDate).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    suggestions.push({
      urgency: "critical",
      message: `Follow-up is overdue by ${overdueDays} day(s). Contact immediately.`,
      action: "Schedule a call or send a WhatsApp message",
      icon: "🚨",
    });
  }

  // ─── High Budget + No Contact ───
  if (lead.priority === "High" && lead.status === "New") {
    suggestions.push({
      urgency: "critical",
      message:
        "High-value lead with no contact yet. Immediate follow-up recommended.",
      action: "Call the client within the next hour",
      icon: "💰",
    });
  }

  // ─── Medium Budget + Contacted ───
  if (lead.priority === "Medium" && lead.status === "Contacted") {
    suggestions.push({
      urgency: "medium",
      message:
        "Lead has been contacted. Schedule a property visit to move forward.",
      action: "Arrange a site visit within this week",
      icon: "🏡",
    });
  }

  // ─── Stale Lead (No activity for 7+ days) ───
  if (lead.lastActivityDate) {
    const daysSinceActivity = Math.floor(
      (now.getTime() - new Date(lead.lastActivityDate).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    if (daysSinceActivity > 7 && lead.status !== "Closed" && lead.status !== "Lost") {
      suggestions.push({
        urgency: "high",
        message: `No activity for ${daysSinceActivity} days. Re-engage the client.`,
        action: "Send a market update or new property listing",
        icon: "⏰",
      });
    }
  }

  // ─── New Lead from Facebook Ads ───
  if (lead.source === "Facebook Ads" && lead.status === "New") {
    suggestions.push({
      urgency: "high",
      message:
        "Facebook lead tends to go cold quickly. Contact within 15 minutes for best results.",
      action: "Send an introductory WhatsApp message immediately",
      icon: "📱",
    });
  }

  // ─── Walk-in client not followed up ───
  if (lead.source === "Walk-in" && lead.status === "Contacted" && lead.daysSinceCreation > 3) {
    suggestions.push({
      urgency: "medium",
      message: "Walk-in client visited 3+ days ago. Follow up to maintain interest.",
      action: "Call to discuss property options and schedule a revisit",
      icon: "🚶",
    });
  }

  // ─── Negotiation stage ───
  if (lead.status === "Negotiation") {
    suggestions.push({
      urgency: "high",
      message: "Lead is in negotiation stage. Close the deal before competitor offers.",
      action: "Prepare a competitive offer and schedule a meeting",
      icon: "🤝",
    });
  }

  // ─── In Progress for too long ───
  if (lead.status === "In Progress" && lead.daysSinceCreation > 14) {
    suggestions.push({
      urgency: "medium",
      message: "Lead has been in progress for over 2 weeks. Consider escalation.",
      action: "Review with manager or offer additional incentives",
      icon: "📊",
    });
  }

  // ─── Default suggestion if none generated ───
  if (suggestions.length === 0) {
    suggestions.push({
      urgency: "low",
      message: "Lead is on track. Continue regular follow-up schedule.",
      action: "Maintain weekly contact",
      icon: "✅",
    });
  }

  return suggestions;
}
