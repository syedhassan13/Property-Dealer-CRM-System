import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { assignLeadSchema, validateRequest } from "@/lib/validations";
import { sendEmail, assignmentEmailTemplate } from "@/lib/email";

// PUT /api/leads/[id]/assign - Assign or reassign lead to agent
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; role: string; name: string };

    // Only admin can assign leads
    if (user.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Only admins can assign leads" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await req.json();

    const validation = validateRequest(assignLeadSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.errors },
        { status: 400 }
      );
    }

    await dbConnect();

    const lead = await Lead.findById(id).populate("assignedTo", "name");
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const agent = await User.findById(validation.data.agentId).select("name email phone");
    if (!agent) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    if (agent.role === "admin") {
      return NextResponse.json(
        { error: "Cannot assign leads to admin users" },
        { status: 400 }
      );
    }

    const previousAgent = lead.assignedTo;
    const isReassignment = previousAgent !== null;

    // Update lead assignment
    lead.assignedTo = agent._id;
    if (lead.status === "New") {
      lead.status = "Contacted";
    }
    await lead.save();

    // Log activity
    const actionType = isReassignment ? "reassigned" : "assigned";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const previousName = isReassignment ? (previousAgent as any)?.name || "Unknown" : "None";
    await Activity.create({
      leadId: id,
      userId: user.id,
      userName: user.name || "Admin",
      action: actionType,
      details: `Lead ${actionType} from ${previousName} to ${agent.name}`,
    });

    // Create notification for the assigned agent
    await Notification.create({
      userId: agent._id,
      message: `Lead "${lead.name}" has been assigned to you — ${lead.priority} priority`,
      type: "lead_assigned",
      relatedLead: lead._id,
    });

    // Send assignment email to agent
    const html = assignmentEmailTemplate({
      agentName: agent.name,
      leadName: lead.name,
      leadEmail: lead.email,
      leadPhone: lead.phone,
      propertyInterest: lead.propertyInterest,
      budget: lead.budget,
      priority: lead.priority,
    });
    sendEmail(agent.email, `New Lead Assigned: ${lead.name}`, html);

    const updatedLead = await Lead.findById(id)
      .populate("assignedTo", "name email phone")
      .lean();

    return NextResponse.json({
      lead: updatedLead,
      message: `Lead ${actionType} to ${agent.name} successfully`,
    });
  } catch (error: unknown) {
    console.error("Assign lead error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
