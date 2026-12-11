import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import apiClient, { getApiErrorMessage } from "../api/api";
import Button from "./Button";
import Icon from "./Icon";
import PageHeader from "./PageHeader";
import useToast from "./useToast";

const PROFILE_FIELDS = [
  { name: "studentName", label: "Student name", type: "text" },
  { name: "academicBranch", label: "Academic branch", type: "text" },
  { name: "cgpa", label: "CGPA", type: "number" },
  { name: "activeBacklogs", label: "Active backlogs", type: "number" },
  { name: "graduationYear", label: "Graduation year", type: "number" },
];

const EMPTY_VALUES = {
  studentName: "",
  academicBranch: "",
  cgpa: "",
  activeBacklogs: "",
  graduationYear: "",
};

function toFormValues(profile) {
  return {
    studentName: profile?.studentName ?? "",
    academicBranch: profile?.academicBranch ?? "",
    cgpa: profile?.cgpa === null || profile?.cgpa === undefined
      ? ""
      : String(profile.cgpa),
    activeBacklogs:
      profile?.activeBacklogs === null || profile?.activeBacklogs === undefined
        ? ""
        : String(profile.activeBacklogs),
    graduationYear:
      profile?.graduationYear === null || profile?.graduationYear === undefined
        ? ""
        : String(profile.graduationYear),
  };
}

function getInitials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return "ST";
  }
  return words
    .slice(0, 2)
    .map((word) => [...word][0])
    .join("")
    .toUpperCase();
}

function getCompletion(values) {
  const completed = PROFILE_FIELDS.filter((field) =>
    String(values[field.name]).trim()
  ).length;
  return {
    completed,
    total: PROFILE_FIELDS.length,
    percentage: Math.round((completed / PROFILE_FIELDS.length) * 100),
  };
}

function validateProfile(values) {
  const errors = {};
  const studentName = values.studentName.trim();
  const academicBranch = values.academicBranch.trim();

  if (studentName.length > 100) {
    errors.studentName = "Student name cannot exceed 100 characters.";
  }
  if (academicBranch.length > 100) {
    errors.academicBranch = "Academic branch cannot exceed 100 characters.";
  }

  if (values.cgpa.trim()) {
    const cgpa = Number(values.cgpa);
    if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
      errors.cgpa = "Enter a CGPA from 0 to 10.";
    }
  }

  if (values.activeBacklogs.trim()) {
    const activeBacklogs = Number(values.activeBacklogs);
    if (!Number.isInteger(activeBacklogs) || activeBacklogs < 0) {
      errors.activeBacklogs = "Enter a whole number of 0 or more.";
    }
  }

  if (values.graduationYear.trim()) {
    const graduationYear = Number(values.graduationYear);
    if (
      !Number.isInteger(graduationYear) ||
      graduationYear < 1900 ||
      graduationYear > 2100
    ) {
      errors.graduationYear = "Enter a whole year from 1900 to 2100.";
    }
  }

  return errors;
}

function buildUpdate(values, savedValues) {
  const update = {};
  for (const field of PROFILE_FIELDS) {
    const name = field.name;
    if (values[name] === savedValues[name]) {
      continue;
    }

    const value = values[name].trim();
    if (field.type === "number") {
      update[name] = value === "" ? null : Number(value);
    } else {
      update[name] = value;
    }
  }
  return update;
}

function getEligibilityLabel(eligibility) {
  if (!eligibility.complete) {
    return "Profile incomplete";
  }
  return eligibility.eligible ? "Eligible" : "Not eligible";
}

function getProfileErrorMessage(error) {
  if (error?.isAxiosError) {
    return getApiErrorMessage(error);
  }
  return error instanceof Error
    ? error.message
    : "Unable to complete the profile request.";
}

function StudentProfilePage({ onDirtyChange, onSavingChange }) {
  const [profile, setProfile] = useState(null);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [savedValues, setSavedValues] = useState(EMPTY_VALUES);
  const [drives, setDrives] = useState([]);
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [isDrivesLoading, setIsDrivesLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [drivesError, setDrivesError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const profileRequestId = useRef(0);
  const drivesRequestId = useRef(0);
  const editVersion = useRef(0);
  const submitLock = useRef(false);
  const { showToast } = useToast();
  const isDirty = PROFILE_FIELDS.some(
    (field) => values[field.name] !== savedValues[field.name]
  );
  const completion = getCompletion(values);

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (!isDirty) {
      return undefined;
    }
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [isDirty]);

  const loadProfile = useCallback(async () => {
    const currentRequestId = ++profileRequestId.current;
    setIsProfileLoading(true);
    setProfileError("");
    try {
      const response = await apiClient.get("/profile");
      const nextProfile = response.data?.data;
      if (
        response.data?.success !== true ||
        (nextProfile !== null &&
          (typeof nextProfile !== "object" || Array.isArray(nextProfile)))
      ) {
        throw new Error("The API returned profile data in an unexpected format.");
      }
      if (currentRequestId === profileRequestId.current) {
        const nextValues = toFormValues(nextProfile);
        setProfile(nextProfile);
        setValues(nextValues);
        setSavedValues(nextValues);
      }
    } catch (error) {
      if (currentRequestId === profileRequestId.current) {
        setProfileError(getProfileErrorMessage(error));
      }
    } finally {
      if (currentRequestId === profileRequestId.current) {
        setIsProfileLoading(false);
      }
    }
  }, []);

  const loadDrives = useCallback(async () => {
    const currentRequestId = ++drivesRequestId.current;
    setIsDrivesLoading(true);
    setDrivesError("");
    try {
      const response = await apiClient.get("/drives");
      const nextDrives = response.data?.data;
      if (
        response.data?.success !== true ||
        !Array.isArray(nextDrives) ||
        nextDrives.some(
          (drive) =>
            !drive.eligibility ||
            typeof drive.eligibility.complete !== "boolean" ||
            typeof drive.eligibility.eligible !== "boolean" ||
            !Array.isArray(drive.eligibility.reasons)
        )
      ) {
        throw new Error(
          "The API returned placement drives in an unexpected format."
        );
      }
      if (currentRequestId === drivesRequestId.current) {
        setDrives(nextDrives);
      }
      return true;
    } catch (error) {
      if (currentRequestId === drivesRequestId.current) {
        setDrivesError(getProfileErrorMessage(error));
      }
      return false;
    } finally {
      if (currentRequestId === drivesRequestId.current) {
        setIsDrivesLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let isActive = true;
    Promise.resolve().then(() => {
      if (isActive) {
        loadProfile();
        loadDrives();
      }
    });
    return () => {
      isActive = false;
      profileRequestId.current += 1;
      drivesRequestId.current += 1;
    };
  }, [loadDrives, loadProfile]);

  const branchSuggestions = useMemo(() => {
    const branches = new Map();
    for (const drive of drives) {
      for (const branch of drive.eligibleBranches ?? []) {
        if (typeof branch !== "string" || !branch.trim()) {
          continue;
        }
        const normalized = branch.trim();
        const key = normalized.toLocaleLowerCase();
        if (!branches.has(key)) {
          branches.set(key, normalized);
        }
      }
    }
    return [...branches.values()].sort((first, second) =>
      first.localeCompare(second)
    );
  }, [drives]);

  const eligibilitySummary = useMemo(() => {
    return drives.reduce(
      (summary, drive) => {
        if (!drive.eligibility.complete) {
          summary.incomplete += 1;
        } else if (drive.eligibility.eligible) {
          summary.eligible += 1;
        } else {
          summary.ineligible += 1;
        }
        return summary;
      },
      { eligible: 0, ineligible: 0, incomplete: 0 }
    );
  }, [drives]);

  function updateField(event) {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    editVersion.current += 1;
    setValues(nextValues);
    onDirtyChange(
      PROFILE_FIELDS.some(
        (field) => nextValues[field.name] !== savedValues[field.name]
      )
    );
    setFieldErrors((current) => {
      if (!current[name]) {
        return current;
      }
      const next = { ...current };
      delete next[name];
      return next;
    });
    setFormError("");
  }

  function discardEdits() {
    if (submitLock.current || isSaving) {
      return;
    }
    editVersion.current += 1;
    setValues(savedValues);
    setFieldErrors({});
    setFormError("");
    onDirtyChange(false);
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (submitLock.current || isSaving) {
      return;
    }
    const errors = validateProfile(values);
    setFieldErrors(errors);
    setFormError("");
    const firstInvalidField = PROFILE_FIELDS.find(
      (field) => errors[field.name]
    );
    if (firstInvalidField) {
      document.getElementById(firstInvalidField.name)?.focus();
      return;
    }

    const update = buildUpdate(values, savedValues);
    if (Object.keys(update).length === 0) {
      showToast("Your profile has no unsaved changes.");
      return;
    }

    submitLock.current = true;
    const submittedEditVersion = editVersion.current;
    setIsSaving(true);
    try {
      onSavingChange(true);
      const response = await apiClient.put("/profile", update);
      const nextProfile = response.data?.data;
      if (
        response.data?.success !== true ||
        !nextProfile ||
        typeof nextProfile !== "object" ||
        Array.isArray(nextProfile)
      ) {
        throw new Error("The API returned an unexpected profile save response.");
      }
      const nextValues = toFormValues(nextProfile);
      setProfile(nextProfile);
      setSavedValues(nextValues);
      if (editVersion.current === submittedEditVersion) {
        setValues(nextValues);
        setFieldErrors({});
        setFormError("");
      }
      await loadDrives();
      showToast(response.data.message || "Student profile saved successfully.");
    } catch (error) {
      const message = getProfileErrorMessage(error);
      setFormError(message);
      showToast(`Could not save your profile: ${message}`);
    } finally {
      submitLock.current = false;
      onSavingChange(false);
      setIsSaving(false);
    }
  }

  async function refreshPage() {
    if (isDirty || isSaving || submitLock.current) {
      return;
    }
    await Promise.all([loadProfile(), loadDrives()]);
  }

  const displayName = values.studentName.trim() || "Your academic profile";
  const graduationLabel = values.graduationYear
    ? `Class of ${values.graduationYear}`
    : "Graduation year not set";

  return (
    <div className="student-profile-page">
      <PageHeader
        eyebrow="Your information"
        title="Student Profile"
        description="A clear academic profile helps PlaceTrack compare your details with each company’s requirements."
        actions={
          <Button
            variant="quiet"
            type="button"
            onClick={refreshPage}
            disabled={isDirty || isSaving || isProfileLoading || isDrivesLoading}
            aria-label="Refresh profile and eligibility"
          >
            <Icon name="refresh" />
            Refresh
          </Button>
        }
      />

      <section className="profile-hero" aria-label="Profile overview">
        <div className="profile-hero__identity">
          <span className="profile-avatar" aria-hidden="true">
            {getInitials(values.studentName)}
          </span>
          <div className="profile-hero__copy">
            <p className="profile-kicker">
              {profile ? "Your academic record" : "A good place to begin"}
            </p>
            <h2>{displayName}</h2>
            <p>
              {values.academicBranch.trim() || "Branch not added"}{" "}
              <span aria-hidden="true">·</span> {graduationLabel}
            </p>
          </div>
        </div>
        <div className="profile-completion">
          <div className="profile-completion__heading">
            <div>
              <span>Profile completion</span>
              <strong>{completion.percentage}%</strong>
            </div>
            <span className="profile-completion__fraction">
              {completion.completed} of {completion.total} details
            </span>
          </div>
          <div
            className="profile-progress"
            role="progressbar"
            aria-label="Profile completion"
            aria-valuemin="0"
            aria-valuemax={completion.total}
            aria-valuenow={completion.completed}
            aria-valuetext={`${completion.completed} of ${completion.total} details provided`}
          >
            <span style={{ width: `${completion.percentage}%` }} />
          </div>
          <p>Zero CGPA and zero backlogs are valid profile values.</p>
        </div>
      </section>

      <div className="profile-content-grid">
        <section className="profile-panel profile-editor" aria-labelledby="profile-editor-title">
          <div className="profile-panel__heading">
            <div>
              <p className="profile-kicker">Academic details</p>
              <h2 id="profile-editor-title">
                {profile ? "Keep your details current" : "Build your profile"}
              </h2>
            </div>
            <span className="profile-panel__mark" aria-hidden="true">
              <Icon name="profile" />
            </span>
          </div>

          {isProfileLoading ? (
            <ProfileFormLoading />
          ) : profileError ? (
            <div className="profile-inline-error" role="alert">
              <p>Profile details could not be loaded.</p>
              <span>{profileError}</span>
              <Button variant="quiet" type="button" onClick={loadProfile}>
                <Icon name="refresh" />
                Try again
              </Button>
            </div>
          ) : (
            <form className="profile-form" onSubmit={saveProfile} noValidate>
              {formError ? (
                <div className="profile-form__error" role="alert">
                  {formError}
                </div>
              ) : null}
              <div className="profile-fields">
                <ProfileField
                  id="studentName"
                  label="Student name"
                  value={values.studentName}
                  error={fieldErrors.studentName}
                  onChange={updateField}
                  disabled={isSaving}
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Your full name"
                />
                <ProfileField
                  id="academicBranch"
                  label="Academic branch"
                  value={values.academicBranch}
                  error={fieldErrors.academicBranch}
                  onChange={updateField}
                  disabled={isSaving}
                  maxLength={100}
                  list="eligible-branch-suggestions"
                  placeholder="e.g. Computer Science and Engineering"
                  hint="Use the branch wording listed by the companies you are applying to. Matching ignores capitalization."
                />
                <datalist id="eligible-branch-suggestions">
                  {branchSuggestions.map((branch) => (
                    <option key={branch} value={branch} />
                  ))}
                </datalist>
                <ProfileField
                  id="cgpa"
                  label="CGPA"
                  value={values.cgpa}
                  error={fieldErrors.cgpa}
                  onChange={updateField}
                  disabled={isSaving}
                  type="number"
                  min="0"
                  max="10"
                  step="any"
                  placeholder="0–10"
                  hint="Enter a value from 0 to 10. A value of 0 is valid."
                />
                <ProfileField
                  id="activeBacklogs"
                  label="Active backlogs"
                  value={values.activeBacklogs}
                  error={fieldErrors.activeBacklogs}
                  onChange={updateField}
                  disabled={isSaving}
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0"
                  hint="Use 0 when you have no active backlogs."
                />
                <ProfileField
                  id="graduationYear"
                  label="Graduation year"
                  value={values.graduationYear}
                  error={fieldErrors.graduationYear}
                  onChange={updateField}
                  disabled={isSaving}
                  type="number"
                  min="1900"
                  max="2100"
                  step="1"
                  placeholder="e.g. 2027"
                />
              </div>

              <div className="profile-form__footer">
                <p>
                  These details are optional and can be saved in stages.
                  Clear a saved field and save to remove its value. Eligibility
                  updates after each successful save.
                </p>
                <div className="profile-form__actions">
                  <span
                    className="profile-form__save-hint"
                    id="profile-save-hint"
                    aria-live="polite"
                  >
                    {isSaving
                      ? "Saving your profile."
                      : isDirty
                        ? "Your changes are ready to save."
                        : "No changes to save."}
                  </span>
                  <Button
                    variant="quiet"
                    type="button"
                    onClick={discardEdits}
                    disabled={!isDirty || isSaving}
                  >
                    Discard edits
                  </Button>
                  <Button
                    className="profile-save-button"
                    variant="primary"
                    type="submit"
                    disabled={!isDirty || isSaving}
                    title={!isDirty && !isSaving ? "No changes to save" : undefined}
                    aria-describedby="profile-save-hint"
                  >
                    {isSaving ? "Saving…" : "Save profile"}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </section>

        <EligibilityOverview
          drives={drives}
          summary={eligibilitySummary}
          isLoading={isDrivesLoading}
          error={drivesError}
          onRetry={loadDrives}
          profile={profile}
        />
      </div>
    </div>
  );
}

function ProfileField({
  id,
  label,
  value,
  error,
  onChange,
  hint,
  ...inputProps
}) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [
    hint ? hintId : "",
    error ? errorId : "",
  ].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`profile-field${error ? " profile-field--invalid" : ""}`}>
      <label htmlFor={id}>
        {label}
        <span>Optional</span>
      </label>
      <input
        id={id}
        name={id}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {hint ? <span className="profile-field__hint" id={hintId}>{hint}</span> : null}
      {error ? <span className="profile-field__error" id={errorId}>{error}</span> : null}
    </div>
  );
}

function EligibilityOverview({
  drives,
  summary,
  isLoading,
  error,
  onRetry,
  profile,
}) {
  const studentHasProfile = Boolean(profile);

  return (
    <section className="profile-panel profile-eligibility" aria-labelledby="profile-eligibility-title">
      <div className="profile-panel__heading">
        <div>
          <p className="profile-kicker">Company requirements</p>
          <h2 id="profile-eligibility-title">Your eligibility overview</h2>
        </div>
        <span className="profile-eligibility__total">
          {drives.length} {drives.length === 1 ? "drive" : "drives"}
        </span>
      </div>
      <p className="profile-eligibility__intro">
        Eligibility is calculated by the backend from your saved profile and
        each drive’s requirements.
      </p>

      <div className="eligibility-counts" aria-label="Eligibility totals">
        <EligibilityCount label="Eligible" value={summary.eligible} tone="eligible" />
        <EligibilityCount label="Profile incomplete" value={summary.incomplete} tone="incomplete" />
        <EligibilityCount label="Requirements to meet" value={summary.ineligible} tone="ineligible" />
      </div>

      {isLoading ? (
        <EligibilityLoading />
      ) : error ? (
        <div className="profile-inline-error" role="alert">
          <p>Eligibility details could not be refreshed.</p>
          <span>{error}</span>
          <Button variant="quiet" type="button" onClick={onRetry}>
            <Icon name="refresh" />
            Try again
          </Button>
        </div>
      ) : drives.length === 0 ? (
        <div className="profile-eligibility__empty">
          <Icon name="drives" />
          <p>No placement drives are available to assess yet.</p>
          <span>Your eligibility overview will appear when drives are added.</span>
        </div>
      ) : (
        <ul className="eligibility-drive-list">
          {drives.map((drive) => (
            <li className="eligibility-drive" key={drive._id}>
              <div className="eligibility-drive__heading">
                <div>
                  <strong>{drive.companyName}</strong>
                  <span>{drive.jobRole}</span>
                </div>
                <span
                  className={`eligibility-state eligibility-state--${drive.eligibility.complete ? drive.eligibility.eligible ? "eligible" : "ineligible" : "incomplete"}`}
                >
                  {getEligibilityLabel(drive.eligibility)}
                </span>
              </div>
              <p className="eligibility-drive__requirements">
                CGPA {drive.minimumCgpa}+ · {drive.eligibleBranches.join(", ")} ·
                {" "}up to {drive.maxActiveBacklogs} active backlogs
              </p>
              {drive.eligibility.reasons.length > 0 ? (
                <ul className="eligibility-drive__reasons" aria-label={`${drive.companyName} eligibility details`}>
                  {drive.eligibility.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              ) : (
                <p className="eligibility-drive__success">
                  Your saved details meet this drive’s listed requirements.
                </p>
              )}
              {!drive.eligibility.complete && !studentHasProfile ? (
                <p className="eligibility-drive__tip">
                  Add profile details above to receive a drive-specific assessment.
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EligibilityCount({ label, value, tone }) {
  return (
    <div className={`eligibility-count eligibility-count--${tone}`}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function ProfileFormLoading() {
  return (
    <div className="profile-form-loading" aria-busy="true">
      <span className="visually-hidden">Loading your profile</span>
      {Array.from({ length: 5 }, (_, index) => (
        <span className="skeleton" key={index} />
      ))}
    </div>
  );
}

function EligibilityLoading() {
  return (
    <div className="eligibility-loading" aria-busy="true">
      <span className="visually-hidden">Loading drive eligibility</span>
      {Array.from({ length: 3 }, (_, index) => (
        <span className="skeleton" key={index} />
      ))}
    </div>
  );
}

export default StudentProfilePage;
