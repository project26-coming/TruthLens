import { useEffect, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import {
  Users,
  ScanEye,
  Type,
  Link2,
  Image as ImageIcon,
} from "lucide-react";

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [checks, setChecks] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAdminData = async () => {
      try {
        const [statsRes, usersRes, checksRes] = await Promise.all([
          api.get("/admin/stats"),
          api.get("/admin/users"),
          api.get("/admin/checks"),
        ]);

        setStats(statsRes.data);
        setUsers(usersRes.data);
        setChecks(checksRes.data);
      } catch (e) {
        setError(formatApiError(e));
      }
    };

    loadAdminData();
  }, []);

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="text-[var(--tl-red)]">
          {error}
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="font-mono text-sm text-neutral-500">
          Loading admin dashboard...
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: "Total users",
      value: stats.total_users,
      icon: Users,
    },
    {
      label: "Total checks",
      value: stats.total_checks,
      icon: ScanEye,
    },
    {
      label: "Text checks",
      value: stats.text_checks,
      icon: Type,
    },
    {
      label: "URL checks",
      value: stats.url_checks,
      icon: Link2,
    },
    {
      label: "Image checks",
      value: stats.image_checks,
      icon: ImageIcon,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-10 py-12">
      <div className="overline">Administration</div>

      <h1 className="font-display font-extrabold text-4xl md:text-5xl tracking-tight mt-3">
        Admin dashboard
      </h1>

      <p className="text-neutral-600 mt-4">
        Monitor TruthLens users and verification activity.
      </p>

      <div className="grid md:grid-cols-5 gap-4 mt-10">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.label}
              className="bg-white border border-[var(--tl-border)] p-6"
            >
              <Icon
                className="w-5 h-5 mb-6"
                strokeWidth={1.5}
              />

              <div className="font-display text-4xl font-extrabold">
                {card.value}
              </div>

              <div className="font-mono text-xs text-neutral-500 mt-2 uppercase tracking-wider">
                {card.label}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-14">
        <div className="overline">Users</div>

        <h2 className="font-display text-2xl font-bold mt-2">
          Registered users
        </h2>

        <div className="border border-[var(--tl-border)] bg-white mt-6 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-[var(--tl-border)] bg-neutral-50">
              <tr>
                <th className="p-4 text-xs font-mono uppercase">
                  Name
                </th>

                <th className="p-4 text-xs font-mono uppercase">
                  Email
                </th>

                <th className="p-4 text-xs font-mono uppercase">
                  Role
                </th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-[var(--tl-border)] last:border-0"
                >
                  <td className="p-4">
                    {user.name}
                  </td>

                  <td className="p-4 font-mono text-sm">
                    {user.email}
                  </td>

                  <td className="p-4">
                    <span className="text-xs font-mono uppercase">
                      {user.role || "user"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-14">
        <div className="overline">Activity</div>

        <h2 className="font-display text-2xl font-bold mt-2">
          Recent verification checks
        </h2>

        <div className="border border-[var(--tl-border)] bg-white mt-6">
          {checks.length === 0 && (
            <div className="p-6 text-neutral-500">
              No verification activity yet.
            </div>
          )}

          {checks.slice(0, 20).map((check) => (
            <div
              key={check.id}
              className="p-5 border-b border-[var(--tl-border)] last:border-0"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs uppercase">
                  {check.input_kind}
                </span>

                <span className="font-mono text-xs text-neutral-500">
                  {new Date(check.created_at).toLocaleString()}
                </span>
              </div>

              <div className="mt-3 text-sm text-neutral-700 truncate">
                {check.input_preview}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}