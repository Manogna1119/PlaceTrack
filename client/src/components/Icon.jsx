function Icon({ name, className = "" }) {
  const sharedProps = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
  };

  switch (name) {
    case "brand":
      return (
        <svg {...sharedProps}>
          <path d="M5 18V7.5L12 4l7 3.5V18" />
          <path d="M8.5 15.5 12 9l3.5 6.5" />
          <circle cx="12" cy="18" r="1.5" />
        </svg>
      );
    case "dashboard":
      return (
        <svg {...sharedProps}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="3.5" width="7" height="4" rx="1.5" />
          <rect x="13.5" y="10.5" width="7" height="10" rx="1.5" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "drives":
      return (
        <svg {...sharedProps}>
          <path d="M4 19.5h16M6.5 16V9.5h11V16M9 9.5V6h6v3.5M9.5 13h5" />
          <path d="m3.5 19.5 2-3.5h13l2 3.5" />
        </svg>
      );
    case "profile":
      return (
        <svg {...sharedProps}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 20c.7-3.4 3.4-5.5 7.5-5.5s6.8 2.1 7.5 5.5" />
        </svg>
      );
    case "refresh":
      return (
        <svg {...sharedProps}>
          <path d="M20 7v5h-5M4 17v-5h5" />
          <path d="M6.1 9a6.5 6.5 0 0 1 11-2L20 12M4 12l2.9 5a6.5 6.5 0 0 0 11-2" />
        </svg>
      );
    case "close":
      return (
        <svg {...sharedProps}>
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
    case "plus":
      return (
        <svg {...sharedProps}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "search":
      return (
        <svg {...sharedProps}>
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      );
    case "filter":
      return (
        <svg {...sharedProps}>
          <path d="M4 6h16M7 12h10M10 18h4" />
          <circle cx="8" cy="6" r="1.5" fill="currentColor" />
          <circle cx="15" cy="12" r="1.5" fill="currentColor" />
          <circle cx="12" cy="18" r="1.5" fill="currentColor" />
        </svg>
      );
    case "sort":
      return (
        <svg {...sharedProps}>
          <path d="M8 4v16m0 0-3-3m3 3 3-3M16 20V4m0 0-3 3m3-3 3 3" />
        </svg>
      );
    case "edit":
      return (
        <svg {...sharedProps}>
          <path d="m14 5 5 5M4 20l4.3-.9L19 8.4 15.6 5 5 15.7 4 20Z" />
          <path d="M13.5 20H20" />
        </svg>
      );
    case "trash":
      return (
        <svg {...sharedProps}>
          <path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7" />
          <path d="M10 11v5m4-5v5" />
        </svg>
      );
    case "spark":
      return (
        <svg {...sharedProps}>
          <path d="m12 3 1.6 6.4L20 11l-6.4 1.6L12 19l-1.6-6.4L4 11l6.4-1.6L12 3Z" />
          <path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" />
        </svg>
      );
    default:
      return null;
  }
}

export default Icon;
