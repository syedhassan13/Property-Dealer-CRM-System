import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { createLeadSchema, validateRequest } from "@/lib/validations";
import { sendEmail, newLeadEmailTemplate } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

// GET /api/leads - List leads with filters
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; role: string };

    // Rate limiting
    const rateCheck = checkRateLimit(user.id, user.role as "admin" | "agent");
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Try again later.", resetIn: rateCheck.resetIn },
        { status: 429 }
      );
    }

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const source = searchParams.get("source");
    const search = searchParams.get("search");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Build filter query
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: any = {};

    // Agents can only see their assigned leads
    if (user.role === "agent") {
      filter.assignedTo = user.id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (source) filter.source = source;

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { propertyInterest: { $regex: search, $options: "i" } },
      ];
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const skip = (page - 1) * limit;
    const sortObj: Record<string, 1 | -1> = {
      [sortBy]: sortOrder === "asc" ? 1 : -1,
    };

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate("assignedTo", "name email phone")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Lead.countDocuments(filter),
    ]);

    return NextResponse.json({
      leads,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: unknown) {
    console.error("Get leads error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/leads - Create new lead
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; role: string; name: string };

    // Rate limiting
    const rateCheck = checkRateLimit(user.id, user.role as "admin" | "agent");
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded", resetIn: rateCheck.resetIn },
        { status: 429 }
      );
    }

    const body = await req.json();

    // Validate input
    const validation = validateRequest(createLeadSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.errors },
        { status: 400 }
      );
    }

    await dbConnect();

    // Create lead (scoring happens via pre-save middleware)
    const lead = await Lead.create(validation.data);

    // Log activity
    await Activity.create({
      leadId: lead._id,
      userId: user.id,
      userName: user.name || "System",
      action: "lead_created",
      details: `Lead "${lead.name}" created with budget PKR ${(lead.budget / 1000000).toFixed(1)}M (${lead.priority} priority)`,
    });

    // Create notification for all admins
    const admins = await User.find({ role: "admin" }).select("_id");
    const notifications = admins.map((admin) => ({
      userId: admin._id,
      message: `New lead "${lead.name}" added — ${lead.priority} priority (PKR ${(lead.budget / 1000000).toFixed(1)}M)`,
      type: "lead_created" as const,
      relatedLead: lead._id,
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    // Send email notification to admins
    for (const admin of admins) {
      const adminUser = await User.findById(admin._id).select("email");
      if (adminUser?.email) {
        const html = newLeadEmailTemplate({
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
          propertyInterest: lead.propertyInterest,
          budget: lead.budget,
          priority: lead.priority,
          source: lead.source,
        });
        sendEmail(adminUser.email, `New Lead: ${lead.name} — ${lead.priority} Priority`, html);
      }
    }

    // Emit socket event if available
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const io = (global as any).io;
    if (io) {
      io.to("agents-room").emit("lead-created", { lead });
    }

    return NextResponse.json({ lead, message: "Lead created successfully" }, { status: 201 });
  } catch (error: unknown) {
    console.error("Create lead error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
