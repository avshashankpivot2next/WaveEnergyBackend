const axios = require("axios");
const { ApiError } = require("../utils/ApiError");

function getAccessToken() {
  const token = process.env.HUBSPOT_ACCESS_TOKEN;
  if (!token) {
    throw new ApiError(
      500,
      "Server misconfigured: missing HUBSPOT_ACCESS_TOKEN (set it in your .env)",
      { envVar: "HUBSPOT_ACCESS_TOKEN" }
    );
  }
  return token;
}

const hubspotClient = axios.create({
  baseURL: process.env.HUBSPOT_BASE_URL || "https://api.hubapi.com",
  timeout: 15000
});

hubspotClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  config.headers = config.headers || {};
  config.headers.Authorization = `Bearer ${token}`;
  config.headers["Content-Type"] = "application/json";
  return config;
});

module.exports = { hubspotClient };

