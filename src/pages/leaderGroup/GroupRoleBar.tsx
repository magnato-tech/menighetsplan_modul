import React from "react";
import { Link } from "react-router-dom";
import { LeaderGroupDetail } from "./leaderGroupDetail";
import {
  ArrowLeft,
  Users,
} from "lucide-react";

interface GroupRoleBarProps {
  detail: LeaderGroupDetail;
}

export const GroupRoleBar: React.FC<GroupRoleBarProps> = ({ detail }) => {
  const { hasLeaderAccess } = detail;

  return (
    <div className="flex items-center justify-between">
      {hasLeaderAccess ? (
        <Link
          to="/minside?view=grupper"
          id="btn-back-to-leader-nav"
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Mine grupper</span>
        </Link>
      ) : (
        <Link
          to="/minside"
          id="btn-back-to-home-nav"
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Min side</span>
        </Link>
      )}
      <div className="flex items-center gap-2">
        {hasLeaderAccess && (
          <Link
            to="/leder/personoversikt"
            id="btn-leader-person-overview"
            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 transition-colors"
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Personoversikt</span>
          </Link>
        )}
        <GroupRoleBadge detail={detail} />
      </div>
    </div>
  );
};

/** The role of the reader in the group. Shown on its own in the popup, where there is no back link. */
export const GroupRoleBadge: React.FC<GroupRoleBarProps> = ({ detail }) => {
  const { isLeader, isDeputy, isAdmin } = detail;

  return (
    <span
      className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
        isLeader
          ? "bg-emerald-100 text-emerald-800"
          : isDeputy
          ? "bg-blue-100 text-blue-800"
          : isAdmin
          ? "bg-indigo-100 text-indigo-800"
          : "bg-slate-100 text-slate-700"
      }`}
    >
      {isLeader ? "Gruppeleder" : isDeputy ? "Nestleder" : isAdmin ? "Admin" : "Deltaker"}
    </span>
  );
};
