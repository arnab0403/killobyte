import { Check, X } from "lucide-react";

const ALLOWED_ACCESS = [
  "Use your Google account ID, name, email, and avatar to sign you in",
];

const NEVER_ACCESS = [
  "Read or change your Google Drive files during sign-in",
];

type PermissionGroupProps = {
  title: string;
  items: string[];
  isAllowed: boolean;
};

// One column of the permissions summary, with a check or cross beside each line.
function PermissionGroup({ title, items, isAllowed }: PermissionGroupProps) {
  const Icon = isAllowed ? Check : X;

  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-secondary">
        {title}
      </span>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-sm leading-6 text-foreground">
            <span
              className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                isAllowed ? "bg-emerald-100 text-emerald-800" : "border bg-surface-muted text-secondary"
              }`}
            >
              <Icon className="size-3" strokeWidth={3} />
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Shows sign-in permissions and explains the Drive permission step that follows.
export function PermissionList() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-surface/55 p-4 sm:p-5">
      <PermissionGroup title="Used to sign in" items={ALLOWED_ACCESS} isAllowed />
      <PermissionGroup title="Outside sign-in" items={NEVER_ACCESS} isAllowed={false} />
      <p className="text-sm leading-6 text-secondary">
        Next, Google asks for Drive access so you can choose images and save optimized copies. You can skip it and connect Drive later from your dashboard.
      </p>
    </div>
  );
}
