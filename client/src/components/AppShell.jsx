import { useEffect, useRef, useState } from "react";
import ApiStatusIndicator from "./ApiStatusIndicator";
import Dashboard from "./Dashboard";
import Button from "./Button";
import PlacementDrivesPage from "./PlacementDrivesPage";
import Sidebar from "./Sidebar";
import StudentProfilePage from "./StudentProfilePage";
import useToast from "./useToast";
import { WORKSPACE_PAGES } from "./workspacePages";

function AppShell() {
  const [activePageId, setActivePageId] = useState("dashboard");
  const [driveCreateRequest, setDriveCreateRequest] = useState(0);
  const [profileHasUnsavedChanges, setProfileHasUnsavedChanges] =
    useState(false);
  const [profileSaveInProgress, setProfileSaveInProgress] = useState(false);
  const [pendingPageId, setPendingPageId] = useState(null);
  const profileSaveInProgressRef = useRef(false);
  const { showToast } = useToast();

  function activatePage(pageId) {
    if (pageId === activePageId) {
      return;
    }

    const nextPage = WORKSPACE_PAGES.find((page) => page.id === pageId);
    if (!nextPage) {
      return;
    }

    if (pageId !== "drives") {
      setDriveCreateRequest(0);
    }
    setActivePageId(pageId);
    showToast(`${nextPage.label} opened.`);
  }

  function navigateTo(pageId) {
    if (pageId === activePageId) {
      return;
    }
    if (
      activePageId === "profile" &&
      profileSaveInProgressRef.current
    ) {
      showToast("Wait for the profile save to finish before navigating.");
      return;
    }
    if (activePageId === "profile" && profileHasUnsavedChanges) {
      setPendingPageId(pageId);
      return;
    }
    activatePage(pageId);
  }

  function discardProfileAndNavigate() {
    if (!pendingPageId || profileSaveInProgressRef.current) {
      return;
    }
    const nextPageId = pendingPageId;
    setProfileHasUnsavedChanges(false);
    setPendingPageId(null);
    activatePage(nextPageId);
  }

  function setProfileSaving(isSaving) {
    profileSaveInProgressRef.current = isSaving;
    setProfileSaveInProgress(isSaving);
  }

  function cancelProfileNavigation() {
    if (!profileSaveInProgressRef.current) {
      setPendingPageId(null);
    }
  }

  function requestDriveCreation() {
    setActivePageId("drives");
    setDriveCreateRequest((request) => request + 1);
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
        <main
          className={`workspace-main${activePageId === "dashboard" ? " workspace-main--dashboard" : ""}`}
          id="main-content"
          tabIndex="-1"
        >
          {activePageId === "dashboard" ? (
            <Dashboard
              onNavigate={navigateTo}
              onAddDrive={requestDriveCreation}
            />
          ) : activePageId === "drives" ? (
            <PlacementDrivesPage
              createDriveRequest={driveCreateRequest}
            />
          ) : activePageId === "profile" ? (
            <StudentProfilePage
              onDirtyChange={setProfileHasUnsavedChanges}
              onSavingChange={setProfileSaving}
            />
          ) : (
            <Dashboard
              onNavigate={navigateTo}
              onAddDrive={requestDriveCreation}
            />
          )}
        </main>
        <footer className="workspace-footer">
          <span>PlaceTrack</span>
          <span>Thoughtful tools for the campus journey</span>
        </footer>
      </div>
      {pendingPageId ? (
        <ProfileDiscardDialog
          isSaving={profileSaveInProgress}
          onCancel={cancelProfileNavigation}
          onDiscard={discardProfileAndNavigate}
        />
      ) : null}
    </div>
  );
}

function ProfileDiscardDialog({ isSaving, onCancel, onDiscard }) {
  const dialogRef = useRef(null);
  const previousFocus = useRef(null);

  useEffect(() => {
    previousFocus.current = document.activeElement;
    dialogRef.current?.querySelector("button")?.focus();
    return () => previousFocus.current?.focus?.();
  }, []);

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (!isSaving) {
        onCancel();
      }
      return;
    }
    if (event.key !== "Tab") {
      return;
    }
    const buttons = Array.from(
      dialogRef.current?.querySelectorAll("button:not(:disabled)") ?? []
    );
    if (buttons.length === 0) {
      event.preventDefault();
      return;
    }
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="profile-discard-backdrop">
      <section
        className="profile-discard-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="profile-discard-title"
        aria-describedby="profile-discard-description"
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <p className="profile-kicker">Unsaved profile changes</p>
        <h2 id="profile-discard-title">Leave without saving?</h2>
        <p id="profile-discard-description">
          Your latest profile edits will be discarded. Saved profile details
          and eligibility remain unchanged.
        </p>
        <div className="profile-discard-dialog__actions">
          <Button
            variant="quiet"
            type="button"
            disabled={isSaving}
            onClick={onCancel}
          >
            Stay on profile
          </Button>
          <Button
            variant="danger"
            type="button"
            disabled={isSaving}
            onClick={onDiscard}
          >
            Discard changes
          </Button>
        </div>
      </section>
    </div>
  );
}

export default AppShell;
