import { useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "../api/api";
import Button from "./Button";
import Icon from "./Icon";

const EMPLOYMENT_TYPES = [
  "Full-time",
  "Internship",
  "Internship + PPO",
  "Contract",
];
const APPLICATION_STATUSES = [
  "Not Registered",
  "Registered",
  "In Progress",
  "Selected",
  "Rejected",
  "Withdrawn",
];
const ROUND_RESULTS = ["Pending", "Cleared", "Failed", "Skipped"];
const ROUND_PRESETS = [
  "Online assessment",
  "Aptitude test",
  "Coding challenge",
  "Technical interview",
  "Group discussion",
  "HR interview",
];
const IST_OFFSET_MINUTES = 330;

function toIstDateTimeInput(value) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    return "";
  }
  return new Date(timestamp + IST_OFFSET_MINUTES * 60_000)
    .toISOString()
    .slice(0, 16);
}

function getDateTimestamp(value, initialValue, originalValue) {
  if (value === initialValue && originalValue) {
    const originalTimestamp = Date.parse(originalValue);
    return Number.isFinite(originalTimestamp) ? originalTimestamp : null;
  }
  if (!value) {
    return null;
  }
  const timestamp = Date.parse(`${value}:00+05:30`);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function serializeDate(value, initialValue, originalValue) {
  if (value === initialValue && originalValue) {
    return originalValue;
  }
  if (!value) {
    return null;
  }
  return new Date(`${value}:00+05:30`).toISOString();
}

function createRoundKey(index) {
  return `round-${Date.now()}-${index}`;
}

function createFormValues(drive) {
  return {
    companyName: drive?.companyName ?? "",
    jobRole: drive?.jobRole ?? "",
    ctc: drive?.ctc === undefined ? "" : String(drive.ctc),
    jobLocation: drive?.jobLocation ?? "",
    employmentType: drive?.employmentType ?? EMPLOYMENT_TYPES[0],
    minimumCgpa:
      drive?.minimumCgpa === undefined ? "" : String(drive.minimumCgpa),
    eligibleBranchesText: drive?.eligibleBranches?.join(", ") ?? "",
    maxActiveBacklogs:
      drive?.maxActiveBacklogs === undefined
        ? ""
        : String(drive.maxActiveBacklogs),
    registrationDeadline: toIstDateTimeInput(drive?.registrationDeadline),
    initialRegistrationDeadline: toIstDateTimeInput(
      drive?.registrationDeadline
    ),
    originalRegistrationDeadline: drive?.registrationDeadline ?? null,
    driveDate: toIstDateTimeInput(drive?.driveDate),
    initialDriveDate: toIstDateTimeInput(drive?.driveDate),
    originalDriveDate: drive?.driveDate ?? null,
    revision: drive?.__v ?? null,
    registrationLink: drive?.registrationLink ?? "",
    jobDescription: drive?.jobDescription ?? "",
    applicationStatus: drive?.applicationStatus ?? "Not Registered",
    selectionRounds: (drive?.selectionRounds ?? []).map((round, index) => {
      const scheduledDate = toIstDateTimeInput(round.scheduledDate);
      return {
        key: round._id ?? createRoundKey(index),
        id: round._id,
        name: round.name ?? "",
        scheduledDate,
        initialScheduledDate: scheduledDate,
        originalScheduledDate: round.scheduledDate ?? null,
        notes: round.notes ?? "",
        result: round.result ?? "Pending",
      };
    }),
    additionalNotes: drive?.additionalNotes ?? "",
  };
}

function splitBranches(branches) {
  return branches
    .split(",")
    .map((branch) => branch.trim())
    .filter(Boolean);
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function validateForm(values) {
  const errors = {};
  const branches = splitBranches(values.eligibleBranchesText);
  const ctc = Number(values.ctc);
  const minimumCgpa = Number(values.minimumCgpa);
  const maxActiveBacklogs = Number(values.maxActiveBacklogs);
  const registrationDeadline = getDateTimestamp(
    values.registrationDeadline,
    values.initialRegistrationDeadline,
    values.originalRegistrationDeadline
  );
  const driveDate = getDateTimestamp(
    values.driveDate,
    values.initialDriveDate,
    values.originalDriveDate
  );

  if (!values.companyName.trim()) {
    errors.companyName = "Company name is required.";
  } else if (values.companyName.trim().length > 150) {
    errors.companyName = "Company name cannot exceed 150 characters.";
  }
  if (!values.jobRole.trim()) {
    errors.jobRole = "Job role is required.";
  } else if (values.jobRole.trim().length > 150) {
    errors.jobRole = "Job role cannot exceed 150 characters.";
  }
  if (values.ctc === "" || !Number.isFinite(ctc)) {
    errors.ctc = "Enter a valid CTC.";
  } else if (ctc < 0) {
    errors.ctc = "CTC cannot be negative.";
  }
  if (!values.jobLocation.trim()) {
    errors.jobLocation = "Job location is required.";
  } else if (values.jobLocation.trim().length > 200) {
    errors.jobLocation = "Job location cannot exceed 200 characters.";
  }
  if (values.minimumCgpa === "" || !Number.isFinite(minimumCgpa)) {
    errors.minimumCgpa = "Enter a valid minimum CGPA.";
  } else if (minimumCgpa < 0 || minimumCgpa > 10) {
    errors.minimumCgpa = "Minimum CGPA must be between 0 and 10.";
  }
  if (branches.length === 0) {
    errors.eligibleBranchesText =
      "Add at least one eligible academic branch.";
  }
  if (
    values.maxActiveBacklogs === "" ||
    !Number.isInteger(maxActiveBacklogs) ||
    maxActiveBacklogs < 0
  ) {
    errors.maxActiveBacklogs =
      "Maximum active backlogs must be a whole number of 0 or more.";
  }
  if (!values.registrationDeadline || registrationDeadline === null) {
    errors.registrationDeadline = "Registration deadline is required.";
  }
  if (!values.driveDate || driveDate === null) {
    errors.driveDate = "Drive date is required.";
  } else if (
    registrationDeadline !== null &&
    driveDate < registrationDeadline
  ) {
    errors.driveDate =
      "Drive date cannot be before the registration deadline.";
  }
  const registrationLink = values.registrationLink.trim();
  if (registrationLink.length > 2048) {
    errors.registrationLink =
      "Registration link cannot exceed 2048 characters.";
  } else if (registrationLink && !isHttpUrl(registrationLink)) {
    errors.registrationLink =
      "Registration link must be a valid HTTP or HTTPS URL.";
  }
  if (values.jobDescription.length > 5000) {
    errors.jobDescription =
      "Job description cannot exceed 5000 characters.";
  }
  if (values.additionalNotes.length > 2000) {
    errors.additionalNotes = "Additional notes cannot exceed 2000 characters.";
  }

  values.selectionRounds.forEach((round, index) => {
    if (!round.name.trim()) {
      errors[`round-${round.key}-name`] =
        `Round ${index + 1} needs a name.`;
    } else if (round.name.trim().length > 100) {
      errors[`round-${round.key}-name`] =
        "Round names cannot exceed 100 characters.";
    }
    if (round.notes.length > 1000) {
      errors[`round-${round.key}-notes`] =
        "Round notes cannot exceed 1000 characters.";
    }
  });

  return errors;
}

function serializeForm(values) {
  return {
    ...(values.revision === null ? {} : { __v: values.revision }),
    companyName: values.companyName.trim(),
    jobRole: values.jobRole.trim(),
    ctc: Number(values.ctc),
    jobLocation: values.jobLocation.trim(),
    employmentType: values.employmentType,
    minimumCgpa: Number(values.minimumCgpa),
    eligibleBranches: splitBranches(values.eligibleBranchesText),
    maxActiveBacklogs: Number(values.maxActiveBacklogs),
    registrationDeadline: serializeDate(
      values.registrationDeadline,
      values.initialRegistrationDeadline,
      values.originalRegistrationDeadline
    ),
    driveDate: serializeDate(
      values.driveDate,
      values.initialDriveDate,
      values.originalDriveDate
    ),
    registrationLink: values.registrationLink.trim(),
    jobDescription: values.jobDescription.trim(),
    applicationStatus: values.applicationStatus,
    selectionRounds: values.selectionRounds.map((round) => ({
      ...(round.id ? { _id: round.id } : {}),
      name: round.name.trim(),
      scheduledDate: serializeDate(
        round.scheduledDate,
        round.initialScheduledDate,
        round.originalScheduledDate
      ),
      notes: round.notes.trim(),
      result: round.result,
    })),
    additionalNotes: values.additionalNotes.trim(),
  };
}

function getBackendValidationMessages(error) {
  const message = error?.response?.data?.message;
  if (typeof message !== "string") {
    return [];
  }
  const match = /^Drive validation failed:\s*([\s\S]*)$/.exec(message);
  if (!match) {
    return [];
  }
  return match[1]
    .split(/,\s+(?=[A-Za-z][A-Za-z0-9_.]*:\s)/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function getFocusableElements(container) {
  return Array.from(
    container?.querySelectorAll(
      'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
    ) ?? []
  ).filter((element) => element.getClientRects().length > 0);
}

function FormField({ id, label, required, error, hint, children }) {
  return (
    <div className={`drive-form-field${error ? " drive-form-field--error" : ""}`}>
      <label htmlFor={id}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {children}
      {hint ? <span className="drive-form-hint">{hint}</span> : null}
      {error ? (
        <span className="drive-form-field__error" id={`${id}-error`}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

function DriveFormDrawer({
  drive,
  isSaving,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(drive);
  const [initialValues] = useState(() => {
    const initialData = createFormValues(drive);
    return {
      data: initialData,
      signature: JSON.stringify(initialData),
    };
  });
  const [values, setValues] = useState(initialValues.data);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverErrors, setServerErrors] = useState([]);
  const [formError, setFormError] = useState("");
  const [discardConfirmationOpen, setDiscardConfirmationOpen] =
    useState(false);
  const dialogRef = useRef(null);
  const discardDialogRef = useRef(null);
  const previousFocus = useRef(null);
  const discardTrigger = useRef(null);
  const submitLock = useRef(false);
  const nextRoundIndex = useRef(values.selectionRounds.length);
  const isDirty = JSON.stringify(values) !== initialValues.signature;

  useEffect(() => {
    previousFocus.current = document.activeElement;
    dialogRef.current
      ?.querySelector("[data-autofocus]")
      ?.focus();
    return () => {
      previousFocus.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    if (discardConfirmationOpen) {
      discardDialogRef.current
        ?.querySelector("button")
        ?.focus();
    }
  }, [discardConfirmationOpen]);

  function requestClose(event) {
    if (isSaving) {
      return;
    }
    if (isDirty) {
      const trigger = event?.currentTarget;
      discardTrigger.current =
        trigger instanceof HTMLElement && trigger.tagName === "BUTTON"
          ? trigger
          : document.activeElement;
      setDiscardConfirmationOpen(true);
      return;
    }
    onClose();
  }

  function dismissDiscardConfirmation() {
    const target = discardTrigger.current;
    discardTrigger.current = null;
    setDiscardConfirmationOpen(false);
    window.requestAnimationFrame(() => {
      if (target?.isConnected && !target.disabled) {
        target.focus();
      }
    });
  }

  function handleDialogKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (isSaving) {
        return;
      }
      if (discardConfirmationOpen) {
        dismissDiscardConfirmation();
      } else {
        requestClose(event);
      }
      return;
    }
    if (event.key !== "Tab") {
      return;
    }
    const container = discardConfirmationOpen
      ? discardDialogRef.current
      : dialogRef.current;
    const focusableElements = getFocusableElements(container);
    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) {
        return current;
      }
      const next = { ...current };
      delete next[name];
      return next;
    });
    setServerErrors([]);
    setFormError("");
  }

  function updateRound(roundKey, field, value) {
    setValues((current) => ({
      ...current,
      selectionRounds: current.selectionRounds.map((round) =>
        round.key === roundKey ? { ...round, [field]: value } : round
      ),
    }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[`round-${roundKey}-${field}`];
      return next;
    });
    setServerErrors([]);
    setFormError("");
  }

  function addRound(name = "") {
    const index = nextRoundIndex.current++;
    setValues((current) => ({
      ...current,
      selectionRounds: [
        ...current.selectionRounds,
        {
          key: createRoundKey(index),
          name,
          scheduledDate: "",
          initialScheduledDate: "",
          originalScheduledDate: null,
          notes: "",
          result: "Pending",
        },
      ],
    }));
  }

  function removeRound(roundKey) {
    setValues((current) => ({
      ...current,
      selectionRounds: current.selectionRounds.filter(
        (round) => round.key !== roundKey
      ),
    }));
    setFieldErrors((current) => {
      const next = { ...current };
      Object.keys(next).forEach((key) => {
        if (key.startsWith(`round-${roundKey}-`)) {
          delete next[key];
        }
      });
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving || submitLock.current) {
      return;
    }
    const errors = validateForm(values);
    setFieldErrors(errors);
    setServerErrors([]);
    setFormError("");
    if (Object.keys(errors).length > 0) {
      dialogRef.current
        ?.querySelector(`[name="${Object.keys(errors)[0]}"]`)
        ?.focus();
      return;
    }

    submitLock.current = true;
    try {
      await onSave(serializeForm(values));
    } catch (error) {
      const validationMessages = getBackendValidationMessages(error);
      if (validationMessages.length > 0) {
        setServerErrors(validationMessages);
        setFormError("The server could not save these drive details:");
      } else {
        setFormError(getApiErrorMessage(error));
      }
    } finally {
      submitLock.current = false;
    }
  }

  return (
    <div
      className="drive-form-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          requestClose();
        }
      }}
    >
      <section
        className="drive-form-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drive-form-title"
        ref={dialogRef}
        onKeyDown={handleDialogKeyDown}
      >
        <header className="drive-form-drawer__header">
          <div>
            <p className="drive-section__eyebrow">
              {isEditing ? "Drive management" : "New opportunity"}
            </p>
            <h2 id="drive-form-title">
              {isEditing ? "Edit placement drive" : "Add placement drive"}
            </h2>
            <p>
              Keep eligibility, dates and recruitment details accurate for
              every student.
            </p>
          </div>
          <Button
            variant="quiet"
            size="icon"
            type="button"
            aria-label="Close drive form"
            disabled={isSaving}
            onClick={requestClose}
          >
            <Icon name="close" />
          </Button>
        </header>

        <form className="drive-form" onSubmit={handleSubmit} noValidate>
          <fieldset className="drive-form__body" disabled={isSaving}>
            {formError ? (
              <div className="drive-form-error" role="alert">
                <strong>{formError}</strong>
                {serverErrors.length > 0 ? (
                  <ul>
                    {serverErrors.map((message, index) => (
                      <li key={`${message}-${index}`}>{message}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <section className="drive-form-section" aria-labelledby="drive-details-title">
              <div className="drive-form-section__heading">
                <span>01</span>
                <h3 id="drive-details-title">Drive details</h3>
              </div>
              <div className="drive-form-grid">
                <FormField
                  id="companyName"
                  label="Company name"
                  required
                  error={fieldErrors.companyName}
                >
                  <input
                    autoComplete="organization"
                    data-autofocus
                    id="companyName"
                    name="companyName"
                    maxLength={150}
                    value={values.companyName}
                    aria-invalid={Boolean(fieldErrors.companyName)}
                    aria-describedby={
                      fieldErrors.companyName ? "companyName-error" : undefined
                    }
                    onChange={updateField}
                  />
                </FormField>
                <FormField
                  id="jobRole"
                  label="Job role"
                  required
                  error={fieldErrors.jobRole}
                >
                  <input
                    id="jobRole"
                    name="jobRole"
                    maxLength={150}
                    value={values.jobRole}
                    aria-invalid={Boolean(fieldErrors.jobRole)}
                    aria-describedby={
                      fieldErrors.jobRole ? "jobRole-error" : undefined
                    }
                    onChange={updateField}
                  />
                </FormField>
                <FormField
                  id="ctc"
                  label="CTC"
                  required
                  error={fieldErrors.ctc}
                  hint="Enter the numeric value used by your placement office."
                >
                  <input
                    id="ctc"
                    name="ctc"
                    type="number"
                    min="0"
                    step="any"
                    value={values.ctc}
                    aria-invalid={Boolean(fieldErrors.ctc)}
                    aria-describedby={fieldErrors.ctc ? "ctc-error" : undefined}
                    onChange={updateField}
                  />
                </FormField>
                <FormField
                  id="jobLocation"
                  label="Job location"
                  required
                  error={fieldErrors.jobLocation}
                >
                  <input
                    id="jobLocation"
                    name="jobLocation"
                    maxLength={200}
                    value={values.jobLocation}
                    aria-invalid={Boolean(fieldErrors.jobLocation)}
                    aria-describedby={
                      fieldErrors.jobLocation ? "jobLocation-error" : undefined
                    }
                    onChange={updateField}
                  />
                </FormField>
                <FormField
                  id="employmentType"
                  label="Employment type"
                  required
                >
                  <select
                    id="employmentType"
                    name="employmentType"
                    value={values.employmentType}
                    onChange={updateField}
                  >
                    {EMPLOYMENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField
                  id="applicationStatus"
                  label="Application status"
                  required
                  hint="Only mark Selected after company confirmation."
                >
                  <select
                    id="applicationStatus"
                    name="applicationStatus"
                    value={values.applicationStatus}
                    onChange={updateField}
                  >
                    {APPLICATION_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField
                  id="registrationDeadline"
                  label="Registration deadline (IST)"
                  required
                  error={fieldErrors.registrationDeadline}
                >
                  <input
                    id="registrationDeadline"
                    name="registrationDeadline"
                    type="datetime-local"
                    step="60"
                    value={values.registrationDeadline}
                    aria-invalid={Boolean(fieldErrors.registrationDeadline)}
                    aria-describedby={
                      fieldErrors.registrationDeadline
                        ? "registrationDeadline-error"
                        : undefined
                    }
                    onChange={updateField}
                  />
                </FormField>
                <FormField
                  id="driveDate"
                  label="Drive date (IST)"
                  required
                  error={fieldErrors.driveDate}
                >
                  <input
                    id="driveDate"
                    name="driveDate"
                    type="datetime-local"
                    step="60"
                    value={values.driveDate}
                    aria-invalid={Boolean(fieldErrors.driveDate)}
                    aria-describedby={
                      fieldErrors.driveDate ? "driveDate-error" : undefined
                    }
                    onChange={updateField}
                  />
                </FormField>
              </div>
            </section>

            <section className="drive-form-section" aria-labelledby="eligibility-form-title">
              <div className="drive-form-section__heading">
                <span>02</span>
                <h3 id="eligibility-form-title">Eligibility</h3>
              </div>
              <div className="drive-form-grid">
                <FormField
                  id="minimumCgpa"
                  label="Minimum CGPA"
                  required
                  error={fieldErrors.minimumCgpa}
                >
                  <input
                    id="minimumCgpa"
                    name="minimumCgpa"
                    type="number"
                    min="0"
                    max="10"
                    step="any"
                    value={values.minimumCgpa}
                    aria-invalid={Boolean(fieldErrors.minimumCgpa)}
                    aria-describedby={
                      fieldErrors.minimumCgpa ? "minimumCgpa-error" : undefined
                    }
                    onChange={updateField}
                  />
                </FormField>
                <FormField
                  id="maxActiveBacklogs"
                  label="Maximum active backlogs"
                  required
                  error={fieldErrors.maxActiveBacklogs}
                >
                  <input
                    id="maxActiveBacklogs"
                    name="maxActiveBacklogs"
                    type="number"
                    min="0"
                    step="1"
                    value={values.maxActiveBacklogs}
                    aria-invalid={Boolean(fieldErrors.maxActiveBacklogs)}
                    aria-describedby={
                      fieldErrors.maxActiveBacklogs
                        ? "maxActiveBacklogs-error"
                        : undefined
                    }
                    onChange={updateField}
                  />
                </FormField>
                <div className="drive-form-grid__full">
                  <FormField
                    id="eligibleBranchesText"
                    label="Eligible branches"
                    required
                    error={fieldErrors.eligibleBranchesText}
                    hint="Separate branches with commas, for example CSE, IT. Use ALL if every branch is eligible."
                  >
                    <input
                      id="eligibleBranchesText"
                      name="eligibleBranchesText"
                      value={values.eligibleBranchesText}
                      aria-invalid={Boolean(fieldErrors.eligibleBranchesText)}
                      aria-describedby={
                        fieldErrors.eligibleBranchesText
                          ? "eligibleBranchesText-error"
                          : undefined
                      }
                      onChange={updateField}
                    />
                  </FormField>
                </div>
              </div>
            </section>

            <section className="drive-form-section" aria-labelledby="rounds-form-title">
              <div className="drive-form-section__heading">
                <span>03</span>
                <h3 id="rounds-form-title">Recruitment rounds</h3>
              </div>
              <p className="drive-form-section__description">
                Existing round identifiers and results are retained while you
                edit their details.
              </p>
              <div className="drive-round-presets" aria-label="Round presets">
                {ROUND_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isSaving}
                    onClick={() => addRound(preset)}
                  >
                    + {preset}
                  </button>
                ))}
                <Button
                  variant="quiet"
                  size="small"
                  type="button"
                  disabled={isSaving}
                  onClick={() => addRound()}
                >
                  <Icon name="plus" />
                  Custom round
                </Button>
              </div>
              {values.selectionRounds.length > 0 ? (
                <ol className="drive-round-editor">
                  {values.selectionRounds.map((round, index) => (
                    <li key={round.key}>
                      <div className="drive-round-editor__heading">
                        <span>Round {index + 1}</span>
                        <button
                          type="button"
                          disabled={isSaving}
                          aria-label={`Remove ${round.name || `round ${index + 1}`}`}
                          onClick={() => removeRound(round.key)}
                        >
                          <Icon name="trash" />
                          Remove
                        </button>
                      </div>
                      <div className="drive-form-grid">
                        <FormField
                          id={`round-${round.key}-name`}
                          label="Round name"
                          required
                          error={fieldErrors[`round-${round.key}-name`]}
                        >
                          <input
                            id={`round-${round.key}-name`}
                            name={`round-${round.key}-name`}
                            maxLength={100}
                            value={round.name}
                            aria-invalid={Boolean(
                              fieldErrors[`round-${round.key}-name`]
                            )}
                            aria-describedby={
                              fieldErrors[`round-${round.key}-name`]
                                ? `round-${round.key}-name-error`
                                : undefined
                            }
                            onChange={(event) =>
                              updateRound(round.key, "name", event.target.value)
                            }
                          />
                        </FormField>
                        <FormField
                          id={`round-${round.key}-result`}
                          label="Result"
                          required
                        >
                          <select
                            id={`round-${round.key}-result`}
                            value={round.result}
                            onChange={(event) =>
                              updateRound(round.key, "result", event.target.value)
                            }
                          >
                            {ROUND_RESULTS.map((result) => (
                              <option key={result} value={result}>
                                {result}
                              </option>
                            ))}
                          </select>
                        </FormField>
                        <FormField
                          id={`round-${round.key}-date`}
                          label="Scheduled date (IST)"
                        >
                          <input
                            id={`round-${round.key}-date`}
                            type="datetime-local"
                            step="60"
                            value={round.scheduledDate}
                            onChange={(event) =>
                              updateRound(
                                round.key,
                                "scheduledDate",
                                event.target.value
                              )
                            }
                          />
                        </FormField>
                        <FormField
                          id={`round-${round.key}-notes`}
                          label="Round notes"
                          error={fieldErrors[`round-${round.key}-notes`]}
                        >
                          <textarea
                            id={`round-${round.key}-notes`}
                            maxLength={1000}
                            rows={2}
                            value={round.notes}
                            aria-invalid={Boolean(
                              fieldErrors[`round-${round.key}-notes`]
                            )}
                            aria-describedby={
                              fieldErrors[`round-${round.key}-notes`]
                                ? `round-${round.key}-notes-error`
                                : undefined
                            }
                            onChange={(event) =>
                              updateRound(round.key, "notes", event.target.value)
                            }
                          />
                        </FormField>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="drive-form-section__empty">
                  No rounds yet. Choose a preset or add a custom round.
                </p>
              )}
            </section>

            <section className="drive-form-section" aria-labelledby="extra-details-title">
              <div className="drive-form-section__heading">
                <span>04</span>
                <h3 id="extra-details-title">Additional information</h3>
              </div>
              <FormField
                id="registrationLink"
                label="Registration link"
                error={fieldErrors.registrationLink}
                hint="Optional. Use the link shared with students."
              >
                <input
                  id="registrationLink"
                  name="registrationLink"
                  maxLength={2048}
                  value={values.registrationLink}
                  aria-invalid={Boolean(fieldErrors.registrationLink)}
                  aria-describedby={
                    fieldErrors.registrationLink
                      ? "registrationLink-error"
                      : undefined
                  }
                  onChange={updateField}
                />
              </FormField>
              <FormField
                id="jobDescription"
                label="Job description"
                error={fieldErrors.jobDescription}
              >
                <textarea
                  id="jobDescription"
                  name="jobDescription"
                  maxLength={5000}
                  rows={4}
                  value={values.jobDescription}
                  aria-invalid={Boolean(fieldErrors.jobDescription)}
                  aria-describedby={
                    fieldErrors.jobDescription
                      ? "jobDescription-error"
                      : undefined
                  }
                  onChange={updateField}
                />
              </FormField>
              <FormField
                id="additionalNotes"
                label="Additional notes"
                error={fieldErrors.additionalNotes}
              >
                <textarea
                  id="additionalNotes"
                  name="additionalNotes"
                  maxLength={2000}
                  rows={3}
                  value={values.additionalNotes}
                  aria-invalid={Boolean(fieldErrors.additionalNotes)}
                  aria-describedby={
                    fieldErrors.additionalNotes
                      ? "additionalNotes-error"
                      : undefined
                  }
                  onChange={updateField}
                />
              </FormField>
            </section>
          </fieldset>

          <footer className="drive-form-drawer__footer">
            <Button
              variant="quiet"
              type="button"
              disabled={isSaving}
              onClick={requestClose}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isSaving}>
              {isSaving
                ? "Saving…"
                : isEditing
                  ? "Save changes"
                  : "Add drive"}
            </Button>
          </footer>
        </form>

        {discardConfirmationOpen ? (
          <div className="drive-discard-backdrop">
            <section
              className="drive-discard-dialog"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="drive-discard-title"
              aria-describedby="drive-discard-description"
              ref={discardDialogRef}
            >
              <p className="drive-section__eyebrow">Unsaved changes</p>
              <h3 id="drive-discard-title">Discard this drive form?</h3>
              <p id="drive-discard-description">
                Your changes will be lost if you leave without saving.
              </p>
              <div className="drive-discard-dialog__actions">
                <Button
                  variant="quiet"
                  type="button"
                  onClick={dismissDiscardConfirmation}
                >
                  Keep editing
                </Button>
                <Button
                  variant="danger"
                  type="button"
                  onClick={onClose}
                >
                  Discard changes
                </Button>
              </div>
            </section>
          </div>
        ) : null}
      </section>
    </div>
  );
}

export default DriveFormDrawer;
