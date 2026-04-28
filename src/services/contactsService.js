const { hubspotClient } = require("./hubspotClient");
const { ApiError } = require("../utils/ApiError");

async function findContactIdByEmail(email) {
  // HubSpot Search API (CRM v3)
  const payload = {
    filterGroups: [
      {
        filters: [
          {
            propertyName: "email",
            operator: "EQ",
            value: email
          }
        ]
      }
    ],
    sorts: [],
    properties: ["email"],
    limit: 1,
    after: 0
  };

  const { data } = await hubspotClient.post("/crm/v3/objects/contacts/search", payload);
  const first = data && Array.isArray(data.results) ? data.results[0] : null;
  return first ? first.id : null;
}

async function searchContactByEmail(email) {
  const payload = {
    filterGroups: [
      {
        filters: [
          {
            propertyName: "email",
            operator: "EQ",
            value: email
          }
        ]
      }
    ],
    properties: [
      "email",
      "firstname",
      "lastname",
      "customer_middle_name",
      "phone",
      "customer_type",
      "customer_probability_tier",
      "secondary_email",
      "secondary_phone",
      "nick_name",
      "address",
      "city",
      "state",
      "zip",
      "residential_indicator",
      "estimated_income",
      "estimate_income_code",
      "bolt_tracking_code"
    ],
    limit: 1,
    after: 0
  };

  const { data } = await hubspotClient.post("/crm/v3/objects/contacts/search", payload);
  const first = data && Array.isArray(data.results) ? data.results[0] : null;
  return first || null;
}

function buildContactProperties({
  email,
  firstname,
  lastname,
  customer_middle_name,
  phone,
  customer_type,
  customer_probability_tier,
  customer_profitability_tier,
  secondary_email,
  secondary_phone,
  nick_name,
  address,
  city,
  state,
  zip,
  residential_indicator,
  estimated_income,
  estimate_income_code,
  bolt_tracking_code
}) {
  const properties = {};

  if (email !== undefined) properties.email = email;
  if (firstname !== undefined) properties.firstname = firstname;
  if (lastname !== undefined) properties.lastname = lastname;
  if (customer_middle_name !== undefined) properties.customer_middle_name = customer_middle_name;
  if (phone !== undefined) properties.phone = phone;
  if (customer_type !== undefined) properties.customer_type = customer_type;
  const normalizedCustomerProfitabilityTier =
    customer_probability_tier !== undefined
      ? customer_probability_tier
      : customer_profitability_tier;
  if (normalizedCustomerProfitabilityTier !== undefined) {
    properties.customer_probability_tier = normalizedCustomerProfitabilityTier;
  }
  if (secondary_email !== undefined) properties.secondary_email = secondary_email;
  if (secondary_phone !== undefined) properties.secondary_phone = secondary_phone;
  if (nick_name !== undefined) properties.nick_name = nick_name;
  if (address !== undefined) properties.address = address;
  if (city !== undefined) properties.city = city;
  if (state !== undefined) properties.state = state;
  if (zip !== undefined) properties.zip = zip;
  if (residential_indicator !== undefined) properties.residentialindicator = residential_indicator;
  if (estimated_income !== undefined) properties.estimated_income = estimated_income;
  if (estimate_income_code !== undefined) properties.estimate_income_code = estimate_income_code;
  if (bolt_tracking_code !== undefined) properties.bolt_tracking_code = bolt_tracking_code;

  return properties;
}

async function createContact(input) {
  const properties = buildContactProperties(input);
  const { data } = await hubspotClient.post("/crm/v3/objects/contacts", { properties });
  return data;
}

async function updateContact(contactId, input) {
  const properties = buildContactProperties(input);
  const { data } = await hubspotClient.patch(`/crm/v3/objects/contacts/${contactId}`, {
    properties
  });
  return data;
}

async function upsertContactByEmail({
  email,
  firstname,
  lastname,
  customer_middle_name,
  phone,
  customer_type,
  customer_probability_tier,
  customer_profitability_tier,
  secondary_email,
  secondary_phone,
  nick_name,
  address,
  city,
  state,
  zip,
  residential_indicator,
  estimated_income,
  estimate_income_code,
  bolt_tracking_code
}) {
  try {
    const existingId = await findContactIdByEmail(email);

    if (existingId) {
      const updated = await updateContact(existingId, {
        email,
        firstname,
        lastname,
        customer_middle_name,
        phone,
        customer_type,
        customer_probability_tier,
        customer_profitability_tier,
        secondary_email,
        secondary_phone,
        nick_name,
        address,
        city,
        state,
        zip,
        residential_indicator,
        estimated_income,
        estimate_income_code,
        bolt_tracking_code
      });
      return { action: "updated", contact: updated };
    }

    const created = await createContact({
      email,
      firstname,
      lastname,
      customer_middle_name,
      phone,
      customer_type,
      customer_probability_tier,
      customer_profitability_tier,
      secondary_email,
      secondary_phone,
      nick_name,
      address,
      city,
      state,
      zip,
      residential_indicator,
      estimated_income,
      estimate_income_code,
      bolt_tracking_code
    });
    return { action: "created", contact: created };
  } catch (err) {
    // Convert HubSpot/axios errors into a friendly ApiError
    if (err.response) {
      const status = err.response.status;
      const hubspotPayload = err.response.data;

      let message = "HubSpot API error";
      if (status === 401) message = "Unauthorized: check HUBSPOT_ACCESS_TOKEN";
      if (status === 403) message = "Forbidden: token missing required scopes/permissions";
      if (status === 400) message = "Bad request: invalid contact payload";

      throw new ApiError(status, message, { hubspot: hubspotPayload });
    }

    if (err.request) {
      throw new ApiError(502, "No response from HubSpot API", { detail: err.message });
    }

    throw err;
  }
}

module.exports = {
  upsertContactByEmail,
  searchContactByEmail,
  createContact
};

