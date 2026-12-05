"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

export const SidebarProvider = Dialog.Root;
export const SidebarTrigger = Dialog.Trigger;
export const SidebarClose = Dialog.Close;

// Adapts shadcn's Sheet-backed mobile Sidebar to the shared workspace navigation.
export function Sidebar({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay
        data-slot="sheet-overlay"
        className="fixed inset-0 z-[60] bg-black/30 duration-200 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=open]:animate-in md:hidden"
      />
      <Dialog.Content
        data-slot="sidebar"
        data-sidebar="sidebar"
        data-mobile="true"
        className="fixed inset-y-0 left-0 z-[60] flex w-3/4 max-w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-lg duration-200 data-[state=closed]:slide-out-to-left-full data-[state=open]:slide-in-from-left-full motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=open]:animate-in md:hidden"
      >
        <div data-slot="sidebar-header" className="flex items-center justify-between gap-2 border-b border-sidebar-border p-4">
          <Dialog.Title className="flex min-w-0 items-center gap-2 text-base font-semibold">
            {heading}
          </Dialog.Title>
          <Dialog.Description className="sr-only">Workspace navigation and account details.</Dialog.Description>
          <SidebarClose type="button" aria-label="Close navigation menu" className="ui-action-icon shrink-0">
            <X aria-hidden="true" className="size-5" />
          </SidebarClose>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
