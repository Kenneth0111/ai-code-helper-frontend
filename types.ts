
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface ChatSession {
  id: number;
  title: string;
  messages: Message[];
  createdAt: number;
}

export interface CommonQuestion {
  id: string;
  text: string;
}
