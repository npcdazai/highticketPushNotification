import { useState } from "react";
import NotificationGroupsList from "./NotificationGroupsList";
import GroupMembersPicker from "./GroupMembersPicker";

// Lightweight in-panel router for the group screens, standing in for
// react-router's /group and /group/create routes.
export default function NotificationGroups({ settings, hasCreds }) {
  // null = list, { id, title } = add-users picker
  const [target, setTarget] = useState(null);

  if (target) {
    return (
      <GroupMembersPicker
        settings={settings}
        groupId={target.id}
        name={target.title}
        onDone={() => setTarget(null)}
        onCancel={() => setTarget(null)}
      />
    );
  }

  return (
    <NotificationGroupsList
      settings={settings}
      hasCreds={hasCreds}
      onAddUsers={(group) => setTarget(group)}
    />
  );
}
