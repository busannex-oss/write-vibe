import React from "react";
import { Link } from "react-router-dom";
import { BarChart2, ExternalLink, Package } from "lucide-react";

const LINKS = [
  { label: "Health check", path: "/BookHealthCheck", icon: BarChart2 },
  { label: "Distribute", path: "/DistributionDashboard", icon: Package },
  { label: "View site", path: "/BookWebsite", icon: ExternalLink },
];

export default function EditorBookLinks({ bookId }) {
  return (
    <div className="border-t border-white/10 pt-2">
      {LINKS.map(({ label, path, icon: Icon }) => (
        <Link key={path} to={`${path}?id=${bookId}`}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/5 hover:text-white">
          <Icon className="h-4 w-4 shrink-0" />{label}
        </Link>
      ))}
    </div>
  );
}