import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import Lead from "@/models/Lead";
import * as XLSX from "xlsx";

// GET /api/leads/export - Export leads to Excel
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as { id: string; role: string };

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format") || "xlsx";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: any = {};
    if (user.role === "agent") {
      filter.assignedTo = user.id;
    }

    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const leads = await Lead.find(filter)
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 })
      .lean();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = leads.map((lead: any) => ({
      Name: lead.name,
      Email: lead.email,
      Phone: lead.phone,
      "Property Interest": lead.propertyInterest,
      "Budget (PKR)": lead.budget,
      Status: lead.status,
      Priority: lead.priority,
      Score: lead.score,
      Source: lead.source,
      "Assigned To": lead.assignedTo?.name || "Unassigned",
      "Follow-up Date": lead.followUpDate
        ? new Date(lead.followUpDate).toLocaleDateString()
        : "Not set",
      "Created At": new Date(lead.createdAt).toLocaleDateString(),
      Notes: lead.notes || "",
    }));

    if (format === "xlsx") {
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Leads");

      // Set column widths
      ws["!cols"] = [
        { wch: 20 }, { wch: 25 }, { wch: 15 }, { wch: 25 },
        { wch: 15 }, { wch: 12 }, { wch: 10 }, { wch: 8 },
        { wch: 15 }, { wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 30 },
      ];

      const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

      return new NextResponse(buf, {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="leads_export_${new Date().toISOString().split("T")[0]}.xlsx"`,
        },
      });
    }

    // JSON fallback
    return NextResponse.json({ data });
  } catch (error: unknown) {
    console.error("Export error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
