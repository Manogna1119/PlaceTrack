import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 10_000,
});

export function getApiErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return "The request timed out. Please try again.";
    }

    if (error.response) {
      const message = error.response.data?.message;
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
