import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

  it.each([
    ["/", "/"],
    ["/hub", "/_clinic/hub"],
    ["/scan/P-1001", "/_clinic/scan/$patientId"],
    ["/report/P-1001", "/_clinic/report/$patientId"],
  ])("%s opens its workflow page", (path, routeId) => {
    const leaf = router.matchRoutes(path).at(-1)?.routeId;
    expect(leaf).not.toBe(rootRouteId);
    expect(leaf).toBe(routeId);
  });
});
