import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import User from "@/models/User";

// POST /api/seed - Seed admin user
export async function POST(req: NextRequest) {
  try {
    const { secret } = await req.json();
    
    // Simple protection - require a secret to seed
    if (secret !== process.env.NEXTAUTH_SECRET) {
      return NextResponse.json({ error: "Invalid secret" }, { status: 403 });
    }

    await dbConnect();

    const adminEmail = process.env.ADMIN_EMAIL || "admin@propertycrm.pk";
    const adminPassword = process.env.ADMIN_PASSWORD || "Admin@123";

    // Check if admin exists
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      return NextResponse.json({ message: "Admin already exists", email: adminEmail });
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    const admin = await User.create({
      name: "Admin",
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
      phone: "923001234567",
    });

    // Also create a sample agent for testing
    const agentPassword = await bcrypt.hash("Agent@123", 12);
    await User.create({
      name: "Ahmad Ali",
      email: "agent@propertycrm.pk",
      password: agentPassword,
      role: "agent",
      phone: "923009876543",
    });

    return NextResponse.json({
      message: "Database seeded successfully",
      admin: { email: admin.email, role: admin.role },
      agent: { email: "agent@propertycrm.pk", password: "Agent@123" },
    });
  } catch (error: unknown) {
    console.error("Seed error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
