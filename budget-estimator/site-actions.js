// Registers the Budget Estimator's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the
// names in "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps an operation of the page (App.page in js/app.js), so the
// assistant and the manual UI share one set of rules. Operations return
// {ok: false, reason, field} when they refuse input, before changing
// anything, and throw only on unexpected failures.
// js/app.js is imported by the same URL index.html uses, so there is one page state.
import { App } from "./js/app.js";
import { CostData } from "./js/cost-data.js";

/**
 * Describes the estimator's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.estimateAction());
    actions.register(SiteActions.setFormAction());
  }

  /**
   * Describe the read action that returns the cost tables and page state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_estimator_state",
      description: "Read the estimator's cost tables (per destination: daily totals per person for each travel style, and the one-way flight estimate from Jakarta), what each style means, the page's current form and last estimate, and the partner sites with their links. Call it before answering about costs, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the estimate read.
   *
   * :return: The action definition.
   */
  static estimateAction() {
    return {
      name: "estimate_trip",
      description: "Estimate one trip's cost in IDR from this site's tables: daily accommodation, food, local transport and activities for the destination and style, times days and travelers, plus return flights from Jakarta. Returns the breakdown and totals, or ok false with a reason. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["destinationId", "days", "travelers", "style"],
        properties: {
          destinationId: {
            type: "string",
            enum: CostData.ids(),
            description: "Destination id from website_get_estimator_state.",
          },
          days: {
            type: "integer",
            minimum: 0,
            maximum: 90,
            description: "How many days at the destination. The site refuses counts outside 1 to 60 with its own message.",
          },
          travelers: {
            type: "integer",
            minimum: 0,
            maximum: 30,
            description: "How many people. The site refuses counts outside 1 to 20 with its own message.",
          },
          style: {
            type: "string",
            enum: CostData.STYLES,
            description: "Travel style: backpacker, midrange or comfort.",
          },
        },
      },
      execute: SiteActions.estimate,
    };
  }

  /**
   * Estimate through the page's own computation.
   *
   * :param args: The validated arguments.
   * :return: The estimate, or {ok: false, reason, field}.
   */
  static estimate(args) {
    return App.page.estimate(args.destinationId, args.days, args.travelers, args.style);
  }

  /**
   * Describe the reversible form write.
   *
   * :return: The action definition.
   */
  static setFormAction() {
    return {
      name: "set_estimate_form",
      description: "Call it only when the visitor asks. Fill the page's estimate form (destination, days, travelers, style) and show the estimate on the page. Returns the updated state with the estimate, or ok false with a reason. Books nothing.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["destinationId", "days", "travelers", "style"],
        properties: {
          destinationId: {
            type: "string",
            enum: CostData.ids(),
            description: "Destination id from website_get_estimator_state.",
          },
          days: {
            type: "integer",
            minimum: 0,
            maximum: 90,
            description: "How many days at the destination.",
          },
          travelers: {
            type: "integer",
            minimum: 0,
            maximum: 30,
            description: "How many people.",
          },
          style: {
            type: "string",
            enum: CostData.STYLES,
            description: "Travel style: backpacker, midrange or comfort.",
          },
        },
      },
      execute: SiteActions.setForm,
    };
  }

  /**
   * Fill the form through the page's own operation.
   *
   * :param args: The validated arguments.
   * :return: The updated state, or {ok: false, reason, field}.
   */
  static setForm(args) {
    return App.page.setForm(args.destinationId, args.days, args.travelers, args.style);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
