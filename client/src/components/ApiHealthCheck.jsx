import { useEffect, useState } from "react";
import apiClient, { getApiErrorMessage } from "../api/client";

function ApiHealthCheck() {
  const [connection, setConnection] = useState({
    status: "loading",
    message: "Checking the backend connection…",
  });

  useEffect(() => {
    let active = true;

    apiClient
      .get("/health")
      .then(({ data }) => {
        if (!active) {
          return;
        }

        if (data?.success) {
          setConnection({
            status: "connected",
            message: data.message || "Connected to the PlaceTrack API.",
          });
          return;
        }

        setConnection({
          status: "disconnected",
          message: "The API returned an unexpected health response.",
        });
      })
      .catch((error) => {
        if (active) {
          setConnection({
            status: "disconnected",
            message: getApiErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="health-card" aria-live="polite">
      <p className="eyebrow">System check</p>
      <h2>Backend connection</h2>
      <div className={`connection-state connection-state--${connection.status}`}>
        <span className="connection-indicator" aria-hidden="true" />
        <span className="connection-label">
          {connection.status === "loading"
            ? "Loading"
            : connection.status === "connected"
              ? "Connected"
              : "Disconnected"}
        </span>
      </div>
      <p className="connection-message">{connection.message}</p>
    </section>
  );
}

export default ApiHealthCheck;
