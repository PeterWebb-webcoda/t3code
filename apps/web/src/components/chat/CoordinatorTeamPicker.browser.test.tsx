import "../../index.css";
import { ProviderInstanceId } from "@t3tools/contracts";
import { expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "../../../test/render";
import { CoordinatorTeamPicker } from "./CoordinatorTeamPicker";

it("saves the selected worker instance and model independently of the coordinator", async () => {
  const save = vi.fn(async () => true);
  const instanceId = ProviderInstanceId.make("worker");
  await using _screen = await render(
    <CoordinatorTeamPicker
      team={undefined}
      coordinatorInstanceId={ProviderInstanceId.make("coordinator")}
      coordinator="Coordinator model"
      save={save}
      providers={[
        {
          instanceId: ProviderInstanceId.make("backup"),
          displayName: "Backup",
          enabled: true,
          isAvailable: true,
          models: [
            { slug: "backup-model", name: "Backup model", isCustom: false, capabilities: null },
          ],
        },
        {
          instanceId,
          displayName: "Worker runtime",
          enabled: true,
          isAvailable: true,
          models: [
            { slug: "worker-model", name: "Worker model", isCustom: false, capabilities: null },
          ],
        },
      ]}
    />,
  );
  await page.getByRole("button", { name: "Team", exact: true }).click();
  await expect.element(page.getByText("Coordinator: Coordinator model")).toBeVisible();
  await page.getByRole("combobox", { name: "Review", exact: true }).click();
  await page.getByRole("option", { name: "Worker runtime / Worker model" }).click();
  await page.getByRole("combobox", { name: "Fallback for Review" }).click();
  await expect
    .element(page.getByRole("option", { name: "Worker runtime / Worker model" }))
    .not.toBeInTheDocument();
  await page.getByRole("option", { name: "Backup / Backup model" }).click();
  await page.getByRole("combobox", { name: "Coordinator fallback" }).click();
  await page.getByRole("option", { name: "Worker runtime / Worker model" }).click();
  await page.getByRole("button", { name: "Save team" }).click();
  expect(save).toHaveBeenCalledWith({
    fallback: { providerInstanceId: instanceId, model: "worker-model" },
    workers: [
      {
        role: "review",
        providerInstanceId: instanceId,
        model: "worker-model",
        fallback: { providerInstanceId: "backup", model: "backup-model" },
      },
    ],
  });
});
