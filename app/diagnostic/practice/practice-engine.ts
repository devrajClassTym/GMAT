/** Practice round settings. Questions are chosen and marked by the server. */
export type Timing = "untimed" | "round" | "question";
export type Settings = {
  /** Section ids; null means all sections. */
  sections: string[] | null;
  /** D3: 10, 20 (default) or unlimited. */
  length: 10 | 20 | "unlimited";
  timing: Timing;
  seconds: number;
};
