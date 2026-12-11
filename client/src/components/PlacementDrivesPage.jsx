import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import apiClient, { getApiErrorMessage } from "../api/api";
import Button from "./Button";
import DeleteDriveDialog from "./DeleteDriveDialog";
import DriveFormDrawer from "./DriveFormDrawer";
import Icon from "./Icon";
import PageHeader from "./PageHeader";
import PathIllustration from "./PathIllustration";
import PlacementDriveCard from "./PlacementDriveCard";
import useToast from "./useToast";

const INITIAL_FILTERS = {
  status: "",
  eligibility: "",
  deadlineStatus: "",
  sort: "deadline",
};

const APPLICATION_STATUSES = [
  "Not Registered",
  "Registered",
  "In Progress",
  "Selected",
  "Rejected",
  "Withdrawn",
];

function getErrorMessage(error) {
  if (error?.isAxiosError) {
    return getApiErrorMessage(error);
  }
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}

function hasActiveFilters(params) {
  return Boolean(
    params.search || params.status || params.eligibility || params.deadlineStatus
  );
}

function PlacementDrivesPage({ createDriveRequest = 0 }) {
  const [drives, setDrives] = useState([]);
  const [matchingCount, setMatchingCount] = useState(0);
  const [totalDriveCount, setTotalDriveCount] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [now, setNow] = useState(null);
  const [pendingDriveIds, setPendingDriveIds] = useState(() => new Set());
  const [pendingDeleteId, setPendingDeleteId] = useState("");
  const [isSavingForm, setIsSavingForm] = useState(false);
  const [formSession, setFormSession] = useState(() =>
    createDriveRequest > 0 ? { mode: "create", drive: null } : null
  );
  const [deleteDrive, setDeleteDrive] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const requestId = useRef(0);
  const mutationLocks = useRef(new Set());
  const totalCountKnown = useRef(false);
  const focusAfterDelete = useRef(null);
  const { showToast } = useToast();

  const queryParams = useMemo(() => {
    const params = { sort: filters.sort };
    const search = debouncedSearch.trim();
    if (search) params.search = search;
    if (filters.status) params.status = filters.status;
    if (filters.eligibility) params.eligibility = filters.eligibility;
    if (filters.deadlineStatus) {
      params.deadlineStatus = filters.deadlineStatus;
    }
    return params;
  }, [
    debouncedSearch,
    filters.deadlineStatus,
    filters.eligibility,
    filters.sort,
    filters.status,
  ]);
  const hasAnyFilterControl =
    Boolean(searchText.trim()) ||
    Boolean(filters.status) ||
    Boolean(filters.eligibility) ||
    Boolean(filters.deadlineStatus) ||
    filters.sort !== INITIAL_FILTERS.sort;

  const loadDrives = useCallback(
    async (params, showLoading = true, refreshTotal = false) => {
      const currentRequestId = ++requestId.current;
      if (showLoading) {
        setIsLoading(true);
        setErrorMessage("");
      }

      try {
        const shouldLoadTotal =
          refreshTotal ||
          !hasActiveFilters(params) ||
          !totalCountKnown.current;
        const filteredRequest = apiClient.get("/drives", { params });
        const totalRequest =
          shouldLoadTotal && hasActiveFilters(params)
            ? apiClient.get("/drives", {
                params: { sort: params.sort ?? "deadline" },
              })
            : null;
        const [response, totalResult] = await Promise.all([
          filteredRequest,
          totalRequest
            ? totalRequest.then(
                (totalResponse) => ({ status: "fulfilled", totalResponse }),
                (error) => ({ status: "rejected", error })
              )
            : null,
        ]);
        if (
          response.data?.success !== true ||
          !Array.isArray(response.data?.data) ||
          !Number.isInteger(response.data?.count) ||
          response.data.count < 0
        ) {
          throw new Error(
            "The API returned placement drives in an unexpected format."
          );
        }
        const totalResponse =
          totalResult?.status === "fulfilled"
            ? totalResult.totalResponse
            : null;
        const totalCountFailed =
          Boolean(totalResult && totalResult.status === "rejected") ||
          Boolean(
            totalResponse &&
              (totalResponse.data?.success !== true ||
                !Number.isInteger(totalResponse.data?.count) ||
                totalResponse.data.count < 0)
          );

        if (currentRequestId === requestId.current) {
          setDrives(response.data.data);
          setMatchingCount(response.data.count);
          if (totalResponse && !totalCountFailed) {
            totalCountKnown.current = true;
            setTotalDriveCount(totalResponse.data.count);
          } else if (shouldLoadTotal) {
            totalCountKnown.current = !totalCountFailed;
            setTotalDriveCount(
              totalCountFailed ? null : response.data.count
            );
          }
          setErrorMessage("");
          setIsLoading(false);
          if (totalCountFailed) {
            const countError =
              totalResult?.status === "rejected"
                ? getErrorMessage(totalResult.error)
                : "The API returned an unexpected total placement drive count.";
            totalCountKnown.current = false;
            setTotalDriveCount(null);
            showToast(
              `Filtered drives loaded, but the total count could not be refreshed: ${countError}`
            );
          }
        }
        return true;
      } catch (error) {
        if (currentRequestId === requestId.current) {
          setErrorMessage(getErrorMessage(error));
          setIsLoading(false);
        }
        return false;
      }
    },
    [showToast]
  );

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setDebouncedSearch(searchText),
      300
    );
    return () => {
      window.clearTimeout(timeoutId);
      requestId.current += 1;
    };
  }, [searchText]);

  useEffect(() => {
    let isActive = true;
    Promise.resolve().then(() => {
      if (isActive) {
        loadDrives(queryParams);
      }
    });
    return () => {
      isActive = false;
      requestId.current += 1;
    };
  }, [loadDrives, queryParams]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setNow(Date.now()), 0);
    const intervalId = window.setInterval(() => setNow(Date.now()), 30_000);

    return () => {
      requestId.current += 1;
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    const pendingFocus = focusAfterDelete.current;
    if (!pendingFocus) {
      return;
    }

    const targetCard = pendingFocus.driveId
      ? Array.from(document.querySelectorAll("[data-drive-id]")).find(
          (card) => card.dataset.driveId === pendingFocus.driveId
        )
      : null;
    const focusTarget =
      targetCard?.querySelector(
        'button[aria-label^="Edit "], button[aria-label^="Delete "]'
      ) ??
      document.querySelector('[aria-label="Refresh placement drives"]');
    focusTarget?.focus();
    focusAfterDelete.current = null;
  }, [drives]);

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

      showToast(successMessage);
      await loadDrives(queryParams, false, true);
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
          __v: drive.__v,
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
          { result, __v: drive.__v }
        ),
      `Updated ${round.name} to ${result}.`,
      `Could not update ${round.name}`
    );
  }

  async function saveDrive(payload) {
    const currentSession = formSession;
    const isEditing = currentSession?.mode === "edit";
    const driveId = currentSession?.drive?._id;
    const lockId = driveId ?? "new-drive";
    if (!currentSession || mutationLocks.current.has(lockId)) {
      return;
    }

    mutationLocks.current.add(lockId);
    setIsSavingForm(true);
    if (driveId) {
      setPendingDriveIds((current) => new Set(current).add(driveId));
    }

    try {
      const response = isEditing
        ? await apiClient.put(`/drives/${driveId}`, payload)
        : await apiClient.post("/drives", payload);
      const savedDrive = response.data?.data;
      if (
        response.data?.success !== true ||
        !savedDrive?._id ||
        (driveId && String(savedDrive._id) !== String(driveId))
      ) {
        throw new Error("The API returned an unexpected drive save response.");
      }

      setFormSession(null);
      showToast(
        isEditing
          ? `${savedDrive.companyName} drive updated.`
          : `${savedDrive.companyName} drive added.`
      );
      await loadDrives(queryParams, false, true);
    } finally {
      mutationLocks.current.delete(lockId);
      setIsSavingForm(false);
      if (driveId) {
        setPendingDriveIds((current) => {
          const next = new Set(current);
          next.delete(driveId);
          return next;
        });
      }
    }
  }

  async function confirmDelete() {
    if (
      !deleteDrive ||
      mutationLocks.current.has(deleteDrive._id)
    ) {
      return;
    }

    const drive = deleteDrive;
    mutationLocks.current.add(drive._id);
    setPendingDeleteId(drive._id);
    setPendingDriveIds((current) => new Set(current).add(drive._id));
    try {
      const response = await apiClient.delete(`/drives/${drive._id}`);
      if (response.data?.success !== true) {
        throw new Error("The API did not confirm drive deletion.");
      }

      const deletedIndex = drives.findIndex(
        (item) => item._id === drive._id
      );
      const nextDrive = drives[deletedIndex + 1] ?? drives[deletedIndex - 1];
      focusAfterDelete.current = { driveId: nextDrive?._id ?? null };
      setDeleteDrive(null);
      showToast(`${drive.companyName} drive deleted.`);
      const refreshed = await loadDrives(queryParams, false, true);
      if (!refreshed) {
        focusAfterDelete.current = null;
        document
          .querySelector('[aria-label="Refresh placement drives"]')
          ?.focus();
      }
    } catch (error) {
      showToast(`Could not delete ${drive.companyName}: ${getErrorMessage(error)}`);
    } finally {
      mutationLocks.current.delete(drive._id);
      setPendingDeleteId("");
      setPendingDriveIds((current) => {
        const next = new Set(current);
        next.delete(drive._id);
        return next;
      });
    }
  }

  function clearFilters() {
    setSearchText("");
    setDebouncedSearch("");
    setFilters(INITIAL_FILTERS);
  }

  const isEmptyDatabase = !isLoading && !errorMessage && totalDriveCount === 0;
  const hasNoMatches =
    !isLoading &&
    !errorMessage &&
    totalDriveCount !== 0 &&
    matchingCount === 0;

  return (
    <div className="placement-drives-page">
      <PageHeader
        eyebrow="Explore opportunities"
        title="Placement Drives"
        description="Manage opportunities, review eligibility and keep recruitment details current."
        actions={
          <div className="drive-page-actions">
            <Button
              variant="quiet"
              type="button"
              onClick={() => loadDrives(queryParams)}
              disabled={isLoading}
              aria-label="Refresh placement drives"
            >
              <Icon name="refresh" />
              Refresh
            </Button>
            <Button
              variant="primary"
              type="button"
              onClick={() => setFormSession({ mode: "create", drive: null })}
            >
              <Icon name="plus" />
              Add drive
            </Button>
          </div>
        }
      />

      <section className="drive-management-controls" aria-label="Search and filter drives">
        <div className="drive-search">
          <Icon name="search" />
          <label className="visually-hidden" htmlFor="drive-search">
            Search companies and job roles
          </label>
          <input
            id="drive-search"
            type="search"
            maxLength={200}
            placeholder="Search companies or job roles"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          {searchText ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchText("");
                setDebouncedSearch("");
              }}
            >
              <Icon name="close" />
            </button>
          ) : null}
        </div>
        <div className="drive-filter-grid">
          <label>
            <span>Application status</span>
            <select
              value={filters.status}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  status: event.target.value,
                }))
              }
            >
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Eligibility</span>
            <select
              value={filters.eligibility}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  eligibility: event.target.value,
                }))
              }
            >
              <option value="">All eligibility</option>
              <option value="eligible">Eligible</option>
              <option value="ineligible">Not eligible</option>
              <option value="profile-incomplete">Profile incomplete</option>
            </select>
          </label>
          <label>
            <span>Registration deadline</span>
            <select
              value={filters.deadlineStatus}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  deadlineStatus: event.target.value,
                }))
              }
            >
              <option value="">All deadlines</option>
              <option value="Open">Open</option>
              <option value="Closing Soon">Closing soon</option>
              <option value="Closed">Closed</option>
            </select>
          </label>
          <label>
            <span>Sort by</span>
            <select
              value={filters.sort}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  sort: event.target.value,
                }))
              }
            >
              <option value="deadline">Deadline soonest</option>
              <option value="ctc">Highest CTC</option>
              <option value="recent">Recently added</option>
            </select>
          </label>
        </div>
        <div className="drive-controls-footer">
          <p role="status" aria-live="polite">
            {isLoading
              ? "Updating drives…"
              : `${matchingCount} ${matchingCount === 1 ? "drive" : "drives"} found`}
          </p>
          <Button
            variant="quiet"
            size="small"
            type="button"
            disabled={!hasAnyFilterControl || isLoading}
            onClick={clearFilters}
          >
            Clear filters
          </Button>
        </div>
      </section>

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
            onClick={() => loadDrives(queryParams)}
          >
            <Icon name="refresh" />
            Try again
          </Button>
        </section>
      ) : drives.length > 0 ? (
        <section className="drive-list" aria-label="Placement drives">
          {drives.map((drive) => (
            <PlacementDriveCard
              key={drive._id}
              drive={drive}
              now={now}
              isUpdating={pendingDriveIds.has(drive._id)}
              onMarkRegistered={markAsRegistered}
              onEdit={(selectedDrive) =>
                setFormSession({ mode: "edit", drive: selectedDrive })
              }
              onDelete={setDeleteDrive}
              onRoundResultChange={(round, result) =>
                updateRound(drive, round, result)
              }
            />
          ))}
        </section>
      ) : isEmptyDatabase ? (
        <section className="drive-empty-state">
          <div className="drive-empty-state__copy">
            <p className="drive-section__eyebrow">Your opportunities</p>
            <h2>No placement drives yet</h2>
            <p>
              Add the first opportunity to start tracking applications,
              deadlines and recruitment rounds.
            </p>
            <Button
              variant="primary"
              type="button"
              onClick={() => setFormSession({ mode: "create", drive: null })}
            >
              <Icon name="plus" />
              Add the first drive
            </Button>
          </div>
          <PathIllustration />
        </section>
      ) : hasNoMatches ? (
        <section className="drive-no-matches" aria-live="polite">
          <span className="drive-no-matches__icon" aria-hidden="true">
            <Icon name="search" />
          </span>
          <p className="drive-section__eyebrow">Refine your view</p>
          <h2>No drives match these filters</h2>
          <p>
            {totalDriveCount === null
              ? "The total number of drives is temporarily unavailable. Try a different search or clear the selected filters."
              : `There are ${totalDriveCount} drives in your workspace. Try a different search or clear the selected filters.`}
          </p>
          <Button variant="quiet" type="button" onClick={clearFilters}>
            Clear filters
          </Button>
        </section>
      ) : null}

      {formSession ? (
        <DriveFormDrawer
          key={`${formSession.mode}-${formSession.drive?._id ?? "new"}`}
          drive={formSession.drive}
          isSaving={isSavingForm}
          onClose={() => {
            if (!isSavingForm) {
              setFormSession(null);
            }
          }}
          onSave={saveDrive}
        />
      ) : null}

      {deleteDrive ? (
        <DeleteDriveDialog
          drive={deleteDrive}
          isDeleting={pendingDeleteId === deleteDrive._id}
          onCancel={() => {
            if (pendingDeleteId !== deleteDrive._id) {
              setDeleteDrive(null);
            }
          }}
          onConfirm={confirmDelete}
        />
      ) : null}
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
