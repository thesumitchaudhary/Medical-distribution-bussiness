import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  IdCard,
  Mail,
  Phone,
  RefreshCcw,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import {
  getCurrentAdmin,
  type AdminResponse,
} from "../services/admin-api";
import {
  getCurrentStore,
  type StoreResponse,
} from "../services/store-api";
import type { RootState } from "../store/store";

type AccountRole = "admin" | "store";

type AccountProps = {
  open: boolean;
  role: AccountRole;
  onOpenChange: (open: boolean) => void;
};

type AccountProfile = {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  organization: string;
  contact: string;
  initials: string;
};

const getInitials = (name: string, email: string) => {
  const source = name.trim() || email.trim();

  return (
    source
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "AC"
  );
};

const normalizeAdmin = (admin: AdminResponse): AccountProfile => ({
  id: admin.id,
  name: admin.adminName,
  email: admin.email,
  roleLabel: "Admin",
  organization: "BISUPPLY",
  contact: "Not added",
  initials: getInitials(admin.adminName, admin.email),
});

const normalizeStore = (store: StoreResponse): AccountProfile => {
  const name = store.personName ?? store.storeName ?? "Store account";
  const organization = store.storeName ?? "Store not added";

  return {
    id: store.id,
    name,
    email: store.email,
    roleLabel: "Store",
    organization,
    contact: store.contact ?? "Not added",
    initials: getInitials(name, store.email),
  };
};

const getFallbackProfile = (role: AccountRole): AccountProfile => ({
  id: "Not available",
  name: role === "admin" ? "Admin account" : "Store account",
  email: "Not available",
  roleLabel: role === "admin" ? "Admin" : "Store",
  organization: role === "admin" ? "BISUPPLY" : "Store not added",
  contact: "Not added",
  initials: role === "admin" ? "AD" : "ST",
});

const fetchAccountProfile = async (
  role: AccountRole,
): Promise<AccountProfile> => {
  if (role === "admin") {
    const response = await getCurrentAdmin();

    if (!response.success) {
      throw new Error(response.message);
    }

    return normalizeAdmin(response.data);
  }

  const response = await getCurrentStore();

  if (!response.success) {
    throw new Error(response.message);
  }

  return normalizeStore(response.data);
};

const getAuthProfile = (
  role: AccountRole,
  user: AdminResponse | StoreResponse | null,
) => {
  if (!user) return null;

  if (role === "admin" && "adminName" in user) {
    return normalizeAdmin(user);
  }

  if (role === "store" && "storeName" in user) {
    return normalizeStore(user);
  }

  return null;
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;

  return "Account details could not be loaded";
};

export default function Account({ onOpenChange, open, role }: AccountProps) {
  const authUser = useSelector((state: RootState) =>
    state.auth.role === role ? state.auth.user : null,
  );
  const authProfile = useMemo(
    () => getAuthProfile(role, authUser),
    [authUser, role],
  );
  const accountQuery = useQuery({
    enabled: open,
    queryKey: ["account", role],
    queryFn: () => fetchAccountProfile(role),
    retry: false,
  });

  const profile =
    accountQuery.data ?? authProfile ?? getFallbackProfile(role);
  const title = role === "admin" ? "Admin Account" : "Store Account";

  const detailRows = [
    {
      label: "Name",
      value: profile.name,
      icon: <UserRound className="size-4 text-primary" />,
    },
    {
      label: "Email",
      value: profile.email,
      icon: <Mail className="size-4 text-primary" />,
    },
    {
      label: role === "admin" ? "Organization" : "Store",
      value: profile.organization,
      icon: <Building2 className="size-4 text-primary" />,
    },
    {
      label: "Contact",
      value: profile.contact,
      icon: <Phone className="size-4 text-primary" />,
    },
  ];

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-lg">
          <div className="max-h-[calc(100vh-2rem)] overflow-y-auto">
            <div className="border-b border-border/60 p-6 pr-14">
              <DialogPrimitive.Title className="text-lg font-semibold">
                {title}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">
                Account information linked to this dashboard.
              </DialogPrimitive.Description>
            </div>

            <DialogPrimitive.Close asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute right-4 top-4"
                aria-label="Close account modal"
              >
                <X className="size-4" />
              </Button>
            </DialogPrimitive.Close>

            <div className="grid gap-4 p-6 lg:grid-cols-[minmax(0,1fr)_280px]">
              <section className="grid gap-4">
                {accountQuery.isError ? (
                  <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>{getErrorMessage(accountQuery.error)}</span>
                  </div>
                ) : null}

                <div className="flex flex-col gap-5 rounded-lg border bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-primary text-lg font-semibold text-primary-foreground">
                      {profile.initials}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold">
                        {profile.name}
                      </h2>
                      <p className="mt-1 truncate text-sm text-muted-foreground">
                        {profile.email}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                    <BadgeCheck className="size-4" />
                    Active
                  </span>
                </div>

                <div className="rounded-lg border p-5">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Profile Details</h3>
                      <p className="text-sm text-muted-foreground">
                        Basic account details.
                      </p>
                    </div>
                    <IdCard className="size-5 text-primary" />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {detailRows.map((row) => (
                      <label className="grid gap-2" key={row.label}>
                        <span className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
                          {row.icon}
                          {row.label}
                        </span>
                        <Input value={row.value} readOnly />
                      </label>
                    ))}
                  </div>
                </div>
              </section>

              <aside className="grid content-start gap-4">
                <div className="rounded-lg border p-5">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Access</h3>
                      <p className="text-sm text-muted-foreground">
                        Current permissions.
                      </p>
                    </div>
                    <ShieldCheck className="size-5 text-primary" />
                  </div>

                  <div className="grid gap-3">
                    <div className="rounded-lg border bg-muted/30 p-4">
                      <p className="text-sm text-muted-foreground">Role</p>
                      <p className="mt-2 font-semibold">
                        {profile.roleLabel}
                      </p>
                    </div>
                    <div className="rounded-lg border bg-muted/30 p-4">
                      <p className="text-sm text-muted-foreground">
                        Account ID
                      </p>
                      <p className="mt-2 break-all text-sm font-medium">
                        {profile.id}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  disabled={accountQuery.isFetching}
                  onClick={() => accountQuery.refetch()}
                >
                  <RefreshCcw
                    className={`size-4 ${
                      accountQuery.isFetching ? "animate-spin" : ""
                    }`}
                  />
                  Refresh
                </Button>
              </aside>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
