import Icon from "./Icon";

function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#main-content" aria-label="PlaceTrack home">
        <span className="brand__symbol">
          <Icon name="brand" />
        </span>
        <span className="brand__copy">
          <span className="brand__name">PlaceTrack</span>
          <span className="brand__tagline">Campus, considered.</span>
        </span>
      </a>

      <p className="sidebar__section-label">Workspace</p>
      <nav className="primary-nav" aria-label="Primary navigation">
        {WORKSPACE_NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`nav-item${activePage === item.id ? " nav-item--active" : ""}`}
            type="button"
            aria-current={activePage === item.id ? "page" : undefined}
            onClick={() => onNavigate(item.id)}
          >
            <Icon name={item.icon} className="nav-item__icon" />
            <span>{item.label}</span>
            {activePage === item.id ? (
              <span className="nav-item__marker" aria-hidden="true" />
            ) : null}
          </button>
        ))}
      </nav>

      <div className="sidebar__footer">
        <span className="sidebar__footer-mark" aria-hidden="true">
          <span />
          <span />
        </span>
        <span>
          <span className="sidebar__footer-title">A quieter kind of clarity</span>
          <span className="sidebar__footer-copy">For your campus journey</span>
        </span>
      </div>
    </aside>
  );
}

const WORKSPACE_NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "drives", label: "Placement Drives", icon: "drives" },
  { id: "profile", label: "Student Profile", icon: "profile" },
];

export default Sidebar;
