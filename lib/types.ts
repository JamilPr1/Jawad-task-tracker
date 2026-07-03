export type UserRole = "jawad" | "client";

export interface NoteAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

export interface TaskNote {
  id: string;
  author: UserRole;
  authorName: string;
  text: string;
  attachments: NoteAttachment[];
  createdAt: string;
}

export interface Task {
  id: string;
  date: string;
  description: string;
  details: string;
  completed: boolean;
  hours: number | null;
  notes: TaskNote[];
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceSettings {
  invoiceNo: string;
  consultantName: string;
  clientName: string;
  hourlyRate: number;
}

export interface AuthSettings {
  jawadPassword: string;
  clientPassword: string;
}

export interface AppData {
  tasks: Task[];
  settings: InvoiceSettings;
  auth: AuthSettings;
}

export interface Session {
  role: UserRole;
  displayName: string;
}

export interface InvoiceLine {
  date: string;
  description: string;
  hours: number;
  rate: number;
  amount: number;
}

export interface InvoiceSummary {
  lines: InvoiceLine[];
  dailyTotals: { date: string; hours: number; amount: number }[];
  totalHours: number;
  totalAmount: number;
  periodStart: string;
  periodEnd: string;
}
