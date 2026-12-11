import { useState } from "react";
import ApiStatusIndicator from "./ApiStatusIndicator";
import PageHeader from "./PageHeader";
import Sidebar from "./Sidebar";
import useToast from "./useToast";
import WorkspacePlaceholder from "./WorkspacePlaceholder";
import { WORKSPACE_PAGES } from "./workspacePages";

function AppShell() {
  const [activePageId, setActivePageId] = useState("dashboard");
  const { showToast } = useToast();
  const activePage =
    WORKSPACE_PAGES.find((page) => page.id === activePageId) ??
    WORKSPACE_PAGES[0];

  function navigateTo(pageId) {
    if (pageId === activePageId) {
      return;
    }

    const nextPage = WORKSPACE_PAGES.find((page) => page.id === pageId);
    if (!nextPage) {
      return;
    }

    setActivePageId(pageId);
    showToast(`${nextPage.label} preview opened.`);
  }

  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Sidebar activePage={activePageId} onNavigate={navigateTo} />
      <div className="app-column">
        <header className="workspace-bar">
          <div className="workspace-bar__context">
            <span className="workspace-bar__overline">PlaceTrack / Workspace</span>
            <span className="workspace-bar__caption">
              A clearer view of what comes next
            </span>
          </div>
          <ApiStatusIndicator />
        </header>
        <main className="workspace-main" id="main-content" tabIndex="-1">
          <PageHeader
            eyebrow={activePage.eyebrow}
            title={activePage.title}
            description={activePage.description}
          />
          <WorkspacePlaceholder page={activePage} />
        </main>
        <footer className="workspace-footer">
          <span>PlaceTrack</span>
          <span>Thoughtful tools for the campus journey</span>
        </footer>
      </div>
    </div>
  );
}

export default AppShell;
