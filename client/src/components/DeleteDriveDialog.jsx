import { useEffect, useRef } from "react";
import Button from "./Button";
import Icon from "./Icon";

function getFocusableElements(container) {
  return Array.from(
    container?.querySelectorAll(
      'button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'
    ) ?? []
  ).filter((element) => element.getClientRects().length > 0);
}

function DeleteDriveDialog({ drive, isDeleting, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  const previousFocus = useRef(null);
  const isDeletingRef = useRef(isDeleting);

  useEffect(() => {
    isDeletingRef.current = isDeleting;
  }, [isDeleting]);

  useEffect(() => {
    previousFocus.current = document.activeElement;
    dialogRef.current?.querySelector("button:not(:disabled)")?.focus();
    return () => {
      if (isDeletingRef.current) {
        return;
      }
      previousFocus.current?.focus?.();
    };
  }, []);

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (!isDeleting) {
        onCancel();
      }
      return;
    }
    if (event.key !== "Tab") {
      return;
    }
    const focusableElements = getFocusableElements(dialogRef.current);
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

  return (
    <div
      className="drive-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isDeleting) {
          onCancel();
        }
      }}
    >
      <section
        className="drive-delete-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="drive-delete-title"
        aria-describedby="drive-delete-description"
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <span className="drive-delete-dialog__icon" aria-hidden="true">
          <Icon name="trash" />
        </span>
        <p className="drive-section__eyebrow">Remove opportunity</p>
        <h2 id="drive-delete-title">Delete this placement drive?</h2>
        <p id="drive-delete-description">
          <strong>{drive.companyName}</strong> will be permanently removed,
          including its recruitment rounds. This action cannot be undone.
        </p>
        <div className="drive-delete-dialog__actions">
          <Button
            variant="quiet"
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
          >
            {isDeleting ? "Deleting…" : "Delete drive"}
          </Button>
        </div>
      </section>
    </div>
  );
}

export default DeleteDriveDialog;
