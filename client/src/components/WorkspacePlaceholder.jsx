import PathIllustration from "./PathIllustration";

function WorkspacePlaceholder({ page }) {
  return (
    <section className="preview-panel" aria-labelledby="preview-title">
      <div className="preview-panel__copy">
        <p className="preview-panel__eyebrow">
          <span className="preview-panel__eyebrow-mark" aria-hidden="true" />
          {page.label}
        </p>
        <h2 id="preview-title">{page.title ?? page.label}</h2>
        <p className="preview-panel__description">
          {page.description ?? ""}
        </p>
      </div>
      <PathIllustration caption="A path with room to grow" />
    </section>
  );
}

export default WorkspacePlaceholder;
