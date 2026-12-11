// The small part of Google's Picker API this trial uses. Google ships no official TypeScript types for it.

// One file the user chose in the Picker.
export type PickerDocument = {
  id: string;
  name?: string;
  mimeType?: string;
  sizeBytes?: number;
};

// What Google passes to the Picker callback when the user picks, cancels, or the Picker loads.
export type PickerCallbackData = {
  action: string;
  docs?: PickerDocument[];
};

type DocsView = {
  setMimeTypes(mimeTypes: string): DocsView;
  setIncludeFolders(include: boolean): DocsView;
  setSelectFolderEnabled(enabled: boolean): DocsView;
  setMode(mode: string): DocsView;
  setParent(folderId: string): DocsView;
};

type Picker = {
  setVisible(visible: boolean): void;
  dispose(): void;
};

type PickerBuilder = {
  addView(view: DocsView): PickerBuilder;
  enableFeature(feature: string): PickerBuilder;
  setOAuthToken(token: string): PickerBuilder;
  setDeveloperKey(key: string): PickerBuilder;
  setAppId(appId: string): PickerBuilder;
  setMaxItems(max: number): PickerBuilder;
  setTitle(title: string): PickerBuilder;
  setCallback(callback: (data: PickerCallbackData) => void): PickerBuilder;
  build(): Picker;
};

export type GooglePickerNamespace = {
  DocsView: new (viewId?: string) => DocsView;
  PickerBuilder: new () => PickerBuilder;
  ViewId: { DOCS_IMAGES: string };
  DocsViewMode: { GRID: string };
  Feature: { MULTISELECT_ENABLED: string };
  Action: { PICKED: string; CANCEL: string };
};

type GoogleApiLoader = {
  load(moduleName: string, options: { callback: () => void; onerror?: () => void }): void;
};

declare global {
  interface Window {
    gapi?: GoogleApiLoader;
    google?: { picker?: GooglePickerNamespace };
  }
}
