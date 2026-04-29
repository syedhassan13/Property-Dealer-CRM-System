import nodemailer from "nodemailer";

// ─── Create Nodemailer Transporter ───
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || "smtp.gmail.com",
  port: parseInt(process.env.EMAIL_PORT || "587"),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ─── Base Email Style ───
const baseStyle = `
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  max-width: 600px;
  margin: 0 auto;
  background: #ffffff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
`;

const headerStyle = `
  background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%);
  padding: 30px;
  text-align: center;
  color: white;
`;

const bodyStyle = `
  padding: 30px;
  color: #334155;
  line-height: 1.6;
`;

const footerStyle = `
  background: #f8fafc;
  padding: 20px;
  text-align: center;
  color: #94a3b8;
  font-size: 12px;
`;

const badgeStyle = (color: string) => `
  display: inline-block;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: white;
  background: ${color};
`;

// ─── New Lead Created Email Template ───
export function newLeadEmailTemplate(lead: {
  name: string;
  email: string;
  phone: string;
  propertyInterest: string;
  budget: number;
  priority: string;
  source: string;
}) {
  const priorityColor =
    lead.priority === "High"
      ? "#ef4444"
      : lead.priority === "Medium"
      ? "#f59e0b"
      : "#22c55e";

  return `
    <div style="${baseStyle}">
      <div style="${headerStyle}">
        <h1 style="margin:0; font-size:24px;">🏠 New Lead Alert</h1>
        <p style="margin:8px 0 0; opacity:0.9;">Property Dealer CRM System</p>
      </div>
      <div style="${bodyStyle}">
        <p>A new lead has been added to the system:</p>
        <table style="width:100%; border-collapse:collapse; margin:20px 0;">
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600; width:40%;">Name</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">${lead.name}</td>
          </tr>
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600;">Email</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">${lead.email}</td>
          </tr>
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600;">Phone</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">${lead.phone}</td>
          </tr>
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600;">Property Interest</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">${lead.propertyInterest}</td>
          </tr>
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600;">Budget</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">PKR ${(lead.budget / 1000000).toFixed(1)}M</td>
          </tr>
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600;">Source</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">${lead.source}</td>
          </tr>
          <tr>
            <td style="padding:10px; font-weight:600;">Priority</td>
            <td style="padding:10px;">
              <span style="${badgeStyle(priorityColor)}">${lead.priority}</span>
            </td>
          </tr>
        </table>
        <p>Please review and assign this lead to an agent at the earliest.</p>
      </div>
      <div style="${footerStyle}">
        <p>Property Dealer CRM © ${new Date().getFullYear()} | Pakistan</p>
      </div>
    </div>
  `;
}

// ─── Lead Assignment Email Template ───
export function assignmentEmailTemplate(data: {
  agentName: string;
  leadName: string;
  leadEmail: string;
  leadPhone: string;
  propertyInterest: string;
  budget: number;
  priority: string;
}) {
  const priorityColor =
    data.priority === "High"
      ? "#ef4444"
      : data.priority === "Medium"
      ? "#f59e0b"
      : "#22c55e";

  return `
    <div style="${baseStyle}">
      <div style="${headerStyle}">
        <h1 style="margin:0; font-size:24px;">📋 Lead Assignment</h1>
        <p style="margin:8px 0 0; opacity:0.9;">Property Dealer CRM System</p>
      </div>
      <div style="${bodyStyle}">
        <p>Hello <strong>${data.agentName}</strong>,</p>
        <p>A new lead has been assigned to you. Here are the details:</p>
        <table style="width:100%; border-collapse:collapse; margin:20px 0;">
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600; width:40%;">Lead Name</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">${data.leadName}</td>
          </tr>
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600;">Email</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">${data.leadEmail}</td>
          </tr>
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600;">Phone</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">${data.leadPhone}</td>
          </tr>
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600;">Property Interest</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">${data.propertyInterest}</td>
          </tr>
          <tr>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0; font-weight:600;">Budget</td>
            <td style="padding:10px; border-bottom:1px solid #e2e8f0;">PKR ${(data.budget / 1000000).toFixed(1)}M</td>
          </tr>
          <tr>
            <td style="padding:10px; font-weight:600;">Priority</td>
            <td style="padding:10px;">
              <span style="${badgeStyle(priorityColor)}">${data.priority}</span>
            </td>
          </tr>
        </table>
        <p>Please follow up with this lead as soon as possible.</p>
        <p style="margin-top:20px;">
          <a href="https://wa.me/${data.leadPhone.replace(/[^0-9]/g, "")}" 
             style="display:inline-block; padding:12px 24px; background:#25D366; color:white; 
                    text-decoration:none; border-radius:8px; font-weight:600;">
            💬 Chat on WhatsApp
          </a>
        </p>
      </div>
      <div style="${footerStyle}">
        <p>Property Dealer CRM © ${new Date().getFullYear()} | Pakistan</p>
      </div>
    </div>
  `;
}

// ─── Send Email Function ───
export async function sendEmail(
  to: string,
  subject: string,
  html: string
): Promise<boolean> {
  // If email credentials are not configured, skip sending
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log(`[Email] Skipping email (no credentials configured): ${subject} → ${to}`);
    return false;
  }

  try {
    await transporter.sendMail({
      from: `"Property Dealer CRM" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`[Email] Sent successfully: ${subject} → ${to}`);
    return true;
  } catch (error) {
    console.error("[Email] Failed to send:", error);
    return false;
  }
}
