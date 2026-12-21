import { Button } from "@/components/button";
import { ErrorText } from "@/components/error-text";

export function LoadFeedback({
  loading,
  message,
  error,
  retry,
}: {
  loading: boolean;
  message: string;
  error?: string;
  retry: () => void;
}) {
  if (loading) return <p role="status" className="mt-4 text-muted">{message}</p>;
  if (!error) return null;
  return (
    <div className="mt-4 space-y-4">
      <ErrorText>{error}</ErrorText>
      <Button variant="secondary" onClick={retry}>Try again</Button>
    </div>
  );
}
