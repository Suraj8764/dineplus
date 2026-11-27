"use client";

import { useState } from "react";
import { Save, Mail } from "lucide-react";

interface StaffMember {
  _id: string;
  name: string;
  email: string;
  role: string;
  title?: string;
  isActive: boolean;
}

interface RestaurantInfo {
  _id: string;
  name: string;
  email: string;
  phone: string;
}

interface StaffSettingsProps {
  staff: StaffMember[];
  restaurant: RestaurantInfo | null;
  currentUserRole: string;
}

const ROLE_BADGES: Record<string, { bg: string; color: string }> = {
  owner: { bg: "#ffdbcf", color: "#a03400" },
  manager: { bg: "#bceecb", color: "#346247" },
  kitchen: { bg: "#e9e1df", color: "#635d5c" },
  waiter: { bg: "#e6dedc", color: "#4b4644" },
};

export default function StaffSettings({ staff, restaurant, currentUserRole }: StaffSettingsProps) {
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [inviteRole, setInviteRole] = useState<string>("waiter");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviting(true);
    setInviteError("");
    setInviteSuccess("");
    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, name: inviteName, role: inviteRole, password: invitePassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setInviteError(data.error ?? "Failed to create staff member");
      } else {
        setInviteSuccess(`Staff member ${inviteName} created successfully`);
        setInviteEmail("");
        setInviteName("");
        setInvitePassword("");
      }
    } catch {
      setInviteError("Network error");
    } finally {
      setInviting(false);
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8" style={{ background: "var(--stitch-surface)" }}>
      <div>
        <h1
          className="text-2xl font-bold"
          style={{ fontFamily: "var(--font-playfair)", color: "var(--stitch-on-surface)" }}
        >
          Staff & Settings
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--stitch-on-surface-variant)" }}>
          Manage your team members and restaurant settings
        </p>
      </div>

      {/* Restaurant Info */}
      {restaurant && (
        <section
          className="rounded-2xl border p-6 space-y-4"
          style={{ background: "var(--stitch-surface-container-low)", borderColor: "var(--stitch-outline-variant)" }}
        >
          <h2 className="text-base font-bold" style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}>
            Restaurant Info
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                Restaurant Name
              </label>
              <input
                defaultValue={restaurant.name}
                className="w-full px-3 py-2 rounded-xl border text-sm"
                style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
                readOnly
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                Contact Email
              </label>
              <input
                defaultValue={restaurant.email}
                className="w-full px-3 py-2 rounded-xl border text-sm"
                style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
                readOnly
              />
            </div>
          </div>
        </section>
      )}

      {/* Staff list */}
      <section>
        <h2
          className="text-base font-bold mb-4"
          style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}
        >
          Team Members ({staff.length})
        </h2>
        <div className="space-y-3">
          {staff.map((member) => {
            const badge = ROLE_BADGES[member.role] ?? ROLE_BADGES.waiter;
            return (
              <div
                key={member._id}
                className="rounded-2xl border p-4 flex items-center gap-4"
                style={{
                  background: "var(--stitch-surface-container-low)",
                  borderColor: "var(--stitch-outline-variant)",
                  opacity: member.isActive ? 1 : 0.6,
                }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                  style={{ background: "var(--stitch-primary)", color: "var(--stitch-on-primary)" }}
                >
                  {member.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold" style={{ color: "var(--stitch-on-surface)" }}>
                    {member.name}
                    {member.title && <span className="text-xs font-normal ml-2" style={{ color: "var(--stitch-on-surface-variant)" }}>· {member.title}</span>}
                  </p>
                  <p className="text-xs" style={{ color: "var(--stitch-on-surface-variant)" }}>
                    <Mail className="w-3 h-3 inline mr-1" />{member.email}
                  </p>
                </div>
                <span
                  className="px-3 py-1 rounded-full text-xs font-semibold capitalize"
                  style={{ background: badge.bg, color: badge.color }}
                >
                  {member.role}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add staff */}
      {(currentUserRole === "owner" || currentUserRole === "restaurant_admin" || currentUserRole === "manager") && (
        <section
          className="rounded-2xl border p-6"
          style={{ background: "var(--stitch-surface-container-low)", borderColor: "var(--stitch-outline-variant)" }}
        >
          <h2 className="text-base font-bold mb-4" style={{ color: "var(--stitch-on-surface)", fontFamily: "var(--font-playfair)" }}>
            Add Staff Member
          </h2>
          <form onSubmit={handleInvite} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                  Name
                </label>
                <input
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  required
                  placeholder="Full name"
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                  style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                  Email
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                  placeholder="email@restaurant.com"
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                  style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                  Password
                </label>
                <input
                  type="password"
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                  required
                  placeholder="At least 10 characters with letters and numbers"
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                  style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wider" style={{ color: "var(--stitch-on-surface-variant)" }}>
                  Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                  style={{ background: "var(--stitch-surface-container)", borderColor: "var(--stitch-outline-variant)", color: "var(--stitch-on-surface)" }}
                >
                  <option value="waiter">Waiter</option>
                  <option value="kitchen">Kitchen</option>
                  <option value="manager">Manager</option>
                </select>
              </div>
            </div>

            {inviteError && (
              <p className="text-sm px-3 py-2 rounded-lg" style={{ color: "var(--stitch-error)", background: "var(--stitch-error-container)" }}>
                {inviteError}
              </p>
            )}
            {inviteSuccess && (
              <p className="text-sm px-3 py-2 rounded-lg" style={{ color: "var(--stitch-tertiary)", background: "var(--stitch-tertiary-container)" }}>
                {inviteSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={inviting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60"
              style={{ background: "var(--stitch-primary)", color: "var(--stitch-on-primary)" }}
            >
              <Save className="w-4 h-4" />
              {inviting ? "Creating…" : "Add Staff Member"}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
