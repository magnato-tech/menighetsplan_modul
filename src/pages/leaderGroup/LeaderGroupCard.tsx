import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useLeaderGroupDetail } from "../../hooks/useAppHooks";
import { useTimedMessage } from "../../hooks/useTimedMessage";
import { HusfellesskapView } from "../../components/HusfellesskapView";
import { GroupChat } from "../../components/GroupChat";
import { GroupRoleBar, GroupRoleBadge } from "./GroupRoleBar";
import { GroupMetaForm } from "./GroupMetaForm";
import { GroupScheduleCard } from "./GroupScheduleCard";
import { GroupActivities } from "./GroupActivities";
import { GroupMembers } from "./GroupMembers";
import { useMinSideModules } from "../../hooks/useMinSideModules";
import { minSideFrameClass } from "../../utils/minSideFrame";
import { PC_CARD, PC_COLUMNS, PC_HEADING, pcTab } from "../../utils/pcColumns";
import {
  ArrowLeft,
  Users,
  Calendar,
  Edit2,
  Check,
  MessageSquare,
  AlertTriangle,
} from "lucide-react";

export type LeaderGroupTab = "aktiviteter" | "chat" | "medlemmer";

interface LeaderGroupCardProps {
  groupId: string;
  /** In a popup over another view: no page frame, and no link that would leave the view. */
  inPopup?: boolean;
  initialTab?: LeaderGroupTab;
}

/**
 * The group card a leader sees at /gruppe/:groupId: activities, group chat and members. The
 * page and the popup from «Bemanning» both show this.
 */
export const LeaderGroupCard: React.FC<LeaderGroupCardProps> = ({ groupId, inPopup = false, initialTab }) => {
  const detail = useLeaderGroupDetail(groupId);
  const { group, hasAccess, hasLeaderAccess, currentUser, members, messages } = detail;

  // Editing state for group basic metadata
  const [isEditingMeta, setIsEditingMeta] = useState(false);

  // Which parts of Min side are on (see utils/minSideModules.ts)
  const { isOn } = useMinSideModules();
  const chatOn = isOn("gruppechat");
  const husfellesskapOn = isOn("husfellesskap");

  // Room Tab for non-husgruppe: 'aktiviteter' | 'chat' | 'medlemmer'. Chat that is off opens activities instead.
  const [chosenRoomTab, setActiveRoomTab] = useState<LeaderGroupTab>(initialTab || "aktiviteter");
  const activeRoomTab: LeaderGroupTab = !chatOn && chosenRoomTab === "chat" ? "aktiviteter" : chosenRoomTab;
  // On the page, PC (lg) shows the three sections side by side instead of the tabs. The popup keeps the tabs.
  const columns = !inPopup;

  useEffect(() => {
    if (initialTab) {
      setActiveRoomTab(initialTab);
    }
  }, [initialTab]);

  const [actionFeedback, showToast] = useTimedMessage<string>();

  // The popup is the frame itself, so the page's frame is left out there
  const frame = inPopup
    ? "w-full bg-slate-50"
    : minSideFrameClass("wide");
  // The page has a back link; the popup shows only the role
  const topRow = inPopup ? (
    <div className="flex items-center">
      <GroupRoleBadge detail={detail} />
    </div>
  ) : (
    <GroupRoleBar detail={detail} />
  );

  // If group not found or unauthorized
  if (!group || !hasAccess) {
    return (
      <div className={frame}>
        <div className="p-8 text-center space-y-4">
          <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto text-amber-600 border border-amber-200">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 id="group-card-title" className="text-base font-bold text-slate-800">
              Ingen tilgang til gruppen
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
              {!group
                ? "Gruppen ble ikke funnet."
                : `Du har ikke tilgang til denne gruppen. ${currentUser.name} er ikke registrert som deltaker eller leder for ${group.name}.`}
            </p>
          </div>
          {!inPopup && (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/minside"
                id="btn-back-to-home"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
              >
                <ArrowLeft className="w-4 h-4" />
                Tilbake til Min side
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  // A house group is shown as a house group only while Husfellesskap is on; otherwise as any group
  if (group.category === "husgruppe" && husfellesskapOn) {
    return (
      <div className={frame}>
        {/* Header & Breadcrumb */}
        <div className="bg-white px-5 pt-4 pb-3 border-b border-slate-100 space-y-2">
          {topRow}
          {inPopup && (
            <h1 id="group-card-title" className="text-lg font-bold text-slate-900 pt-1">
              {group.name}
            </h1>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <HusfellesskapView groupId={group.id} columns={!inPopup} />
        </div>
      </div>
    );
  }

  return (
    <div className={frame}>
      {/* Header: back link, group name and edit button in one row */}
      <div className="bg-white px-4 py-3 border-b border-slate-100 flex items-center gap-2">
        {!inPopup && (
          <Link
            to={hasLeaderAccess ? "/minside?view=grupper" : "/minside"}
            id={hasLeaderAccess ? "btn-back-to-leader-nav" : "btn-back-to-home-nav"}
            aria-label={hasLeaderAccess ? "Mine grupper" : "Min side"}
            className="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
        )}
        <h1 id="group-card-title" className="flex-1 min-w-0 text-lg font-bold text-slate-900">{group.name}</h1>
        {hasLeaderAccess && !isEditingMeta && (
          <button
            type="button"
            id="btn-edit-group-meta"
            onClick={() => setIsEditingMeta(true)}
            aria-label="Rediger gruppen"
            title="Rediger gruppen"
            className="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Tabs Navigation: Aktiviteter, Chat, Deltakere */}
      <div
        className={`px-4 pt-3 pb-2 bg-slate-50 border-b border-slate-200/60 flex items-center gap-1.5 overflow-x-auto ${columns ? "lg:hidden" : ""}`}
      >
        <button
          type="button"
          id="tab-btn-group-aktiviteter"
          onClick={() => setActiveRoomTab("aktiviteter")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
            activeRoomTab === "aktiviteter"
              ? "bg-white text-emerald-800 shadow-2xs border border-slate-200"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
          <span>Aktiviteter</span>
        </button>

        {chatOn && (
          <button
            type="button"
            id="tab-btn-group-chat"
            aria-label="Gruppechat"
            onClick={() => setActiveRoomTab("chat")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap relative ${
              activeRoomTab === "chat"
                ? "bg-white text-emerald-800 shadow-2xs border border-slate-200"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>Chat</span>
            {messages.length > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200/60">
                {messages.length}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          id="tab-btn-group-medlemmer"
          aria-label={`Deltakere (${members.length})`}
          onClick={() => setActiveRoomTab("medlemmer")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
            activeRoomTab === "medlemmer"
              ? "bg-white text-emerald-800 shadow-2xs border border-slate-200"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          <Users className="w-3.5 h-3.5 text-slate-500" />
          <span>{members.length}</span>
        </button>
      </div>

      {/* Toast feedback */}
      {actionFeedback && (
        <div
          id="group-card-toast"
          className="mx-5 mt-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm animate-in fade-in"
        >
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      <div className="p-3 sm:p-5 space-y-4">

        {isEditingMeta && (
          <>
            <GroupMetaForm detail={detail} group={group} showToast={showToast} onClose={() => setIsEditingMeta(false)} />
            <GroupScheduleCard detail={detail} group={group} showToast={showToast} />
          </>
        )}

        {/* Activities and members stay mounted while hidden, so filters are still there after a look at another tab. */}
        <div className={columns ? PC_COLUMNS : undefined}>
          <div
            id="section-group-aktiviteter-tab"
            className={`space-y-6 ${columns ? pcTab(activeRoomTab === "aktiviteter") : ""}`}
            hidden={!columns && activeRoomTab !== "aktiviteter"}
          >
            <GroupActivities detail={detail} showToast={showToast} />
          </div>

          {columns ? (
            // PC: chat (when on) above members, in the right column
            <div className="space-y-6">
              {chatOn && (
                <div
                  id="section-group-chat-tab"
                  className={`space-y-4 ${PC_CARD} ${pcTab(activeRoomTab === "chat")}`}
                >
                  <h2 className={PC_HEADING}>Gruppechat</h2>
                  <GroupChat groupId={group.id} />
                </div>
              )}

              <div
                id="section-group-medlemmer-tab"
                className={`space-y-4 ${PC_CARD} ${pcTab(activeRoomTab === "medlemmer")}`}
              >
                <h2 className={PC_HEADING}>Deltakere ({members.length})</h2>
                <GroupMembers detail={detail} group={group} showToast={showToast} />
              </div>
            </div>
          ) : (
            <>
              {/* TAB 2: CHAT */}
              {activeRoomTab === "chat" && (
                <div id="section-group-chat-tab" className="space-y-4">
                  <GroupChat groupId={group.id} />
                </div>
              )}

              <div id="section-group-medlemmer-tab" className="space-y-4" hidden={activeRoomTab !== "medlemmer"}>
                <GroupMembers detail={detail} group={group} showToast={showToast} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
