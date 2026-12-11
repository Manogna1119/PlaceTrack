import Icon from "./Icon";
import PathIllustration from "./PathIllustration";

function WorkspacePlaceholder({ page }) {
  return (
    <section className="preview-panel" aria-labelledby="preview-title">
      <div className="preview-panel__copy">
        <p className="preview-panel__eyebrow">
          <span className="preview-panel__eyebrow-mark" aria-hidden="true" />
          {page.label}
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
      <PathIllustration caption="A path with room to grow" />
    </section>
  );
}

export default WorkspacePlaceholder;
