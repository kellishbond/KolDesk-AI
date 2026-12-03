
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";

import {
  getTickets,
  getReviewQueue,
  getTicket,
  reviewTicket,
} from "./services/api";

import type { Ticket } from "./services/api";
import CreateTicketModal from "./CreateTicketModal";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "All tickets", icon: Inbox },
  { label: "AI assistant", icon: Bot },
  { label: "Review queue", icon: ShieldAlert },
  { label: "Customers", icon: Users },
];

function formatStatus(status: string) {
  const labels: Record<string, string> = {
    open: "Open",
    in_progress: "In progress",
    resolved: "Resolved",
    closed: "Closed",
  };

  return labels[status] ?? status;
}

function formatPriority(priority: string) {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showCreateTicket, setShowCreateTicket] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [reviewQueue, setReviewQueue] = useState<Ticket[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [draftResponse, setDraftResponse] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewActionError, setReviewActionError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [ticketData, reviewData] = await Promise.all([
          getTickets(),
          getReviewQueue(),
        ]);

        setTickets(ticketData);
        setReviewQueue(reviewData);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const filteredTickets = useMemo(() => {
    const source =
      activePage === "Review queue"
        ? reviewQueue
        : tickets;

    const searchText = search.toLowerCase();

    return source.filter((ticket) => {
      return (
        ticket.customer_name.toLowerCase().includes(searchText) ||
        ticket.subject.toLowerCase().includes(searchText) ||
        String(ticket.id).includes(searchText) ||
        ticket.category.toLowerCase().includes(searchText)
      );
    });
  }, [tickets, reviewQueue, search, activePage]);

  const openTickets = tickets.filter(
    (ticket) =>
      ticket.status === "open" ||
      ticket.status === "in_progress"
  ).length;

  const pendingReviews = reviewQueue.length;

  const today = new Date().toDateString();

  const resolvedToday = tickets.filter(
    (ticket) =>
      (ticket.status === "resolved" || ticket.status === "closed") &&
      new Date(ticket.created_at).toDateString() === today
  ).length;

  const completedAnalyses = tickets.filter(
    (ticket) => ticket.ai_analysis_status === "completed"
  ).length;

  const aiAssistanceRate =
    tickets.length > 0
      ? Math.round((completedAnalyses / tickets.length) * 100)
      : 0;

  const priorityStyle: Record<string, string> = {
    urgent: "bg-red-50 text-red-700",
    high: "bg-orange-50 text-orange-700",
    normal: "bg-blue-50 text-blue-700",
    low: "bg-gray-100 text-gray-600",
  };

  const statusStyle: Record<string, string> = {
    open: "bg-blue-50 text-blue-700",
    in_progress: "bg-amber-50 text-amber-700",
    resolved: "bg-emerald-50 text-emerald-700",
    closed: "bg-gray-100 text-gray-600",
  };

  function changePage(page: string) {
    setActivePage(page);
    setSearch("");
    setMobileMenuOpen(false);
  }

  async function openTicket(ticketId: number) {
    try {
      setDetailLoading(true);
      setDetailError("");
      setReviewActionError("");
      setSelectedTicket(null);
      setDraftResponse("");

      const ticket = await getTicket(ticketId);

      setSelectedTicket(ticket);
      setDraftResponse(ticket.suggested_response ?? "");
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Unable to load ticket details."
      );
    } finally {
      setDetailLoading(false);
    }
  }
  async function submitReview(decision: "approved" | "rejected") {
    if (!selectedTicket || reviewSubmitting) {
      return;
    }

    try {
      setReviewSubmitting(true);
      setReviewActionError("");

      const editedResponse =
        decision === "approved" &&
        draftResponse.trim() !== (selectedTicket.suggested_response ?? "")
          ? draftResponse.trim()
          : undefined;

      await reviewTicket(
        selectedTicket.id,
        decision,
        editedResponse
      );

      // Refresh dashboard data after the decision.
      const [ticketData, reviewData, updatedTicket] = await Promise.all([
        getTickets(),
        getReviewQueue(),
        getTicket(selectedTicket.id),
      ]);

      setTickets(ticketData);
      setReviewQueue(reviewData);
      setSelectedTicket(updatedTicket);
      setDraftResponse(updatedTicket.suggested_response ?? "");
    } catch (err) {
      setReviewActionError(
        err instanceof Error
          ? err.message
          : "Unable to submit the review decision."
      );
    } finally {
      setReviewSubmitting(false);
    }
  }
  async function handleTicketCreated(createdTicket: Ticket) {
  // Show the new ticket immediately.
  setTickets((current) => [
    createdTicket,
    ...current.filter((ticket) => ticket.id !== createdTicket.id),
  ]);

  if (
    createdTicket.requires_human_review &&
    createdTicket.review_status === "pending"
  ) {
    setReviewQueue((current) => [
      createdTicket,
      ...current.filter((ticket) => ticket.id !== createdTicket.id),
    ]);
  }

  setShowCreateTicket(false);
  setActivePage("All tickets");
  setSearch("");

  // Fetch the latest records from the backend.
  try {
    const [ticketData, reviewData] = await Promise.all([
      getTickets(),
      getReviewQueue(),
    ]);

    setTickets(ticketData);
    setReviewQueue(reviewData);
  } catch (err) {
    console.error("Unable to refresh dashboard:", err);
  }
}
  return (
    <div className="min-h-screen bg-surface text-dark">
      <div className="flex min-h-screen">
        {mobileMenuOpen && (
          <button
            aria-label="Close navigation"
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform lg:static lg:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-20 items-center justify-between border-b border-gray-100 px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white">
                <Bot size={23} />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">
                  KolDesk<span className="text-brand-600"> AI</span>
                </h1>
                <p className="text-xs text-gray-400">Support workspace</p>
              </div>
            </div>
            <button
              className="text-gray-400 lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          <div className="px-4 py-6">
            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-widest text-gray-400">
              Workspace
            </p>

            <nav className="space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.label;

                return (
                  <button
                    key={item.label}
                    onClick={() => changePage(item.label)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? "bg-brand-50 text-brand-700"
                        : "text-gray-500 hover:bg-gray-50 hover:text-dark"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={18} />
                      {item.label}
                    </span>

                    {item.label === "Review queue" && pendingReviews > 0 && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                        {pendingReviews}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto p-4">
            <div className="rounded-2xl bg-brand-700 p-4 text-white">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white/15">
                <LifeBuoy size={19} />
              </div>
              <p className="text-sm font-semibold">Need a hand?</p>
              <p className="mt-1 text-xs leading-5 text-white/70">
                Your AI support workspace is ready to help.
              </p>
              <button className="mt-3 flex items-center gap-1 text-xs font-semibold text-white hover:underline">
                Help center <ChevronRight size={14} />
              </button>
            </div>

            <button className="mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-gray-500 hover:bg-gray-50">
              <Settings size={18} />
              Settings
            </button>

            <div className="mt-3 flex items-center gap-3 border-t border-gray-100 px-2 pt-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-800">
                IK
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">Workspace Admin</p>
                <p className="text-xs text-gray-400">Administrator</p>
              </div>
              <ChevronDown size={16} className="text-gray-400" />
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="flex h-20 items-center justify-between border-b border-gray-200 bg-white px-5 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                className="text-gray-500 lg:hidden"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
              >
                <Menu size={22} />
              </button>
              <div>
                <p className="text-sm text-gray-400">
                  Workspace / {activePage}
                </p>
                <h2 className="text-lg font-bold">{activePage}</h2>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 sm:flex">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-medium text-emerald-700">
                  AI system active
                </span>
              </div>

              <button
                className="relative rounded-xl border border-gray-200 p-2.5 text-gray-500 hover:bg-gray-50"
                aria-label="Activity"
              >
                <Activity size={18} />
              </button>

              <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 sm:flex">
                IK
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-7 p-5 sm:p-8">
            {activePage === "Overview" && (
              <>
                <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm text-gray-500">
                      {new Date().toLocaleDateString("en-NG", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                    <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                      Good afternoon 👋
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Here's what's happening with your support team today.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => setShowCreateTicket(true)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
                  >
                    <Plus size={18} />
                    Create ticket
                  </button>

                  <button
                    onClick={() => changePage("All tickets")}
                    className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                  >
                    View tickets
                  </button>
                </div>
                </section>

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <p className="font-semibold">Unable to connect to the backend</p>
                    <p className="mt-1">{error}</p>
                    <p className="mt-2 text-xs">
                      Check that your FastAPI server is running, then refresh this page.
                    </p>
                  </div>
                )}

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    title="Total tickets"
                    value={loading ? "..." : String(tickets.length)}
                    note="Tickets in the current API response"
                    icon={<MessageSquare size={19} />}
                  />
                  <StatCard
                    title="Open tickets"
                    value={loading ? "..." : String(openTickets)}
                    note="Open and in-progress tickets"
                    icon={<Inbox size={19} />}
                    trend="down"
                  />
                  <StatCard
                    title="Pending review"
                    value={loading ? "..." : String(pendingReviews)}
                    note="Requires human approval"
                    icon={<ShieldAlert size={19} />}
                    alert
                  />
                  <StatCard
                    title="Resolved today"
                    value={loading ? "..." : String(resolvedToday)}
                    note="Based on ticket creation date"
                    icon={<CheckCircle2 size={19} />}
                    trend="up"
                  />
                </section>

                <section className="grid gap-5 xl:grid-cols-3">
                  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm xl:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold">Ticket activity</h3>
                        <p className="mt-1 text-xs text-gray-400">
                          Support volume overview
                        </p>
                      </div>
                    </div>

                    <div className="flex h-36 items-center justify-center">
                      <p className="text-sm text-gray-400">
                        Historical activity data is not available yet.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 border-t border-gray-100 pt-4 text-xs text-gray-500">
                      <span className="h-2 w-2 rounded-full bg-brand-500" />
                      Live ticket count: {tickets.length}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold">AI performance</h3>
                        <p className="mt-1 text-xs text-gray-400">
                          Assistant activity
                        </p>
                      </div>
                      <div className="rounded-lg bg-brand-50 p-2 text-brand-700">
                        <Bot size={20} />
                      </div>
                    </div>

                    <div className="mt-7 flex items-center gap-4">
                      <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-[9px] border-brand-100">
                        <span className="text-xl font-bold">
                          {loading ? "..." : `${aiAssistanceRate}%`}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold">
                          Analysis completion rate
                        </p>
                        <p className="mt-1 text-xs leading-5 text-gray-400">
                          Completed AI analyses divided by total tickets.
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 space-y-4 border-t border-gray-100 pt-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Analyses completed</span>
                        <span className="font-semibold">{completedAnalyses}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Sent for review</span>
                        <span className="font-semibold">{pendingReviews}</span>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )}

            {activePage !== "AI assistant" &&
              activePage !== "Customers" && (
                <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                  <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="font-bold">
                        {activePage === "Review queue"
                          ? "Pending human reviews"
                          : activePage === "All tickets"
                            ? "All tickets"
                            : "Recent tickets"}
                      </h3>
                      <p className="mt-1 text-xs text-gray-400">
                        {activePage === "Review queue"
                          ? "Review AI-generated responses before approval"
                          : "Monitor and manage customer conversations"}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
                        <Search size={16} className="text-gray-400" />
                        <input
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          placeholder="Search tickets..."
                          className="w-full text-sm outline-none placeholder:text-gray-400 sm:w-44"
                        />
                      </div>

                      {activePage !== "Overview" && (
                        <button
                          onClick={() => changePage("Overview")}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                        >
                          Back to overview
                        </button>
                      )}
                    </div>
                  </div>

                  {loading ? (
                    <div className="px-5 py-12 text-center text-sm text-gray-400">
                      Loading tickets from your database...
                    </div>
                  ) : error ? (
                    <div className="px-5 py-12 text-center text-sm text-red-600">
                      {error}
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left">
                          <thead className="bg-gray-50/80 text-[11px] uppercase tracking-wider text-gray-400">
                            <tr>
                              <th className="px-5 py-3 font-semibold">Customer</th>
                              <th className="px-5 py-3 font-semibold">Subject</th>
                              <th className="px-5 py-3 font-semibold">Priority</th>
                              <th className="px-5 py-3 font-semibold">Status</th>
                              <th className="px-5 py-3 font-semibold">Date</th>
                              <th className="px-5 py-3 font-semibold"> </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-gray-100">
                            {filteredTickets.map((ticket) => (
                              <tr
                                key={ticket.id}
                                onClick={() => openTicket(ticket.id)}
                                className="cursor-pointer transition hover:bg-gray-50/70"
                              >
                                <td className="px-5 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                                      {getInitials(ticket.customer_name)}
                                    </div>
                                    <div>
                                      <p className="text-sm font-semibold">
                                        {ticket.customer_name}
                                      </p>
                                      <p className="text-xs text-gray-400">
                                        #{ticket.id}
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                <td className="px-5 py-4">
                                  <p className="max-w-64 truncate text-sm font-medium">
                                    {ticket.subject}
                                  </p>
                                  <p className="mt-1 text-xs text-gray-400">
                                    {ticket.category}
                                  </p>
                                </td>

                                <td className="px-5 py-4">
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                      priorityStyle[ticket.priority] ??
                                      "bg-gray-100 text-gray-600"
                                    }`}
                                  >
                                    {formatPriority(ticket.priority)}
                                  </span>
                                </td>

                                <td className="px-5 py-4">
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                      statusStyle[ticket.status] ??
                                      "bg-gray-100 text-gray-600"
                                    }`}
                                  >
                                    {formatStatus(ticket.status)}
                                  </span>

                                  {ticket.requires_human_review && (
                                    <p className="mt-1 text-[10px] font-medium text-red-600">
                                      {ticket.review_status === "pending"
                                        ? "Awaiting human review"
                                        : `Review ${ticket.review_status}`}
                                    </p>
                                  )}
                                </td>

                                <td className="px-5 py-4 text-xs text-gray-500">
                                  {formatDate(ticket.created_at)}
                                </td>

                                <td className="px-5 py-4 text-right">
                                  <button
                                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-dark"
                                    aria-label={`Open ticket ${ticket.id}`}
                                    title="Ticket details coming next"
                                  >
                                    <ChevronRight size={18} />
                                  </button>
                                </td>
                              </tr>
                            ))}

                            {filteredTickets.length === 0 && (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="px-5 py-10 text-center text-sm text-gray-400"
                                >
                                  {activePage === "Review queue"
                                    ? "There are no tickets awaiting review."
                                    : "No tickets match your search."}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
                        <p className="text-xs text-gray-400">
                          Showing {filteredTickets.length} of{" "}
                          {activePage === "Review queue"
                            ? reviewQueue.length
                            : tickets.length}{" "}
                          tickets
                        </p>
                      </div>
                    </>
                  )}
                </section>
              )}

            {activePage === "Overview" && (
              <section className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-amber-100 p-2 text-amber-700">
                    <AlertCircle size={19} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-amber-900">
                      Human review required
                    </p>
                    <p className="mt-1 text-xs leading-5 text-amber-800">
                      {pendingReviews} ticket(s) are awaiting human approval.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => changePage("Review queue")}
                  className="flex shrink-0 items-center gap-2 text-sm font-semibold text-amber-900 hover:underline"
                >
                  Open review queue <ChevronRight size={16} />
                </button>
              </section>
            )}

            {(activePage === "AI assistant" || activePage === "Customers") && (
              <section className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
                <Bot size={32} className="mx-auto text-brand-600" />
                <h3 className="mt-3 font-bold">{activePage}</h3>
                <p className="mt-2 text-sm text-gray-500">
                  This workspace section has not been implemented yet.
                </p>
              </section>
            )}

            <footer className="flex flex-col justify-between gap-2 pb-3 text-xs text-gray-400 sm:flex-row">
              <p>© 2026 KolDesk AI. Intelligent customer support.</p>
              <p className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Connected to KolDesk AI backend
              </p>
            </footer>
                      </div>
        </main>

        {/* Ticket Details Modal */}
        {(detailLoading || detailError || selectedTicket) && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => {
              if (!detailLoading) {
                setSelectedTicket(null);
                setDetailError("");
              }
            }}
          >
            <div
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-5">
                <div>
                  <h2 className="text-lg font-bold">
                    Ticket details
                  </h2>
                  <p className="mt-1 text-xs text-gray-400">
                    Full customer conversation and AI analysis
                  </p>
                </div>

                <button
                  onClick={() => {
                    setSelectedTicket(null);
                    setDetailError("");
                  }}
                  disabled={detailLoading}
                  className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-dark"
                  aria-label="Close ticket details"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Loading State */}
              {detailLoading && (
                <div className="px-6 py-16 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />

                  <p className="mt-4 text-sm text-gray-500">
                    Loading ticket details...
                  </p>
                </div>
              )}

              {/* Error State */}
              {detailError && (
                <div className="m-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {detailError}
                </div>
              )}

              {/* Ticket Information */}
              {selectedTicket && (
                <div className="space-y-6 p-6">

                  {/* Customer Information */}
                  <section>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
                          Ticket #{selectedTicket.id}
                        </p>

                        <h3 className="mt-1 text-xl font-bold">
                          {selectedTicket.subject}
                        </h3>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          priorityStyle[selectedTicket.priority] ??
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {formatPriority(selectedTicket.priority)} priority
                      </span>
                    </div>

                    <div className="mt-4 grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-gray-400">
                          Customer
                        </p>

                        <p className="mt-1 text-sm font-semibold">
                          {selectedTicket.customer_name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">
                          Email
                        </p>

                        <p className="mt-1 break-all text-sm font-semibold">
                          {selectedTicket.customer_email}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">
                          Category
                        </p>

                        <p className="mt-1 text-sm font-semibold capitalize">
                          {selectedTicket.category}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">
                          Created
                        </p>

                        <p className="mt-1 text-sm font-semibold">
                          {formatDate(selectedTicket.created_at)}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Customer Complaint */}
                  <section>
                    <h4 className="text-sm font-bold">
                      Customer complaint
                    </h4>

                    <div className="mt-2 rounded-xl border border-gray-200 p-4">
                      <p className="whitespace-pre-wrap text-sm leading-6 text-gray-600">
                        {selectedTicket.description}
                      </p>
                    </div>
                  </section>

                  {/* AI Analysis */}
                  <section>
                    <div className="flex items-center gap-2">
                      <Bot size={18} className="text-brand-600" />

                      <h4 className="text-sm font-bold">
                        AI analysis
                      </h4>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-gray-50 p-3">
                        <p className="text-xs text-gray-400">
                          Sentiment
                        </p>

                        <p className="mt-1 text-sm font-semibold capitalize">
                          {selectedTicket.sentiment ?? "Unavailable"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-gray-50 p-3">
                        <p className="text-xs text-gray-400">
                          Risk level
                        </p>

                        <p className="mt-1 text-sm font-semibold capitalize">
                          {selectedTicket.risk_level}
                        </p>
                      </div>

                      <div className="rounded-xl bg-gray-50 p-3">
                        <p className="text-xs text-gray-400">
                          Analysis status
                        </p>

                        <p className="mt-1 text-sm font-semibold capitalize">
                          {selectedTicket.ai_analysis_status}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 rounded-xl border border-gray-200 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        AI-generated summary
                      </p>

                      <p className="mt-2 text-sm leading-6 text-gray-600">
                        {selectedTicket.summary ??
                          "No summary available."}
                      </p>
                    </div>
                  </section>

                {/* Suggested Response */}
                  <section>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <MessageSquare size={18} className="text-brand-600" />

                        <h4 className="text-sm font-bold">
                          Suggested response
                        </h4>
                      </div>

                      {selectedTicket.review_status === "pending" &&
                        selectedTicket.requires_human_review && (
                          <span className="text-xs font-medium text-brand-600">
                            Editable
                          </span>
                        )}
                    </div>

                    <div className="mt-3">
                      {selectedTicket.requires_human_review &&
                      selectedTicket.review_status === "pending" ? (
                        <textarea
                          value={draftResponse}
                          onChange={(event) => setDraftResponse(event.target.value)}
                          disabled={reviewSubmitting}
                          rows={6}
                          placeholder="Edit the AI-generated response..."
                          className="w-full resize-y rounded-xl border border-brand-200 bg-brand-50/50 p-4 text-sm leading-6 text-gray-700 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60"
                        />
                      ) : (
                        <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-4">
                          <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
                            {selectedTicket.suggested_response ??
                              "No suggested response available."}
                          </p>
                        </div>
                      )}
                    </div>
                  </section>


                  {/* Human Review */}
                  <section className="rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="text-sm font-bold">
                        Human review
                      </h4>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          selectedTicket.requires_human_review
                            ? selectedTicket.review_status === "pending"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-emerald-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {selectedTicket.requires_human_review
                          ? selectedTicket.review_status
                          : "Not required"}
                      </span>
                    </div>

                    {selectedTicket.requires_human_review && (
                      <p className="mt-3 text-sm leading-6 text-gray-600">
                        {selectedTicket.review_reason ??
                          "This ticket was flagged for human review."}
                      </p>
                    )}
                  </section>
                  {/* Review Actions */}
                  {selectedTicket.requires_human_review &&
                    selectedTicket.review_status === "pending" && (
                      <section className="space-y-4 rounded-xl border border-brand-100 bg-brand-50/40 p-4">
                        <div>
                          <h4 className="text-sm font-bold">
                            Review decision
                          </h4>

                          <p className="mt-1 text-xs leading-5 text-gray-500">
                            Review the AI-generated response before making a decision.
                            Approval records your decision; it does not send an email.
                          </p>
                        </div>

                        {reviewActionError && (
                          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {reviewActionError}
                          </div>
                        )}

                        {selectedTicket.ai_analysis_status !== "completed" && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                            AI analysis has not completed. Approval is unavailable until
                            analysis is completed.
                          </div>
                        )}

                        <div className="flex flex-col gap-3 sm:flex-row">
                          <button
                            onClick={() => submitReview("approved")}
                            disabled={
                              reviewSubmitting ||
                              selectedTicket.ai_analysis_status !== "completed" ||
                              !draftResponse.trim()
                            }
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <CheckCircle2 size={17} />
                            {reviewSubmitting ? "Submitting..." : "Approve response"}
                          </button>

                          <button
                            onClick={() => submitReview("rejected")}
                            disabled={reviewSubmitting}
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <X size={17} />
                            {reviewSubmitting ? "Submitting..." : "Reject response"}
                          </button>
                        </div>
                      </section>
                    )}

                </div>
              )}
            </div>
          </div>
        )}
        {showCreateTicket && (
          <CreateTicketModal
            onClose={() => setShowCreateTicket(false)}
            onCreated={handleTicketCreated}
          />
        )}
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  note,
  icon,
  trend,
  alert = false,
}: {
  title: string;
  value: string;
  note: string;
  icon: ReactNode;
  trend?: "up" | "down";
  alert?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">
          {title}
        </p>

        <div
          className={`rounded-xl p-2.5 ${
            alert
              ? "bg-amber-50 text-amber-700"
              : "bg-brand-50 text-brand-700"
          }`}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between">
        <p className="text-3xl font-bold tracking-tight">
          {value}
        </p>

        {trend && (
          <span
            className={`flex items-center gap-1 text-xs font-medium ${
              trend === "up"
                ? "text-emerald-600"
                : "text-blue-600"
            }`}
          >
            {trend === "up" ? (
              <ArrowUpRight size={14} />
            ) : (
              <ArrowDownRight size={14} />
            )}

            {trend === "up" ? "Growing" : "Improving"}
          </span>
        )}

        {alert && (
          <Clock3 size={17} className="text-amber-600" />
        )}
      </div>

      <p className="mt-2 text-xs text-gray-400">
        {note}
      </p>
    </div>
  );
}

export default App;
