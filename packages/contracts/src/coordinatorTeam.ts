import * as Schema from "effect/Schema";
import { ProviderInstanceId } from "./providerInstance.ts";
import { TrimmedNonEmptyString } from "./baseSchemas.ts";

export const OrchestratorMcpTaskRole = Schema.Literals([
  "implementation",
  "research",
  "review",
  "design",
  "test",
  "general",
]);
export type OrchestratorMcpTaskRole = typeof OrchestratorMcpTaskRole.Type;

export const CoordinatorTeam = Schema.Struct({
  workers: Schema.Array(
    Schema.Struct({
      role: OrchestratorMcpTaskRole,
      providerInstanceId: ProviderInstanceId,
      model: TrimmedNonEmptyString,
    }),
  ).check(
    Schema.isMaxLength(6),
    Schema.makeFilter(
      (workers) =>
        new Set(workers.map((worker) => worker.role)).size === workers.length ||
        "Assign each role once.",
    ),
  ),
});
export type CoordinatorTeam = typeof CoordinatorTeam.Type;
