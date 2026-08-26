import { Bell, Download, Flag } from 'lucide-react';
import React from 'react';

export interface AgentActiveHeaderActionsProps {
  isDownloadingLetter: boolean;
  onDownloadCommissionLetter: () => void;
  onSendReminder: () => void;
  onEscalateCase: () => void;
  outlineActionClassName: string;
}

/**
 * Header actions for Agent Active subscriber detail:
 * Commission Letter, Send Reminder, and Escalate Case.
 */
const AgentActiveHeaderActions: React.FC<AgentActiveHeaderActionsProps> = ({
  isDownloadingLetter,
  onDownloadCommissionLetter,
  onSendReminder,
  onEscalateCase,
  outlineActionClassName,
}) => (
  <>
    <button
      type="button"
      onClick={onDownloadCommissionLetter}
      disabled={isDownloadingLetter}
      className={outlineActionClassName}
    >
      <Download className="h-4 w-4" />
      Commission Letter
    </button>
    <button type="button" onClick={onSendReminder} className={outlineActionClassName}>
      <Bell className="h-4 w-4" />
      Send Reminder
    </button>
    <button type="button" onClick={onEscalateCase} className={outlineActionClassName}>
      <Flag className="h-4 w-4" />
      Escalate Case
    </button>
  </>
);

export default AgentActiveHeaderActions;
