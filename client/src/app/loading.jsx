import { Container } from "@/components/ui/Container";

export default function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center py-24">
      <Container size="sm" className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent dark:border-blue-400 dark:border-t-transparent" />
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          Loading content...
        </p>
      </Container>
    </div>
  );
}
