"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

// The live status of the order on the order detail page, shared between the
// conversation (which changes it: confirming the design, or a poll picking up a
// studio update) and the progress steppers (which show it). Optional: without
// a provider, consumers fall back to the status they were rendered with.
type OrderStatusValue = {
  status: string;
  /** Bumped when a status change should be brought into view (the customer's
   *  own confirm), so the page can scroll back to the top to show the
   *  stepper's animation. */
  revealCount: number;
  setStatus: (status: string, options?: { reveal?: boolean }) => void;
};

const OrderStatusContext = createContext<OrderStatusValue | null>(null);

export function OrderStatusProvider({
  initialStatus,
  children,
}: {
  initialStatus: string;
  children: React.ReactNode;
}) {
  const [state, setState] = useState({ status: initialStatus, revealCount: 0 });

  const setStatus = useCallback(
    (status: string, options?: { reveal?: boolean }) => {
      setState((prev) =>
        prev.status === status
          ? prev
          : {
              status,
              revealCount: prev.revealCount + (options?.reveal ? 1 : 0),
            }
      );
    },
    []
  );

  const value = useMemo(() => ({ ...state, setStatus }), [state, setStatus]);
  return <OrderStatusContext.Provider value={value}>{children}</OrderStatusContext.Provider>;
}

export function useOrderStatus(): OrderStatusValue | null {
  return useContext(OrderStatusContext);
}
