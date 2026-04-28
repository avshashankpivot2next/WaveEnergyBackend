const { hubspotClient } = require("./hubspotClient");
const { ApiError } = require("../utils/ApiError");
const { createContact, upsertContactByEmail } = require("./contactsService");
const { createDeal } = require("./dealsService");
const { createPremise, DEFAULT_PREMISE_OBJECT_TYPE } = require("./premisesService");

/** Default HubSpot-defined association: deal → contact (same as your script uses `3`). */
const DEFAULT_DEAL_TO_CONTACT_ASSOCIATION_TYPE_ID = 3;

function buildPremiseName(name, firstname, lastname) {
  if (name !== undefined && name !== null) return name;
  const fallback = [firstname, lastname].filter(Boolean).join(" ");
  return typeof fallback === "string" && fallback.trim() ? fallback.trim() : undefined;
}

function toApiError(err, fallbackMessage) {
  if (err.response) {
    const status = err.response.status;
    const hubspotPayload = err.response.data;
    let message = fallbackMessage || "HubSpot API error";
    if (status === 401) message = "Unauthorized: check HUBSPOT_ACCESS_TOKEN";
    if (status === 403) message = "Forbidden: token missing required scopes/permissions";
    if (status === 400) message = "Bad request";
    throw new ApiError(status, message, { hubspot: hubspotPayload });
  }
  if (err.request) {
    throw new ApiError(502, "No response from HubSpot API", { detail: err.message });
  }
  throw err;
}

/**
 * Links a deal to a contact so the deal appears on the contact record (and vice versa).
 * @see https://developers.hubspot.com/docs/api/crm/associations
 */
async function associateDealToContact(dealId, contactId, associationTypeId = DEFAULT_DEAL_TO_CONTACT_ASSOCIATION_TYPE_ID) {
  try {
    await hubspotClient.put(
      `/crm/v3/objects/deals/${dealId}/associations/contacts/${contactId}/${associationTypeId}`,
      {}
    );
  } catch (err) {
    toApiError(err, "Bad request: could not associate deal with contact");
  }
}

/**
 * Uses HubSpot v4 default association for standard/custom object pairing.
 */
async function associateObjectsDefault(fromObjectType, fromObjectId, toObjectType, toObjectId) {
  try {
    await hubspotClient.put(
      `/crm/v4/objects/${fromObjectType}/${fromObjectId}/associations/default/${toObjectType}/${toObjectId}`,
      {}
    );
  } catch (err) {
    toApiError(err, "Bad request: could not create default object association");
  }
}

/**
 * Full flow: create contact → create deal → associate deal ↔ contact.
 */
async function createEnrollment({
  email,
  firstname,
  lastname,
  customer_middle_name,
  name,
  phone,
  customer_type,
  customer_probability_tier,
  customer_profitability_tier,
  secondary_email,
  secondary_phone,
  nick_name,
  nickname,
  address,
  city,
  state,
  zip,
  residential_indicator,
  estimated_income,
  estimate_income_code,
  bolt_tracking_code,
  dealname,
  pipeline,
  dealstage,
  amount,
  closedate,
  dealtype,
  contract_end_date,
  contract_start_date,
  utility,
  esco,
  esco_name,
  enrollment_source,
  billing_due_date,
  customer_type_at_enrollment,
  agent_name,
  marketer_id,
  account,
  agent_id,
  cancel_reason,
  complete,
  market_id,
  passed_review,
  rate_plan,
  rewards_program,
  associationTypeId,
  aacount_type,
  account_type,
  commodity_type,
  premise_address,
  house_number,
  meter_number,
  service_account_number,
  residentialindicator,
  service_id,
  street_prefix
}) {
  let contact;
  let deal;
  let premise;

  try {
    contact = await createContact({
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
      nick_name: nick_name !== undefined ? nick_name : nickname,
      address,
      city,
      state,
      zip,
      residential_indicator,
      estimated_income,
      estimate_income_code,
      bolt_tracking_code
    });
  } catch (err) {
    toApiError(err, "Bad request: invalid contact payload");
  }

  try {
    deal = await createDeal({
      dealname,
      pipeline,
      dealstage,
      amount,
      closedate,
      dealtype,
      contract_end_date,
      contract_start_date,
      utility,
      esco,
      esco_name,
      enrollment_source,
      billing_due_date,
      customer_type_at_enrollment,
      agent_name,
      marketer_id,
      account,
      agent_id,
      cancel_reason,
      complete,
      market_id,
      passed_review,
      rate_plan,
      rewards_program
    });
  } catch (err) {
    throw err;
  }

  try {
    premise = await createPremise({
      name: buildPremiseName(name, firstname, lastname),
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
    });
  } catch (err) {
    throw err;
  }

  const typeId =
    associationTypeId !== undefined && associationTypeId !== null
      ? Number(associationTypeId)
      : DEFAULT_DEAL_TO_CONTACT_ASSOCIATION_TYPE_ID;

  await associateDealToContact(deal.id, contact.id, typeId);
  await associateObjectsDefault("contacts", contact.id, DEFAULT_PREMISE_OBJECT_TYPE, premise.id);
  await associateObjectsDefault("deals", deal.id, DEFAULT_PREMISE_OBJECT_TYPE, premise.id);

  return {
    contact,
    deal,
    premise,
    association: {
      dealId: deal.id,
      contactId: contact.id,
      associationTypeId: typeId
    }
  };
}

/**
 * Variant that avoids duplicate contacts: search by email, update if exists, else create.
 * Then creates a deal and associates it to that contact.
 */
async function upsertEnrollment(input) {
  const {
    email,
    firstname,
    lastname,
    customer_middle_name,
    name,
    phone,
    customer_type,
    customer_probability_tier,
    customer_profitability_tier,
    secondary_email,
    secondary_phone,
    nick_name,
    nickname,
    address,
    city,
    state,
    zip,
    residential_indicator,
    estimated_income,
    estimate_income_code,
    bolt_tracking_code,
    associationTypeId,
    aacount_type,
    account_type,
    commodity_type,
    premise_address,
    house_number,
    meter_number,
    service_account_number,
    residentialindicator,
    service_id,
    street_prefix,
    ...dealFields
  } = input || {};

  let contactResult;
  let premise;
  try {
    contactResult = await upsertContactByEmail({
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
      nick_name: nick_name !== undefined ? nick_name : nickname,
      address,
      city,
      state,
      zip,
      residential_indicator,
      estimated_income,
      estimate_income_code,
      bolt_tracking_code
    });
  } catch (err) {
    throw err;
  }

  let deal;
  try {
    deal = await createDeal(dealFields);
  } catch (err) {
    throw err;
  }

  try {
    premise = await createPremise({
      name: buildPremiseName(name, firstname, lastname),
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
      utility: dealFields.utility
    });
  } catch (err) {
    throw err;
  }

  const typeId =
    associationTypeId !== undefined && associationTypeId !== null
      ? Number(associationTypeId)
      : DEFAULT_DEAL_TO_CONTACT_ASSOCIATION_TYPE_ID;

  await associateDealToContact(deal.id, contactResult.contact.id, typeId);
  await associateObjectsDefault("contacts", contactResult.contact.id, DEFAULT_PREMISE_OBJECT_TYPE, premise.id);
  await associateObjectsDefault("deals", deal.id, DEFAULT_PREMISE_OBJECT_TYPE, premise.id);

  return {
    contactAction: contactResult.action,
    contact: contactResult.contact,
    deal,
    premise,
    association: {
      dealId: deal.id,
      contactId: contactResult.contact.id,
      associationTypeId: typeId
    }
  };
}

module.exports = {
  createEnrollment,
  upsertEnrollment,
  associateDealToContact,
  DEFAULT_DEAL_TO_CONTACT_ASSOCIATION_TYPE_ID
};
