import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-4 pb-8 pt-14 sm:px-6">
        <h1 className="text-[24px] font-semibold tracking-[-0.015em] text-ink">없는 주소입니다</h1>
        <p className="mt-3 max-w-[34em] text-[15px] leading-relaxed text-ink-2">
          주소가 바뀌었거나 잘못 입력되었습니다. 첫 화면에서 관심 목록과 소식을 확인하세요.
        </p>
        <Link href="/" className={buttonVariants({ variant: "primary", className: "mt-6" })}>
          첫 화면으로 가기
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
