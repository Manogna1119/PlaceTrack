import { useCallback, useEffect, useRef, useState } from "react";
import apiClient, { getApiErrorMessage } from "../api/api";
import Button from "./Button";
import Icon from "./Icon";
import PageHeader from "./PageHeader";
import PathIllustration from "./PathIllustration";
import PlacementDriveCard from "./PlacementDriveCard";
import useToast from "./useToast";

function getErrorMessage(error) {
  if (error?.isAxiosError) {
    return getApiErrorMessage(error);
  }
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}

function PlacementDrivesPage() {
  const [drives, setDrives] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [now, setNow] = useState(null);
  const [pendingDriveIds, setPendingDriveIds] = useState(() => new Set());
  const requestId = useRef(0);
  const mutationLocks = useRef(new Set());
  const { showToast } = useToast();

  const loadDrives = useCallback(async (showLoading = true) => {
    const currentRequestId = ++requestId.current;
    if (showLoading) {
      setIsLoading(true);
      setErrorMessage("");
    }

    try {
      const response = await apiClient.get("/drives", {
        params: { sort: "deadline" },
      });
      if (
        response.data?.success !== true ||
        !Array.isArray(response.data?.data)
      ) {
        throw new Error("The API returned placement drives in an unexpected format.");
      }

      if (currentRequestId === requestId.current) {
        setDrives(response.data.data);
        setErrorMessage("");
        setIsLoading(false);
      }
    } catch (error) {
      if (currentRequestId === requestId.current) {
        setErrorMessage(getErrorMessage(error));
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let isActive = true;
    const timeoutId = window.setTimeout(() => setNow(Date.now()), 0);
    const intervalId = window.setInterval(() => setNow(Date.now()), 30_000);
    Promise.resolve().then(() => {
      if (isActive) {
        loadDrives(false);
      }
    });

    return () => {
      isActive = false;
      requestId.current += 1;
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [loadDrives]);

  async function updateDrive(drive, operation, successMessage, errorPrefix) {
    if (mutationLocks.current.has(drive._id)) {
      return;
    }

    mutationLocks.current.add(drive._id);
    setPendingDriveIds((current) => new Set(current).add(drive._id));

    try {
      const response = await operation();
      const updatedDrive = response.data?.data;
      if (
        response.data?.success !== true ||
        !updatedDrive ||
        String(updatedDrive._id) !== drive._id
      ) {
        throw new Error("The API returned an unexpected drive update response.");
      }

      setDrives((current) =>
        current.map((item) =>
          item._id === drive._id
            ? {
                ...item,
                ...updatedDrive,
                eligibility: item.eligibility,
                deadlineStatus: item.deadlineStatus,
              }
            : item
        )
      );
      showToast(successMessage);
    } catch (error) {
      showToast(`${errorPrefix}: ${getErrorMessage(error)}`);
    } finally {
      mutationLocks.current.delete(drive._id);
      setPendingDriveIds((current) => {
        const next = new Set(current);
        next.delete(drive._id);
        return next;
      });
    }
  }

  function markAsRegistered(drive) {
    return updateDrive(
      drive,
      () =>
        apiClient.put(`/drives/${drive._id}`, {
          applicationStatus: "Registered",
        }),
      `Marked ${drive.companyName} as registered.`,
      `Could not register for ${drive.companyName}`
    );
  }

  function updateRound(drive, round, result) {
    if (round.result === result) {
      return Promise.resolve();
    }

    return updateDrive(
      drive,
      () =>
        apiClient.patch(
          `/drives/${drive._id}/rounds/${round._id}`,
          { result }
        ),
      `Updated ${round.name} to ${result}.`,
      `Could not update ${round.name}`
    );
  }

  return (
    <div className="placement-drives-page">
      <PageHeader
        eyebrow="Explore opportunities"
        title="Placement Drives"
        description="Review eligibility, keep registration deadlines in sight, and track each recruitment round."
        actions={
          <Button
            variant="quiet"
            type="button"
            onClick={() => loadDrives()}
            disabled={isLoading}
            aria-label="Refresh placement drives"
          >
            <Icon name="refresh" />
            Refresh
          </Button>
        }
      />

      {isLoading ? (
        <DriveListLoading />
      ) : errorMessage ? (
        <section className="drive-load-error" role="alert">
          <div>
            <h2>Placement drives couldn’t be loaded.</h2>
            <p>{errorMessage}</p>
          </div>
          <Button
            variant="primary"
            type="button"
            onClick={() => loadDrives()}
          >
            <Icon name="refresh" />
            Try again
          </Button>
        </section>
      ) : drives.length > 0 ? (
        <>
          <p className="drive-list-summary" role="status">
            {drives.length} {drives.length === 1 ? "drive" : "drives"}
          </p>
          <section className="drive-list" aria-label="Placement drives">
            {drives.map((drive) => (
              <PlacementDriveCard
                key={drive._id}
                drive={drive}
                now={now}
                isUpdating={pendingDriveIds.has(drive._id)}
                onMarkRegistered={markAsRegistered}
                onRoundResultChange={(round, result) =>
                  updateRound(drive, round, result)
                }
              />
            ))}
          </section>
        </>
      ) : (
        <section className="drive-empty-state">
          <div className="drive-empty-state__copy">
            <p className="drive-section__eyebrow">Your opportunities</p>
            <h2>No placement drives yet</h2>
            <p>
              Placement opportunities will appear here with their eligibility
              requirements, deadlines, and recruitment rounds.
            </p>
          </div>
          <PathIllustration />
        </section>
      )}
    </div>
  );
}

function DriveListLoading() {
  return (
    <section className="drive-list drive-list--loading" aria-busy="true">
      <span className="visually-hidden">Loading placement drives</span>
      {Array.from({ length: 4 }, (_, index) => (
        <div className="drive-card-skeleton skeleton" key={index} />
      ))}
    </section>
  );
}

export default PlacementDrivesPage;
