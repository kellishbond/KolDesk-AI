
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export interface Ticket {
  id: number;
  customer_name: string;
  customer_email: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  summary: string | null;
  suggested_response: string | null;
  sentiment: string | null;
  ai_analysis_status: string;
  risk_level: string;
  requires_human_review: boolean;
  review_reason: string | null;
  review_status: string;
  created_at: string;
}

export interface CreateTicketRequest {
  customer_name: string;
  customer_email: string;
  subject: string;
  description: string;
}

async function request<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.detail ?? `API request failed: ${response.status}`
    );
  }

  return response.json();
}

// Create a new support ticket and trigger AI analysis.
export function createTicket(
  ticket: CreateTicketRequest
): Promise<Ticket> {
  return request<Ticket>("/tickets/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(ticket),
  });
}

export function getTickets(): Promise<Ticket[]> {
  return request<Ticket[]>("/tickets/?skip=0&limit=100");
}

export function getReviewQueue(): Promise<Ticket[]> {
  return request<Ticket[]>("/tickets/review-queue?skip=0&limit=100");
}

export function getTicket(id: number): Promise<Ticket> {
  return request<Ticket>(`/tickets/${id}`);
}

export type ReviewDecision = "approved" | "rejected";

export function reviewTicket(
  id: number,
  decision: ReviewDecision,
  editedResponse?: string
): Promise<Ticket> {
  return request<Ticket>(`/tickets/${id}/review`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      decision,
      edited_response: editedResponse,
    }),
  });
}
