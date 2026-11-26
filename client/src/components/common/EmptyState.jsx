import React from 'react';
import { FileText } from 'lucide-react';

const EmptyState = ({
  icon: Icon = FileText,
  title = 'No items found',
  description = 'There are no items to display at this moment.',
  action = null
}) => {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={44} strokeWidth={1.5} />
      </div>
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-desc">{description}</p>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
};

export default EmptyState;
