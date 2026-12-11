import Icon from "./Icon";

function WorkspacePlaceholder({ page }) {
  return (
    <section className="preview-panel" aria-labelledby="preview-title">
      <div className="preview-panel__copy">
        <p className="preview-panel__eyebrow">
          <span className="preview-panel__eyebrow-mark" aria-hidden="true" />
          Phase 7.1 · Layout foundation
        </p>
        <h2 id="preview-title">{page.previewTitle}</h2>
        <p className="preview-panel__description">
          {page.previewDescription}
        </p>
        <div className="preview-note">
          <Icon name="spark" className="preview-note__icon" />
          <p>
            This is a temporary view. The complete {page.label.toLowerCase()}{" "}
            experience will arrive in a later phase.
          </p>
        </div>
      </div>
      <div className="route-art" aria-hidden="true">
        <svg viewBox="0 0 360 300" fill="none">
          <path
            className="route-art__contour"
            d="M58 242c27-77 70-128 145-126 43 1 67 21 94 6 19-11 21-35 22-57"
          />
          <path
            className="route-art__route"
            d="M46 229c48 2 47-49 90-48 38 1 27 43 63 42 46-2 33-84 91-91"
          />
          <circle
            className="route-art__node route-art__node--start"
            cx="47"
            cy="229"
            r="8"
          />
          <circle
            className="route-art__node route-art__node--middle"
            cx="199"
            cy="223"
            r="7"
          />
          <circle
            className="route-art__node route-art__node--end"
            cx="290"
            cy="132"
            r="10"
          />
          <path
            className="route-art__spark"
            d="m292 45 4 12 12 4-12 4-4 12-4-12-12-4 12-4 4-12Z"
          />
          <path
            className="route-art__spark route-art__spark--small"
            d="m83 83 2.5 7.5L93 93l-7.5 2.5L83 103l-2.5-7.5L73 93l7.5-2.5L83 83Z"
          />
          <text x="35" y="262">
            BEGIN
          </text>
          <text x="268" y="166">
            NEXT
          </text>
        </svg>
        <span className="route-art__caption">A path with room to grow</span>
      </div>
    </section>
  );
}

export default WorkspacePlaceholder;
