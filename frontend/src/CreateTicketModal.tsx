
import { useState } from "react";
import type { FormEvent } from "react";
import { X, Plus, LoaderCircle } from "lucide-react";

import { createTicket } from "./services/api";
import type { CreateTicketRequest, Ticket } from "./services/api";

interface CreateTicketModalProps {
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}

const initialForm: CreateTicketRequest = {
  customer_name: "",
  customer_email: "",
  subject: "",
  description: "",
};

function CreateTicketModal({
  onClose,
  onCreated,
}: CreateTicketModalProps) {
  const [formData, setFormData] =
    useState<CreateTicketRequest>(initialForm);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function updateField(
    field: keyof CreateTicketRequest,
    value: string
  ) {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    try {
      setSubmitting(true);
      setError("");

      const createdTicket = await createTicket({
        customer_name: formData.customer_name.trim(),
        customer_email: formData.customer_email.trim(),
        subject: formData.subject.trim(),
        description: formData.description.trim(),
      });

      onCreated(createdTicket);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create the support ticket."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-dark">
              Create support ticket
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Enter the customer's complaint for AI analysis.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-dark disabled:opacity-50"
            aria-label="Close create ticket form"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label
              htmlFor="customer_name"
              className="text-sm font-semibold text-gray-700"
            >
              Customer name
            </label>

            <input
              id="customer_name"
              name="customer_name"
              type="text"
              required
              maxLength={100}
              value={formData.customer_name}
              onChange={(event) =>
                updateField("customer_name", event.target.value)
              }
              placeholder="Enter customer's full name"
              className={inputClass}
              disabled={submitting}
            />
          </div>

          <div>
            <label
              htmlFor="customer_email"
              className="text-sm font-semibold text-gray-700"
            >
              Customer email
            </label>

            <input
              id="customer_email"
              name="customer_email"
              type="email"
              required
              value={formData.customer_email}
              onChange={(event) =>
                updateField("customer_email", event.target.value)
              }
              placeholder="customer@example.com"
              className={inputClass}
              disabled={submitting}
            />
          </div>

          <div>
            <label
              htmlFor="subject"
              className="text-sm font-semibold text-gray-700"
            >
              Subject
            </label>

            <input
              id="subject"
              name="subject"
              type="text"
              required
              maxLength={200}
              value={formData.subject}
              onChange={(event) =>
                updateField("subject", event.target.value)
              }
              placeholder="Briefly describe the issue"
              className={inputClass}
              disabled={submitting}
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="text-sm font-semibold text-gray-700"
            >
              Complaint description
            </label>

            <textarea
              id="description"
              name="description"
              required
              minLength={5}
              maxLength={10000}
              rows={6}
              value={formData.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Describe the customer's problem in detail..."
              className={`${inputClass} resize-y leading-6`}
              disabled={submitting}
            />

            <p className="mt-1 text-xs text-gray-400">
              Include enough detail for the AI assistant to understand the complaint.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Analyzing ticket...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  Create ticket and analyze
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateTicketModal;
