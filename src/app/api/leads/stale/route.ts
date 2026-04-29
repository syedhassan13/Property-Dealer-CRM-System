import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";

// GET /api/leads/stale - Get stale and overdue leads
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; role: string };

    await dbConnect();

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Build base filter
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const baseFilter: any = {
      status: { $nin: ["Closed", "Lost"] },
    };

    if (user.role === "agent") {
      baseFilter.assignedTo = user.id;
    }

    // Get leads with overdue follow-ups
    const overdueLeads = await Lead.find({
      ...baseFilter,
      followUpDate: { $lt: now, $ne: null },
    })
      .populate("assignedTo", "name email")
      .sort({ followUpDate: 1 })
      .lean();

    // Get leads with no activity for 7+ days
    const allActiveLeads = await Lead.find(baseFilter)
      .select("_id")
      .lean();

    const leadIds = allActiveLeads.map((l) => l._id);

    // Find the latest activity for each lead
    const latestActivities = await Activity.aggregate([
      { $match: { leadId: { $in: leadIds } } },
      { $sort: { timestamp: -1 } },
      { $group: { _id: "$leadId", lastActivity: { $first: "$timestamp" } } },
      { $match: { lastActivity: { $lt: sevenDaysAgo } } },
    ]);

    const staleLeadIds = latestActivities.map((a) => a._id);

    const staleLeads = await Lead.find({
      _id: { $in: staleLeadIds },
      ...baseFilter,
    })
      .populate("assignedTo", "name email")
      .sort({ updatedAt: 1 })
      .lean();

    return NextResponse.json({
      overdueLeads,
      staleLeads,
      overdueCounts: overdueLeads.length,
      staleCounts: staleLeads.length,
    });
  } catch (error: unknown) {
    console.error("Get stale leads error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
