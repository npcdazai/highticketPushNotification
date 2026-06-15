import { useState } from "react";
import PushTemplatesList from "./PushTemplatesList";
import PushTemplateForm from "./PushTemplateForm";

// Lightweight in-panel router for the template screens, standing in for
// react-router's /push-notification, /push-notification/create and
// /push-notification/:id routes.
export default function PushTemplates({ settings, hasCreds }) {
  // null = list, "new" = create, <id> = edit
  const [screen, setScreen] = useState(null);

  if (screen === "new") {
    return (
      <PushTemplateForm
        settings={settings}
        hasCreds={hasCreds}
        id={null}
        onDone={() => setScreen(null)}
        onCancel={() => setScreen(null)}
      />
    );
  }

  if (screen) {
    return (
      <PushTemplateForm
        settings={settings}
        hasCreds={hasCreds}
        id={screen}
        onDone={() => setScreen(null)}
        onCancel={() => setScreen(null)}
      />
    );
  }

  return (
    <PushTemplatesList
      settings={settings}
      hasCreds={hasCreds}
      onCreate={() => setScreen("new")}
      onEdit={(id) => setScreen(id)}
    />
  );
}
