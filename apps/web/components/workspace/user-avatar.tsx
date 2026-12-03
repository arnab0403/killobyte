import { User } from "lucide-react";

// Shows the Google profile picture with a simple icon when none was provided.
export function UserAvatar({ name, avatarUrl, className = "size-9" }: {
  name: string;
  avatarUrl: string | null;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={`${name}'s avatar`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-accent/10 bg-cover bg-center ui-accent-ink ${className}`}
      style={avatarUrl ? { backgroundImage: `url("${avatarUrl}")` } : undefined}
    >
      {!avatarUrl && <User aria-hidden="true" className="size-4" />}
    </span>
  );
}
