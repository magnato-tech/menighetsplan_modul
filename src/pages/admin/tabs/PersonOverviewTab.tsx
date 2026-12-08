import React from "react";
import { PersonOverviewBoard } from "../../../components/PersonOverviewBoard";
import type { ShowFeedback } from "../studio";

interface PersonOverviewTabProps {
  showFeedback?: ShowFeedback;
}

export const PersonOverviewTab: React.FC<PersonOverviewTabProps> = ({ showFeedback }) => {
  return <PersonOverviewBoard mode="admin" theme="studio" showFeedback={showFeedback} />;
};
