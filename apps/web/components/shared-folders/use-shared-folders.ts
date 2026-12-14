import { useEffect, useRef, useState } from "react";
import {
  requestSharedFolderRefresh,
  requestSharedFolderStatus,
  requestSharedImagePage,
  type DiscoverySummary,
  type SharedFolderResult,
  type SharedFolderStatus,
  type SharedImagePage,
} from "@/lib/api/shared-folders";

export type SharedFoldersState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "trial-off" }
  | { status: "error"; message: string }
  | { status: "ready"; folder: SharedFolderStatus; imagePage: SharedImagePage };

const LOAD_FAILURE_MESSAGE = "Your shared folders could not be loaded. Try again.";

// Turns a failed request into the page state that explains it.
function toProblemState(result: Exclude<SharedFolderResult<unknown>, { status: "ready" }>): SharedFoldersState {
  if (result.status === "signed-out" || result.status === "trial-off") return { status: result.status };
  return { status: "error", message: result.message };
}

// Loads the sharing details and one page of images together, so the page never shows one without the other.
async function loadSharedFolders(page: number): Promise<SharedFoldersState> {
  try {
    const [folder, imagePage] = await Promise.all([requestSharedFolderStatus(), requestSharedImagePage(page)]);
    if (folder.status !== "ready") return toProblemState(folder);
    if (imagePage.status !== "ready") return toProblemState(imagePage);
    return { status: "ready", folder: folder.value, imagePage: imagePage.value };
  } catch {
    return { status: "error", message: LOAD_FAILURE_MESSAGE };
  }
}

// Explains a finished Refresh in one line, including when a very large share was cut short.
function describeRefresh(summary: DiscoverySummary) {
  const found = `Found ${summary.imageCount} ${summary.imageCount === 1 ? "image" : "images"} in ${summary.sharedItemCount} shared ${summary.sharedItemCount === 1 ? "item" : "items"}.`;
  return summary.truncated ? `${found} Only the first ${summary.imageCount} are shown; share a smaller folder to see the rest.` : found;
}

// Asks the server to look again at what the user shared, and says what happened.
async function runRefresh(): Promise<string> {
  try {
    const result = await requestSharedFolderRefresh();
    if (result.status === "ready") return describeRefresh(result.value);
    if (result.status === "busy" || result.status === "error") return result.message;
    return "Your shared folders could not be checked.";
  } catch {
    return "Your shared folders could not be checked. Try again.";
  }
}

// Loads the user's shared images, checks Drive again when the page opens, and handles Refresh and paging.
export function useSharedFolders() {
  const [state, setState] = useState<SharedFoldersState>({ status: "loading" });
  const [isRefreshing, setIsRefreshing] = useState(true);
  const [isChangingPage, setIsChangingPage] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);
  const currentPageRef = useRef(1);

  // Shows what is already known straight away, then checks Drive for newly shared folders.
  useEffect(() => {
    let isCurrent = true;
    loadSharedFolders(1)
      // Shows the saved list while the fresh check runs.
      .then((loaded) => {
        if (isCurrent) setState(loaded);
        return runRefresh();
      })
      // Reloads the list with whatever the fresh check found.
      .then(async (notice) => {
        const reloaded = await loadSharedFolders(currentPageRef.current);
        if (!isCurrent) return;
        setRefreshNotice(notice);
        setState(reloaded);
        setIsRefreshing(false);
      });
    // Ignores results that arrive after the page closed.
    return () => {
      isCurrent = false;
    };
  }, []);

  // Runs Refresh again on request, keeping the current page.
  async function refresh() {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshNotice(null);
    const notice = await runRefresh();
    setState(await loadSharedFolders(currentPageRef.current));
    setRefreshNotice(notice);
    setIsRefreshing(false);
  }

  // Shows another page of shared images.
  async function goToPage(page: number) {
    if (isChangingPage) return;
    setIsChangingPage(true);
    currentPageRef.current = page;
    setState(await loadSharedFolders(page));
    setIsChangingPage(false);
  }

  return { state, isRefreshing, isChangingPage, refreshNotice, refresh, goToPage };
}
