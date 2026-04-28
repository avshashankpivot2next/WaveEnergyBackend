const { hubspotClient } = require("./hubspotClient");
const { ApiError } = require("../utils/ApiError");

// If "Premise" is a renamed Company object, HubSpot API type remains "companies".
const DEFAULT_PREMISE_OBJECT_TYPE = process.env.HUBSPOT_PREMISE_OBJECT_TYPE || "companies";

function buildPremiseProperties({
  name,
  phone,
  aacount_type,
  account_type,
  commodity_type,
  premise_address,
  city,
  state,
  zip,
  house_number,
  meter_number,
  service_account_number,
  residential_indicator,
  residentialindicator,
  service_id,
  street_prefix,
  utility
}) {
  const properties = {};

  const normalizedAccountType =
    aacount_type !== undefined ? aacount_type : account_type;

  if (name !== undefined) properties.name = name;
  if (phone !== undefined) properties.phone = phone;
  if (normalizedAccountType !== undefined) {
    const normalizedAccountTypeValue = String(normalizedAccountType).trim().toLowerCase();
    if (normalizedAccountTypeValue !== "new" && normalizedAccountTypeValue !== "renewal") {
      throw new ApiError(400, "Validation error", {
        field: "account_type",
        message: "account_type must be New or Renewal"
      });
    }
    properties.account_type = normalizedAccountTypeValue === "new" ? "New" : "Renewal";
  }
  if (commodity_type !== undefined) {
    const normalizedCommodityType = String(commodity_type).trim().toLowerCase();
    if (normalizedCommodityType !== "gas") {
      throw new ApiError(400, "Validation error", {
        field: "commodity_type",
        message: "commodity_type must be Gas"
      });
    }
    properties.commodity_type = "Gas";
  }
  if (premise_address !== undefined) properties.premise_address = premise_address;
  if (city !== undefined) properties.city = city;
  if (state !== undefined) properties.state = state;
  if (zip !== undefined) properties.zip = zip;
  if (house_number !== undefined) properties.house_number = house_number;
  if (meter_number !== undefined) properties.meter_number = meter_number;
  if (service_account_number !== undefined) properties.service_account_number = service_account_number;
  const normalizedResidentialIndicator =
    residentialindicator !== undefined ? residentialindicator : residential_indicator;
  if (normalizedResidentialIndicator !== undefined) {
    properties.residentialindicator = normalizedResidentialIndicator;
  }
  if (service_id !== undefined) properties.service_id = service_id;
  if (street_prefix !== undefined) properties.street_prefix = street_prefix;
  if (utility !== undefined) properties.utility = utility;

  return properties;
}

async function createPremise(input) {
  try {
    const properties = buildPremiseProperties(input || {});

    const objectType = process.env.HUBSPOT_PREMISE_OBJECT_TYPE || DEFAULT_PREMISE_OBJECT_TYPE;
    const { data } = await hubspotClient.post(`/crm/v3/objects/${objectType}`, { properties });
    return data;
  } catch (err) {
    if (err.response) {
      const status = err.response.status;
      const hubspotPayload = err.response.data;

      let message = "HubSpot API error";
      if (status === 401) message = "Unauthorized: check HUBSPOT_ACCESS_TOKEN";
      if (status === 403) message = "Forbidden: token missing required scopes/permissions";
      if (status === 400) message = "Bad request: invalid premise payload";

      throw new ApiError(status, message, { hubspot: hubspotPayload });
    }

    if (err.request) {
      throw new ApiError(502, "No response from HubSpot API", { detail: err.message });
    }

    throw err;
  }
}

module.exports = {
  createPremise,
  DEFAULT_PREMISE_OBJECT_TYPE
};
