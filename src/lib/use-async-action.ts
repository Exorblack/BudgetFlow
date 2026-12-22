import { useState } from "react";
import { errorMessage } from "@/lib/api";

// One busy flag + one error message for async actions (save/delete).
// Pass a refresh callback to reload data after a successful action.
export function useAsyncAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function perform<T>(
    action: () => Promise<T>,
    onSuccess?: () => void | Promise<void>,
  ): Promise<T | null> {
    if (busy) return null;
    setBusy(true);
    setError("");
    try {
      const result = await action();
      await onSuccess?.();
      return result ?? null;
    } catch (err) {
      setError(errorMessage(err, "Request failed"));
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, setError, perform };
}
