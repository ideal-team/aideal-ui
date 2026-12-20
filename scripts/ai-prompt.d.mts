type PromptItem = {
  name: string;
  file: string;
  description: string;
  members: string[];
  props: { name: string; required: boolean; type: string; description: string }[][];
  example?: string;
};
export declare function promptFor(version: string, item: PromptItem, task?: string): string;
