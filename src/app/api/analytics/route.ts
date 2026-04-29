import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import Lead from "@/models/Lead";
import User from "@/models/User";
import Activity from "@/models/Activity";

// GET /api/analytics - Get analytics data for admin dashboard
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; role: string };
    if (user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await dbConnect();

    // Total leads
    const totalLeads = await Lead.countDocuments();

    // Leads created today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const leadsToday = await Lead.countDocuments({ createdAt: { $gte: today } });

    // Status distribution
    const statusDistribution = await Lead.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Priority distribution
    const priorityDistribution = await Lead.aggregate([
      { $group: { _id: "$priority", count: { $sum: 1 } } },
    ]);

    // Source distribution
    const sourceDistribution = await Lead.aggregate([
      { $group: { _id: "$source", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Agent performance
    const agentPerformance = await Lead.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: "$assignedTo",
          totalLeads: { $sum: 1 },
          closedLeads: {
            $sum: { $cond: [{ $eq: ["$status", "Closed"] }, 1, 0] },
          },
          highPriority: {
            $sum: { $cond: [{ $eq: ["$priority", "High"] }, 1, 0] },
          },
          averageBudget: { $avg: "$budget" },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "agent",
        },
      },
      { $unwind: "$agent" },
      {
        $project: {
          agentName: "$agent.name",
          agentEmail: "$agent.email",
          totalLeads: 1,
          closedLeads: 1,
          highPriority: 1,
          averageBudget: 1,
          conversionRate: {
            $multiply: [
              { $divide: ["$closedLeads", { $max: ["$totalLeads", 1] }] },
              100,
            ],
          },
        },
      },
      { $sort: { closedLeads: -1 } },
    ]);

    // Overdue follow-ups count
    const now = new Date();
    const overdueCount = await Lead.countDocuments({
      followUpDate: { $lt: now, $ne: null },
      status: { $nin: ["Closed", "Lost"] },
    });

    // Unassigned leads count
    const unassignedCount = await Lead.countDocuments({
      assignedTo: null,
    });

    // Recent leads (last 5)
    const recentLeads = await Lead.find()
      .populate("assignedTo", "name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    // Recent activities (last 10)
    const recentActivities = await Activity.find()
      .sort({ timestamp: -1 })
      .limit(10)
      .lean();

    // Total agents
    const totalAgents = await User.countDocuments({ role: "agent" });

    // Weekly trend (leads created per day for last 7 days)
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weeklyTrend = await Lead.aggregate([
      { $match: { createdAt: { $gte: weekAgo } } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return NextResponse.json({
      totalLeads,
      leadsToday,
      totalAgents,
      overdueCount,
      unassignedCount,
      statusDistribution,
      priorityDistribution,
      sourceDistribution,
      agentPerformance,
      recentLeads,
      recentActivities,
      weeklyTrend,
    });
  } catch (error: unknown) {
    console.error("Analytics error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
