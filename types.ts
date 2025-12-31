
export interface PYQFile {
  id: string;
  name: string;
  base64: string;
  mimeType: string;
}

export interface Topic {
  id: string;
  name: string;
  pyqs: PYQFile[];
  notes?: string;
  isGenerating?: boolean;
}

export interface Chapter {
  name: string;
  topics: Topic[];
}

export type AppStep = 'setup' | 'upload' | 'results';
