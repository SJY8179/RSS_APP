import type { Metadata } from "next";
import Link from "next/link";
import { CategorySwatch } from "@/components/category-swatch";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { COMPANY_SEARCHES, INDUSTRY_SEARCH } from "@/lib/sources/google-news";
import { FSC_MAX_AGE_DAYS } from "@/lib/sources/fsc";

export const metadata: Metadata = {
  title: "구독 방법과 분류 기준",
  description: "피드 주소를 RSS 리더에 등록하는 방법, 정보 종류를 나누는 기준, 소식을 가져오는 곳을 설명합니다.",
};

function period(days: number): string {
  return days >= 365 && days % 365 === 0 ? `${days / 365}년` : `${days}일`;
}

function maxAge(category: CategoryId): number {
  if (category === "industry") return INDUSTRY_SEARCH.maxAgeDays;
  return COMPANY_SEARCHES.find((search) => search.hint === category)?.maxAgeDays ?? 0;
}

const CRITERIA: { id: CategoryId; rule: string }[] = [
  { id: "issue", rule: "제목에 다른 종류의 낱말이 없는 최근 기사" },
  { id: "direction", rule: "전략, 신사업, 투자, 진출, 협약, 출시, 서비스 오픈처럼 회사가 나아갈 방향을 다룬 기사" },
  { id: "report", rule: "실적, 순익, 매출, 목표주가, 투자의견, 신용등급처럼 숫자와 평가를 다룬 기사" },
  { id: "values", rule: "인재상, 인재 육성, 핵심가치, 조직문화, 신년사, 취임사처럼 회사가 중요하게 여기는 것을 다룬 기사" },
  { id: "hiring", rule: "채용, 공채, 신입사원, 인턴, 면접, 자기소개서가 나오는 기사" },
  { id: "industry", rule: "관심 산업 이름이 든 업계 기사, 금융위원회 보도자료, 금융당국과 규제 소식" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-[19px] font-semibold leading-snug tracking-[-0.01em] text-ink">{title}</h2>
      <div className="mt-3 space-y-3 text-[15.5px] leading-[1.8] text-ink-2">{children}</div>
    </section>
  );
}

export default function GuidePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-4 pb-8 pt-9 sm:px-6 lg:pt-14">
        <article className="max-w-[680px]">
          <h1 className="text-[26px] font-semibold leading-snug tracking-[-0.02em] text-ink sm:text-[30px]">
            구독 방법과 분류 기준
          </h1>
          <p className="mt-4 text-[16px] leading-[1.8] text-ink-2">
            관심 기업과 산업을 적어 두면 관련 기사를 정보 종류별로 나눠 모으고, 같은 내용을 RSS 주소로 내보냅니다.
            가입이나 설치 없이 주소만 있으면 구독할 수 있습니다.
          </p>

          <Section title="RSS 리더에 등록하기">
            <ol className="list-decimal space-y-2 pl-5 marker:text-ink-3">
              <li>
                <Link href="/" className="text-ink underline decoration-line-strong underline-offset-[3px]">
                  첫 화면
                </Link>
                의 관심 기업 칸에 회사 이름을 적고 추가를 누릅니다. 회사를 부르는 다른 이름이 있으면 /로 함께
                적습니다. 예: KB국민은행 / 국민은행
              </li>
              <li>RSS로 받기에서 피드에 담을 정보 종류를 고른 뒤 피드 주소 복사를 누릅니다.</li>
              <li>
                쓰고 있는 RSS 리더 앱(Feedly, Inoreader, NetNewsWire 등)에서 피드 추가를 누르고 복사한 주소를 붙여
                넣습니다.
              </li>
            </ol>
          </Section>

          <Section title="주소가 바뀌는 경우">
            <p>
              관심 목록은 서버에 저장하지 않고 피드 주소 안에 담습니다. 그래서 기업이나 산업을 더하거나 빼고 정보
              종류를 바꾸면 주소도 달라집니다. 목록을 바꿨다면 새 주소로 다시 구독하고 예전 구독은 지우세요.
            </p>
            <p>
              기업마다 피드를 나누고 싶다면 RSS로 받기 아래의 나눠서 구독하기를 여세요. 기업별 주소를 하나씩
              복사하거나, OPML 파일을 내려받아 리더 앱에서 한 번에 가져올 수 있습니다.
            </p>
          </Section>

          <Section title="정보 종류를 나누는 기준">
            <p>
              기사 제목에 쓰인 낱말로 나눕니다. 검색에 걸렸더라도 제목에 근거가 없으면 최근 동향으로 둡니다. AI
              요약이나 판단은 쓰지 않으므로 가끔 어울리지 않는 종류에 들어가는 기사가 있습니다. 기간은 보도 시각
              기준으로 목록에 남기는 범위입니다.
            </p>
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[520px] border-collapse text-left text-[14px] leading-relaxed">
                <caption className="sr-only">정보 종류별 분류 기준과 기간</caption>
                <thead>
                  <tr className="border-b border-line-strong text-[13px] text-ink-3">
                    <th scope="col" className="py-2 pr-4 font-medium">
                      정보 종류
                    </th>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      담기는 기사
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      기간
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {CRITERIA.map(({ id, rule }) => (
                    <tr key={id} className="border-b border-line align-top">
                      <th scope="row" className="whitespace-nowrap py-2.5 pr-4 font-medium text-ink">
                        <span className="inline-flex items-center gap-2">
                          <CategorySwatch id={id} />
                          {CATEGORIES[id].label}
                        </span>
                      </th>
                      <td className="py-2.5 pr-4 text-ink-2">{rule}</td>
                      <td className="whitespace-nowrap py-2.5 tabular-nums text-ink-2">
                        {period(maxAge(id))}
                        {id === "industry" ? (
                          <span className="block text-[13px] text-ink-3">보도자료 {period(FSC_MAX_AGE_DAYS)}</span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="소식을 가져오는 곳">
            <p>
              Google 뉴스 검색에서 기업 이름과 정보 종류별 낱말을 함께 검색합니다. 제목에 회사 이름이나 함께 적은
              이름이 나온 기사만 남깁니다.
            </p>
            <p>
              금융위원회 보도자료는 관심 목록에서 켜 두었을 때만 산업·규제에 함께 담깁니다. 같은 보도자료를 받아
              쓴 기사처럼 3일 안에 나온 제목이 거의 같은 기사는 하나로 묶고, 언론사 이름 옆에 몇 곳이 더
              보도했는지 적습니다. 회사 이름이 구단이나 대회 이름으로 쓰인 스포츠 경기 기사는 뺍니다.
            </p>
            <p>
              출처에 보내는 요청에는 GwansimFeed라는 이름을 붙입니다. 공개된 RSS 주소만 읽고, 같은 검색은 30분에 한
              번만 보내며, 한 번에 네 개까지만 동시에 요청합니다.
            </p>
          </Section>

          <Section title="새 소식이 반영되는 시간">
            <p>
              검색 결과를 잠시 저장해 두었다가 다시 쓰기 때문에 새 기사가 목록과 피드에 나타나기까지 30분 안팎이
              걸릴 수 있습니다. 리더 앱이 피드를 확인하는 주기는 앱 설정을 따릅니다.
            </p>
          </Section>

          <Section title="저장하는 것과 저장하지 않는 것">
            <p>
              관심 목록과 피드 설정은 이 브라우저에만 저장합니다. 다른 기기나 브라우저에서는 목록을 다시 만들어야
              하지만, 한 번 복사한 피드 주소는 어디서나 그대로 쓸 수 있습니다.
            </p>
            <p>
              서버는 목록을 따로 보관하지 않고, 요청이 올 때마다 주소에 담긴 조건으로 소식을 모읍니다. 기사 본문은
              저장하거나 보여 주지 않습니다. 제목, 링크, 언론사, 보도 시각만 다루며 기사는 원문 사이트에서 읽습니다.
            </p>
            <p>
              Google 뉴스 RSS는 개인적인 용도로 쓰도록 제공됩니다. 이 서비스도 개인이 관심 기업 소식을 모아 보는
              용도로 만들었습니다.
            </p>
          </Section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
