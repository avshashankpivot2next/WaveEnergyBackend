const express = require("express");
const axios = require("axios");
const { createEnrollment } = require("../services/enrollmentService");
const { ApiError } = require("../utils/ApiError");

const router = express.Router();
const HUBSPOT_BASE_URL = process.env.HUBSPOT_BASE_URL || "https://api.hubapi.com";
const HUBSPOT_TOKEN = process.env.HUBSPOT_TOKEN || process.env.HUBSPOT_ACCESS_TOKEN;
const hubspot = axios.create({
  baseURL: HUBSPOT_BASE_URL,
  headers: {
    Authorization: HUBSPOT_TOKEN ? `Bearer ${HUBSPOT_TOKEN}` : undefined,
    "Content-Type": "application/json"
  }
});

async function getAllObjects(objectType) {
  let results = [];
  let after;

  do {
    const response = await hubspot.get(`/crm/v3/objects/${objectType}`, {
      params: {
        limit: 100,
        after
      }
    });

    results = results.concat(response.data.results || []);
    after = response.data.paging && response.data.paging.next
      ? response.data.paging.next.after
      : undefined;
  } while (after);

  return results;
}

/**
 * Full enrollment: create contact → create deal → associate (deal appears on contact).
 * Same flow as HubSpot script: contact + deal + PUT association.
 */
router.post("/create-enrollment", async (req, res, next) => {
  try {
    const body = req.body || {};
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
    } = body;

    if (!email || typeof email !== "string") {
      throw new ApiError(400, "Validation error", {
        field: "email",
        message: "email is required and must be a string"
      });
    }
    if (!firstname || typeof firstname !== "string") {
      throw new ApiError(400, "Validation error", {
        field: "firstname",
        message: "firstname is required and must be a string"
      });
    }
    if (!lastname || typeof lastname !== "string") {
      throw new ApiError(400, "Validation error", {
        field: "lastname",
        message: "lastname is required and must be a string"
      });
    }
    if (!dealname || typeof dealname !== "string") {
      throw new ApiError(400, "Validation error", {
        field: "dealname",
        message: "dealname is required and must be a string"
      });
    }

    const result = await createEnrollment({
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
      residential_indicator,
      residentialindicator,
      service_id,
      street_prefix
    });

    res.status(201).json({
      ok: true,
      action: "created",
      contact: result.contact,
      deal: result.deal,
      premise: result.premise,
      association: result.association
    });
  } catch (err) {
    next(err);
  }
});

router.get("/api/all-data", async (req, res, next) => {
  try {
    if (!HUBSPOT_TOKEN) {
      throw new ApiError(500, "Server configuration error", {
        field: "HUBSPOT_TOKEN",
        message: "Set HUBSPOT_TOKEN (or HUBSPOT_ACCESS_TOKEN) in environment variables"
      });
    }

    const premiseObjectTypeId = req.query && req.query.premiseObjectTypeId
      ? req.query.premiseObjectTypeId
      : (process.env.HUBSPOT_PREMISE_OBJECT_TYPE || "companies");

    const [contacts, deals, premises] = await Promise.all([
      getAllObjects("contacts"),
      getAllObjects("deals"),
      getAllObjects(premiseObjectTypeId)
    ]);

    return res.json({
      ok: true,
      contacts,
      deals,
      premises
    });
  } catch (error) {
    if (error.response) {
      return next(
        new ApiError(error.response.status || 500, "Failed to fetch HubSpot data", {
          hubspot: error.response.data
        })
      );
    }
    return next(error);
  }
});

module.exports = router;

