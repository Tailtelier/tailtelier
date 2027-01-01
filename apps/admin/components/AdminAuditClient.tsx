"use client";

import { useEffect, useMemo, useState } from "react";
import styled from "@emotion/styled";
import {
  ADMIN_AUDIT_ACTIONS,
  type AdminAuditAction,
} from "@tailtelier/shared/db/schema";
import { AdminTopBar } from "@/components/AdminTopBar";
import { AuditTrailList } from "@/components/AuditTrailList";
import {
  AdminWorkbench,
  Card,
  Container,
  ErrorText,
  mobile,
  PageTitle,
  Subtle,
  token,
} from "@/components/ui";
import { AUDIT_ACTION_LABELS } from "@/lib/audit-format";
import { useAdminAuditLogs } from "@/lib/trpc/use-admin-audit-logs";

const PAGE_SIZE = 20;

const HeaderRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 18px;
  border-bottom: 1px solid ${token.line};
`;

const ImmutableBadge = styled.span`
  font-family: ${token.mono};
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${token.forest};
  background: ${token.sage};
  border: 1px solid ${token.sageLine};
  border-radius: ${token.radiusSm};
  padding: 4px 10px;
`;

const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  margin: 18px 0 16px;
`;

const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const Chip = styled("button", {
  shouldForwardProp: (prop) => prop !== "active",
})<{ active: boolean }>`
  font-family: ${token.sans};
  font-size: 0.8rem;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: ${token.radiusSm};
  cursor: pointer;
  border: 1px solid ${({ active }) => (active ? token.forest : token.line)};
  background: ${({ active }) => (active ? token.forest : token.card)};
  color: ${({ active }) => (active ? token.forestText : token.inkSoft)};
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;

  &:hover {
    border-color: ${({ active }) => (active ? token.forestHover : token.sageLine)};
    color: ${({ active }) => (active ? token.forestText : token.forest)};
    background: ${({ active }) => (active ? token.forestHover : token.sage)};
  }

  &:focus-visible {
    outline: 2px solid ${token.forest};
    outline-offset: 2px;
  }
`;

const Search = styled.input`
  font-family: ${token.sans};
  font-size: 0.88rem;
  padding: 8px 12px;
  border-radius: ${token.radiusSm};
  border: 1px solid ${token.line};
  background: ${token.card};
  color: ${token.ink};
  min-width: 240px;
  flex: 0 1 300px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &::placeholder {
    color: ${token.inkMuted};
  }

  &:hover {
    border-color: ${token.lineStrong};
  }

  &:focus {
    outline: none;
    border-color: ${token.forest};
    box-shadow: 0 0 0 3px rgba(21, 40, 34, 0.14);
  }

  ${mobile} {
    flex: 1 1 100%;
  }
`;

const Pagination = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
`;

const Pager = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const PageButton = styled.button`
  font-family: ${token.sans};
  font-size: 0.82rem;
  font-weight: 600;
  padding: 7px 14px;
  border-radius: ${token.radiusSm};
  cursor: pointer;
  border: 1px solid ${token.line};
  background: ${token.card};
  color: ${token.ink};
  transition: background 0.15s ease, border-color 0.15s ease;

  &:hover:not(:disabled) {
    background: ${token.sage};
    border-color: ${token.sageLine};
    color: ${token.forest};
  }

  &:focus-visible {
    outline: 2px solid ${token.forest};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.45;
    cursor: default;
  }
`;

export function AdminAuditClient({ userEmail }: { userEmail: string }) {
  const [action, setAction] = useState<AdminAuditAction | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  // Debounce search input so typing doesn't fire a query on every keystroke.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { logs, total, pageCount, loading, error } = useAdminAuditLogs({
    action,
    search,
    page,
    pageSize: PAGE_SIZE,
  });

  function selectAction(next: AdminAuditAction | null) {
    setAction(next);
    setPage(0);
  }

  const rangeLabel = useMemo(() => {
    if (total === 0) return "0 events";
    const start = page * PAGE_SIZE + 1;
    const end = Math.min(total, start + logs.length - 1);
    return `${start}–${end} of ${total}`;
  }, [page, total, logs.length]);

  const emptyMessage = `No audit events${action ? " for this action" : ""}${search ? " match your search" : ""}.`;

  return (
    <AdminWorkbench>
      <AdminTopBar userEmail={userEmail} />
      <Container>
        <HeaderRow>
          <div>
            <PageTitle>Audit log</PageTitle>
            <Subtle>
              Immutable trail of sensitive studio actions across all orders.
            </Subtle>
          </div>
          <ImmutableBadge>Append-only</ImmutableBadge>
        </HeaderRow>

        <Controls>
          <Filters role="group" aria-label="Filter by audit action">
            <Chip
              type="button"
              active={action === null}
              aria-pressed={action === null}
              onClick={() => selectAction(null)}
            >
              All
            </Chip>
            {ADMIN_AUDIT_ACTIONS.map((a) => (
              <Chip
                key={a}
                type="button"
                active={action === a}
                aria-pressed={action === a}
                onClick={() => selectAction(a)}
              >
                {AUDIT_ACTION_LABELS[a]}
              </Chip>
            ))}
          </Filters>
          <Search
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by order #, actor, or IP"
            aria-label="Search audit log by order number, actor email, or IP address"
          />
        </Controls>

        {error && <ErrorText role="alert">{error}</ErrorText>}

        {loading ? (
          <Card>
            <Subtle role="status">Loading…</Subtle>
          </Card>
        ) : (
          <>
            <Card>
              <AuditTrailList
                entries={logs}
                showOrderLink
                emptyMessage={emptyMessage}
              />
            </Card>

            {total > 0 && (
              <Pagination>
                <Subtle>{rangeLabel}</Subtle>
                <Pager>
                  <PageButton
                    type="button"
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                  >
                    Previous
                  </PageButton>
                  <Subtle>
                    Page {page + 1} of {pageCount}
                  </Subtle>
                  <PageButton
                    type="button"
                    onClick={() =>
                      setPage((p) => Math.min(pageCount - 1, p + 1))
                    }
                    disabled={page >= pageCount - 1}
                  >
                    Next
                  </PageButton>
                </Pager>
              </Pagination>
            )}
          </>
        )}
      </Container>
    </AdminWorkbench>
  );
}
