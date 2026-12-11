import { useCallback, useEffect, useRef, useState } from "react";
import apiClient, { getApiErrorMessage } from "../api/api";
import Button from "./Button";
import Icon from "./Icon";

async function getConnectionState() {
  try {
    const { data } = await apiClient.get("/health");
    if (data?.success) {
      return {
        status: "online",
        message: data.message || "PlaceTrack API is online",
        isRetrying: false,
      };
    }

    return {
      status: "offline",
      message: "The API returned an unexpected health response.",
      isRetrying: false,
    };
  } catch (error) {
    return {
      status: "offline",
      message: getApiErrorMessage(error),
      isRetrying: false,
    };
  }
}

function ApiStatusIndicator() {
  const [connection, setConnection] = useState({
    status: "checking",
    message: "Checking the PlaceTrack API",
    isRetrying: false,
  });
  const requestId = useRef(0);

  const loadConnection = useCallback(async (currentRequestId) => {
    const nextConnection = await getConnectionState();
    if (currentRequestId === requestId.current) {
      setConnection(nextConnection);
    }
  }, []);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    loadConnection(currentRequestId);
    return () => {
      requestId.current += 1;
    };
  }, [loadConnection]);

  const checkConnection = useCallback(
    (isRetry = false) => {
      const currentRequestId = ++requestId.current;
      if (isRetry) {
        setConnection({
          status: "checking",
          message: "Retrying the PlaceTrack API",
          isRetrying: true,
        });
      }
      loadConnection(currentRequestId);
    },
    [loadConnection]
  );

  const statusLabel = {
    checking: connection.isRetrying ? "Retrying" : "Checking",
    online: "API online",
    offline: "API offline",
  }[connection.status];

  return (
    <div className="api-status-wrap">
      <div className={`api-status api-status--${connection.status}`}>
        <span className="api-status__indicator" aria-hidden="true" />
        <span className="api-status__label" role="status" aria-live="polite">
          {statusLabel}
        </span>
        <Button
          className="api-status__action"
          variant={connection.status === "offline" ? "primary" : "quiet"}
          size="small"
          type="button"
          onClick={() => checkConnection(true)}
          disabled={connection.status === "checking"}
          aria-label={
            connection.status === "checking"
              ? "Checking API connection"
              : connection.status === "offline"
                ? "Retry API connection"
                : "Check API connection again"
          }
        >
          <Icon name="refresh" />
          <span>
            {connection.isRetrying
              ? "Retrying…"
              : connection.status === "offline"
                ? "Retry"
                : "Check"}
          </span>
        </Button>
      </div>
      {connection.status === "offline" ? (
        <span className="api-status__message">{connection.message}</span>
      ) : null}
    </div>
  );
}

export default ApiStatusIndicator;
