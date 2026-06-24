"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The order id is an unguessable UUID that doubles as the customer's access
// token, so "managing" an order is just navigating to /orders/<id>. We accept
// either a bare id or a pasted order URL/path and pull the UUID out of it.
function extractOrderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  // Last path-ish segment handles a pasted URL like .../orders/<uuid>.
  const candidate = trimmed.split(/[/\s?#]/).filter(Boolean).pop() ?? trimmed;
  return UUID_RE.test(candidate) ? candidate.toLowerCase() : null;
}

export default function ManageOrderPage() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const id = extractOrderId(value);
    if (!id) {
      setError(
        "That doesn't look like a valid order ID. Paste the full ID from your confirmation email."
      );
      return;
    }
    setError(null);
    router.push(`/orders/${id}`);
  }

  return (
    <main>
      <section className="section">
        <div className="container order-page">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/shop">Shop</Link>
            <span>/</span>
            <span>Manage order</span>
          </nav>

          <header className="order-header">
            <div>
              <p className="eyebrow">Manage order</p>
              <h1>Find your order</h1>
              <p className="order-meta">
                Enter the order ID from your confirmation email to view its
                status and chat with our studio.
              </p>
            </div>
          </header>

          <form className="order-lookup" onSubmit={handleSubmit} noValidate>
            <label htmlFor="order-id">Order ID</label>
            <input
              id="order-id"
              name="order-id"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="e.g. 1a2b3c4d-5e6f-7890-abcd-ef1234567890"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "order-id-error" : "order-id-hint"}
            />
            <p id="order-id-hint" className="order-lookup-hint">
              You&apos;ll find this in your confirmation email or the order page
              link.
            </p>
            {error && (
              <p id="order-id-error" className="chat-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn-primary">
              View my order
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
