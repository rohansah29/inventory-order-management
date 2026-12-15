export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

// auth header for every protected request
export const getHeaders = () => {
  const token = localStorage.getItem("token");
  return { headers: { Authorization: `Bearer ${token}` } };
};

// readable message from any axios error
export const getErrorMsg = (err) => {
  const data = err?.response?.data;
  if (data?.details?.length) return `${data.error} ${data.details.join(" | ")}`;
  return data?.error || data?.msg || "Something went wrong";
};
