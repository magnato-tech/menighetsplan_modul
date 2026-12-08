import React from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { MinSideFrame } from "../components/minSide/MinSideFrame";
import { PersonOverviewBoard } from "../components/PersonOverviewBoard";
import { useFirebase } from "../context/FirebaseDataContext";
import { isAdministrator, leadsAGroup } from "../utils/session";

export const LeaderPersonOverviewPage: React.FC = () => {
  const { currentUser, groups } = useFirebase();
  const isAdmin = isAdministrator(currentUser);
  const isLeader = leadsAGroup(currentUser, groups);

  if (!isAdmin && !isLeader) {
    return (
      <MinSideFrame width="wide">
        <div className="p-8 text-center space-y-4">
          <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto text-amber-600 border border-amber-200">
            <AlertTriangle className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-base font-bold text-slate-900">Personoversikt krever gruppeledertilgang</h1>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Denne siden er bare tilgjengelig for gruppeledere, nestledere og administratorer.
            </p>
          </div>
          <Link
            to="/minside"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Tilbake til Min side</span>
          </Link>
        </div>
      </MinSideFrame>
    );
  }

  return (
    <MinSideFrame width="wide" className="p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <Link
          to="/minside?view=grupper"
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Tilbake til Mine grupper</span>
        </Link>
      </div>
      <PersonOverviewBoard mode={isAdmin ? "admin" : "leader"} theme="minside" />
    </MinSideFrame>
  );
};
