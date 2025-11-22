export enum View {
  HOME = 'HOME',
  CHAT = 'CHAT',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  SPEECH = 'SPEECH',
  LIVE = 'LIVE',
  TEAM = 'TEAM'
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface Developer {
  name: string;
  github?: string;
  role: string;
  region: string;
}

export interface TeamContact {
  email: string;
  twitter: string;
  phones: string[];
}
