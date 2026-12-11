import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 10_000,
});

export const DASHBOARD_DATA_CHANGED_EVENT = "placetrack:data-changed";

apiClient.interceptors.response.use((response) => {
  const method = response.config?.method?.toLowerCase();
  const url = response.config?.url;
  const isMutation = ["post", "put", "patch", "delete"].includes(method);
  const isDashboardResource =
    typeof url === "string" && /\/(?:drives|profile)(?:\/|$)/.test(url);

  if (isMutation && isDashboardResource && typeof window !== "undefined") {
    window.dispatchEvent(new Event(DASHBOARD_DATA_CHANGED_EVENT));
  }

  return response;
});

function getValidationMessages(errors) {
  const entries = Array.isArray(errors)
    ? errors
    : errors && typeof errors === "object"
      ? Object.values(errors)
      : [];

  return entries
    .map((entry) => {
      if (typeof entry === "string") {
        return entry.trim();
      }
      if (entry && typeof entry.message === "string") {
        return entry.message.trim();
      }
      return "";
    })
    .filter(Boolean);
}

export function getApiErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "The request timed out. Please try again.";
    }

    if (error.response) {
      const responseData = error.response.data;
      const validationMessages = getValidationMessages(responseData?.errors);
      if (validationMessages.length > 0) {
        return validationMessages.join("\n");
      }

      const message = responseData?.message;
      return typeof message === "string" && message.trim()
        ? message
        : `The request failed (${error.response.status}).`;
    }

    if (error.request) {
      return "Could not reach the PlaceTrack API. Check that the backend is running.";
    }
  }

  return "An unexpected error occurred.";
}

export default apiClient;
