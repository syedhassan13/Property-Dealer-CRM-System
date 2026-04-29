import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import Lead from "@/models/Lead";
import Activity from "@/models/Activity";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { updateLeadSchema, validateRequest } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";

// GET /api/leads/[id] - Get single lead with activity timeline
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; role: string };
    const { id } = await params;

    await dbConnect();

    const lead = await Lead.findById(id)
      .populate("assignedTo", "name email phone")
      .lean();

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // Agents can only view their assigned leads
    if (user.role === "agent" && lead.assignedTo?._id?.toString() !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get activity timeline
    const activities = await Activity.find({ leadId: id })
      .sort({ timestamp: -1 })
      .lean();

    return NextResponse.json({ lead, activities });
  } catch (error: unknown) {
    console.error("Get lead error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PUT /api/leads/[id] - Update lead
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
    const { id } = await params;

    // Rate limiting
    const rateCheck = checkRateLimit(user.id, user.role as "admin" | "agent");
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded", resetIn: rateCheck.resetIn },
        { status: 429 }
      );
    }

    const body = await req.json();

    const validation = validateRequest(updateLeadSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation failed", details: validation.errors },
        { status: 400 }
      );
    }

    await dbConnect();

    const existingLead = await Lead.findById(id);
    if (!existingLead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // Agents can only update their assigned leads
    if (user.role === "agent" && existingLead.assignedTo?.toString() !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updateData = validation.data;
    const changes: string[] = [];

    // Track changes for activity log
    if (updateData.status && updateData.status !== existingLead.status) {
      changes.push(`Status changed from "${existingLead.status}" to "${updateData.status}"`);
    }
    if (updateData.notes !== undefined && updateData.notes !== existingLead.notes) {
      changes.push("Notes updated");
    }
    if (updateData.budget !== undefined && updateData.budget !== existingLead.budget) {
      changes.push(`Budget changed from PKR ${(existingLead.budget / 1000000).toFixed(1)}M to PKR ${(updateData.budget / 1000000).toFixed(1)}M`);
    }
    if (updateData.followUpDate !== undefined) {
      if (updateData.followUpDate) {
        existingLead.followUpDate = new Date(updateData.followUpDate);
        changes.push(`Follow-up date set to ${new Date(updateData.followUpDate).toLocaleDateString()}`);
      } else {
        existingLead.followUpDate = null;
        changes.push("Follow-up date cleared");
      }
    }

    // Apply updates
    Object.assign(existingLead, updateData);
    if (updateData.followUpDate) {
      existingLead.followUpDate = new Date(updateData.followUpDate);
    }
    await existingLead.save(); // triggers pre-save scoring hook if budget changed

    // Log activities
    for (const change of changes) {
      const action = change.includes("Status")
        ? "status_updated"
        : change.includes("Notes")
        ? "notes_updated"
        : change.includes("Follow-up")
        ? "follow_up_set"
        : change.includes("Budget")
        ? "priority_changed"
        : "lead_updated";

      await Activity.create({
        leadId: id,
        userId: user.id,
        userName: user.name || "System",
        action,
        details: change,
      });
    }

    if (changes.length === 0) {
      await Activity.create({
        leadId: id,
        userId: user.id,
        userName: user.name || "System",
        action: "lead_updated",
        details: "Lead details updated",
      });
    }

    const updatedLead = await Lead.findById(id)
      .populate("assignedTo", "name email phone")
      .lean();

    return NextResponse.json({ lead: updatedLead, message: "Lead updated successfully" });
  } catch (error: unknown) {
    console.error("Update lead error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE /api/leads/[id] - Delete lead (admin only)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; role: string; name: string };
    const { id } = await params;

    if (user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    await dbConnect();

    const lead = await Lead.findById(id);
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // Log deletion activity before deleting
    await Activity.create({
      leadId: id,
      userId: user.id,
      userName: user.name || "Admin",
      action: "lead_deleted",
      details: `Lead "${lead.name}" was deleted`,
    });

    await Lead.findByIdAndDelete(id);

    // Clean up notifications
    await Notification.deleteMany({ relatedLead: id });

    return NextResponse.json({ message: "Lead deleted successfully" });
  } catch (error: unknown) {
    console.error("Delete lead error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
