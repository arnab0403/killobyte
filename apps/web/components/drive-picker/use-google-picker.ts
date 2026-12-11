"use client";

import { useCallback, useState } from "react";
import { requestPickerSession, type PickerSession } from "@/lib/api/drive-picker";
import type { DrivePickerConfig } from "@/lib/drive-picker-config";
import type { PickerDocument } from "./google-picker-types";

export type PickerOutcome =
  | { status: "picked"; documents: PickerDocument[] }
  | { status: "cancelled" }
  | { status: "needs-connection" }
  | { status: "error"; message: string };

// Only formats the compressor accepts are shown in the Picker.
const imageMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/tiff"];
const folderMimeType = "application/vnd.google-apps.folder";
// Matches the most images one compression job accepts.
const maxPickedItems = 1000;

// Loads Google's Picker and opens it with a fresh token from the server.
export function useGooglePicker(config: DrivePickerConfig) {
  const [isPickerReady, setIsPickerReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [session, setSession] = useState<PickerSession | null>(null);

  // Runs when Google's loader script is on the page, then loads the Picker module itself.
  const loadPickerModule = useCallback(() => {
    window.gapi?.load("picker", {
      callback: () => setIsPickerReady(true),
      onerror: () => setLoadError("The Google Picker could not be loaded."),
    });
  }, []);

  // Reports a blocked or failed download of Google's loader script.
  const reportScriptError = useCallback(() => {
    setLoadError("Google's Picker script could not be downloaded. Check ad blockers or browser privacy settings.");
  }, []);

  // Opens the Picker and resolves once the user selects files or closes it.
  async function openPicker(allowFolderSelection: boolean): Promise<PickerOutcome> {
    const picker = window.google?.picker;
    if (!picker) return { status: "error", message: "The Google Picker has not finished loading." };

    const sessionResult = await requestPickerSession();
    if (sessionResult.status !== "ready") return sessionResult;
    setSession(sessionResult.value);

    // First tab: every supported image in the Drive as one flat grid, with no folders in the way.
    const allImagesView = new picker.DocsView(picker.ViewId.DOCS_IMAGES)
      .setMimeTypes(imageMimeTypes.join(","))
      .setIncludeFolders(false)
      .setMode(picker.DocsViewMode.GRID);
    // Second tab: starts at My Drive so folders open one level at a time instead of listing every folder at once.
    const browseMimeTypes = allowFolderSelection ? [...imageMimeTypes, folderMimeType] : imageMimeTypes;
    const folderView = new picker.DocsView()
      .setMimeTypes(browseMimeTypes.join(","))
      .setIncludeFolders(true)
      .setParent("root")
      .setSelectFolderEnabled(allowFolderSelection)
      .setMode(picker.DocsViewMode.GRID);

    return new Promise((resolve) => {
      new picker.PickerBuilder()
        .addView(allImagesView)
        .addView(folderView)
        .enableFeature(picker.Feature.MULTISELECT_ENABLED)
        .setOAuthToken(sessionResult.value.accessToken)
        .setDeveloperKey(config.apiKey)
        // Shares the picked files with this Cloud project, so the server can read them with drive.file.
        .setAppId(config.projectNumber)
        .setMaxItems(maxPickedItems)
        .setTitle("Select images to optimize")
        // Settles the promise when the user picks or cancels; Google also calls this when the Picker loads.
        .setCallback((data) => {
          if (data.action === picker.Action.PICKED) resolve({ status: "picked", documents: data.docs ?? [] });
          if (data.action === picker.Action.CANCEL) resolve({ status: "cancelled" });
        })
        .build()
        .setVisible(true);
    });
  }

  return { isPickerReady, loadError, session, loadPickerModule, reportScriptError, openPicker };
}
