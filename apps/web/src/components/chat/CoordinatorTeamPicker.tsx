import type {
  CoordinatorTeam,
  OrchestratorMcpTaskRole,
  ProviderInstanceId,
  UsageFallback,
} from "@t3tools/contracts";
import type { ProviderInstanceEntry } from "../../providerInstances";
import { T, useGT } from "gt-react";
import { useState } from "react";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogPopup,
  DialogPanel,
  DialogFooter,
} from "../ui/dialog";
import { Select, SelectTrigger, SelectPopup, SelectItem } from "../ui/select";

type Props = {
  team: CoordinatorTeam | undefined;
  providers: ReadonlyArray<
    Pick<ProviderInstanceEntry, "enabled" | "isAvailable" | "models" | "instanceId" | "displayName">
  >;
  coordinator: string;
  coordinatorInstanceId: ProviderInstanceId;
  save: (team: CoordinatorTeam) => Promise<boolean>;
};

export function CoordinatorTeamPicker({
  team,
  providers,
  coordinator,
  coordinatorInstanceId,
  save,
}: Props) {
  const gt = useGT();
  const [draft, setDraft] = useState<CoordinatorTeam | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const choices = providers
    .filter((provider) => provider.enabled && provider.isAvailable)
    .flatMap((provider) =>
      provider.models.map((model) => ({
        key: JSON.stringify([provider.instanceId, model.slug]),
        providerInstanceId: provider.instanceId,
        model: model.slug,
        label: provider.displayName + " / " + model.name,
      })),
    );
  const roles: Record<OrchestratorMcpTaskRole, string> = {
    implementation: gt("Implementation"),
    review: gt("Review"),
    research: gt("Research"),
    design: gt("Design"),
    test: gt("Testing"),
    general: gt("General"),
  };
  const selectTarget = (
    label: string,
    current: UsageFallback | undefined,
    onChange: (target: UsageFallback | undefined) => void,
    exclude?: ProviderInstanceId,
  ) => {
    const selected = current ? JSON.stringify([current.providerInstanceId, current.model]) : "";
    return (
      <Select
        modal={false}
        value={selected}
        disabled={saving}
        onValueChange={(key) => {
          const choice = choices.find((item) => item.key === key);
          onChange(
            choice
              ? { providerInstanceId: choice.providerInstanceId, model: choice.model }
              : undefined,
          );
        }}
      >
        <SelectTrigger aria-label={label}>
          <span>
            {choices.find((choice) => choice.key === selected)?.label ??
              (current ? current.providerInstanceId + " / " + current.model : gt("Unassigned"))}
          </span>
        </SelectTrigger>
        <SelectPopup>
          <SelectItem value="">{gt("Unassigned")}</SelectItem>
          {choices
            .filter((item) => item.providerInstanceId !== exclude)
            .map((choice) => (
              <SelectItem key={choice.key} value={choice.key}>
                {choice.label}
              </SelectItem>
            ))}
        </SelectPopup>
      </Select>
    );
  };
  return (
    <div>
      <Button
        size="xs"
        variant="outline"
        onClick={() => {
          setFailed(false);
          setDraft(team ?? { workers: [] });
        }}
      >
        {team?.workers.length ? gt("Team ({count})", { count: team.workers.length }) : gt("Team")}
      </Button>
      <Dialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setDraft(null);
        }}
      >
        <DialogPopup>
          <DialogHeader>
            <DialogTitle>
              <T>Coordinator team</T>
            </DialogTitle>
          </DialogHeader>
          {draft && (
            <DialogPanel>
              <p>{gt("Coordinator: {model}", { model: coordinator })}</p>
              <div className="grid gap-1">
                <span>{gt("Coordinator fallback")}</span>
                {selectTarget(
                  gt("Coordinator fallback"),
                  draft.fallback,
                  (fallback) => {
                    setDraft(fallback ? { ...draft, fallback } : { workers: draft.workers });
                  },
                  coordinatorInstanceId,
                )}
              </div>
              {Object.entries(roles).map(([roleKey, label]) => {
                const role = roleKey as OrchestratorMcpTaskRole;
                const current = draft.workers.find((worker) => worker.role === role);
                const rest = draft.workers.filter((worker) => worker.role !== role);
                const fallbackLabel = gt("Fallback for {role}", { role: label });
                return (
                  <div key={role} className="grid grid-cols-[7rem_1fr] items-center gap-2">
                    <span>{label}</span>
                    {selectTarget(label, current, (primary) => {
                      const fallback = current?.fallback;
                      setDraft({
                        ...draft,
                        workers: primary
                          ? [
                              ...rest,
                              {
                                role,
                                ...primary,
                                ...(fallback &&
                                  fallback.providerInstanceId !== primary.providerInstanceId && {
                                    fallback,
                                  }),
                              },
                            ]
                          : rest,
                      });
                    })}
                    {current && (
                      <>
                        <span>{gt("Fallback")}</span>
                        {selectTarget(
                          fallbackLabel,
                          current.fallback,
                          (fallback) => {
                            const { fallback: _old, ...worker } = current;
                            setDraft({
                              ...draft,
                              workers: [...rest, fallback ? { ...worker, fallback } : worker],
                            });
                          },
                          current.providerInstanceId,
                        )}
                      </>
                    )}
                  </div>
                );
              })}
              {failed && (
                <p role="alert">
                  <T>Could not save this team. Try again.</T>
                </p>
              )}
            </DialogPanel>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setDraft(null)}>
              <T>Cancel</T>
            </Button>
            <Button
              disabled={saving || !draft}
              onClick={async () => {
                if (!draft) return;
                setSaving(true);
                try {
                  if (await save(draft)) setDraft(null);
                  else setFailed(true);
                } catch {
                  setFailed(true);
                } finally {
                  setSaving(false);
                }
              }}
            >
              <T>Save team</T>
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
