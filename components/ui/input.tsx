import { cn } from "@/lib/utils";

/** 모바일 사파리가 입력 칸을 확대하지 않도록 작은 화면에서는 16px 글자를 쓴다. */
export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-10 w-full min-w-0 rounded-md border border-line-strong bg-panel px-3 text-base text-ink sm:text-[15px]",
        "placeholder:text-ink-3 focus-visible:border-focus aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
