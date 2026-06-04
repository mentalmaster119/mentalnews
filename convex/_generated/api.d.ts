/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ai from "../ai.js";
import type * as autoCollect from "../autoCollect.js";
import type * as autoCollectDb from "../autoCollectDb.js";
import type * as calendar from "../calendar.js";
import type * as contents from "../contents.js";
import type * as crons from "../crons.js";
import type * as manualCollect from "../manualCollect.js";
import type * as newsletters from "../newsletters.js";
import type * as rssCollect from "../rssCollect.js";
import type * as settings from "../settings.js";
import type * as snsGenerator from "../snsGenerator.js";
import type * as snsPosts from "../snsPosts.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ai: typeof ai;
  autoCollect: typeof autoCollect;
  autoCollectDb: typeof autoCollectDb;
  calendar: typeof calendar;
  contents: typeof contents;
  crons: typeof crons;
  manualCollect: typeof manualCollect;
  newsletters: typeof newsletters;
  rssCollect: typeof rssCollect;
  settings: typeof settings;
  snsGenerator: typeof snsGenerator;
  snsPosts: typeof snsPosts;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
