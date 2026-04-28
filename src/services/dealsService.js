const { hubspotClient } = require("./hubspotClient");
const { ApiError } = require("../utils/ApiError");

function buildDealProperties({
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
  acoount,
  account,
  agent_id,
  cancel_reason,
  complete,
  market_id,
  passed_review,
  rate_plan,
  rewards_program
}) {
  const properties = {};
  const normalizedAcoount = acoount !== undefined ? acoount : account;

  if (dealname !== undefined) properties.dealname = dealname;
  const defaultPipeline = process.env.HUBSPOT_DEFAULT_DEAL_PIPELINE_ID || "3707792579";
  if (pipeline !== undefined) properties.pipeline = pipeline;
  if (pipeline === undefined && defaultPipeline) properties.pipeline = defaultPipeline;
  if (dealstage !== undefined) properties.dealstage = dealstage;
  if (amount !== undefined) properties.amount = String(amount);
  if (closedate !== undefined) properties.closedate = closedate;
  if (dealtype !== undefined) properties.dealtype = dealtype;
  if (contract_end_date !== undefined) properties.contract_end_date = contract_end_date;
  if (contract_start_date !== undefined) properties.contract_start_date = contract_start_date;
  if (utility !== undefined) properties.utility = utility;
  if (esco !== undefined) properties.esco = esco;
  if (esco_name !== undefined) properties.esco_name = esco_name;
  if (enrollment_source !== undefined) properties.enrollment_source = enrollment_source;
  if (billing_due_date !== undefined) properties.billing_due_date = billing_due_date;
  if (customer_type_at_enrollment !== undefined) properties.customer_type_at_enrollment = customer_type_at_enrollment;
  if (agent_name !== undefined) properties.agent_name = agent_name;
  if (marketer_id !== undefined) properties.marketer_id = marketer_id;
  if (normalizedAcoount !== undefined) properties.acoount = normalizedAcoount;
  if (agent_id !== undefined) properties.agent_id = agent_id;
  if (cancel_reason !== undefined) properties.cancel_reason = cancel_reason;
  if (complete !== undefined) properties.complete = complete;
  if (market_id !== undefined) properties.market_id = market_id;
  if (passed_review !== undefined) properties.passed_review = passed_review;
  if (rate_plan !== undefined) properties.rate_plan = rate_plan;
  if (rewards_program !== undefined) properties.rewards_program = rewards_program;

  return properties;
}

async function createDeal(input) {
  try {
    const properties = buildDealProperties(input);
    const { data } = await hubspotClient.post("/crm/v3/objects/deals", { properties });
    return data;
  } catch (err) {
    if (err.response) {
      const status = err.response.status;
      const hubspotPayload = err.response.data;

      let message = "HubSpot API error";
      if (status === 401) message = "Unauthorized: check HUBSPOT_ACCESS_TOKEN";
      if (status === 403) message = "Forbidden: token missing required scopes/permissions";
      if (status === 400) message = "Bad request: invalid deal payload";

      throw new ApiError(status, message, { hubspot: hubspotPayload });
    }

    if (err.request) {
      throw new ApiError(502, "No response from HubSpot API", { detail: err.message });
    }

    throw err;
  }
}

module.exports = { createDeal };

