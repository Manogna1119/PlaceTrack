function PathIllustration({ caption }) {
  return (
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
      {caption ? <span className="route-art__caption">{caption}</span> : null}
    </div>
  );
}

export default PathIllustration;
