import { useState } from "react";
import { useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Inbox, CheckCircle2, Send, FileText, PlusCircle, Clock, Sparkles, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import AnalyticsCharts, { AnalyticsChartsSkeleton } from "./_components/analytics-charts.tsx";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button.tsx";
import ContentDetailDialog from "./_components/content-detail-dialog.tsx";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { toast } from "sonner";
import { Authenticated, Unauthenticated, AuthLoading } from "@/hooks/use-auth.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { cn } from "@/lib/utils.ts";

const STAT_CARDS = [
  { key: "total" as const, label: "전체 콘텐츠", icon: FileText, color: "text-primary" },
  { key: "inbox" as const, label: "수집함", icon: Inbox, color: "text-chart-2" },
  { key: "reviewed" as const, label: "검토 완료", icon: CheckCircle2, color: "text-chart-4" },
  { key: "published" as const, label: "게시 완료", icon: Send, color: "text-chart-1" },
];

const SOURCE_LABELS: Record<string, string> = {
  news: "뉴스",
  video: "영상",
  paper: "논문",
  lecture: "강연",
  other: "기타",
};

const STATUS_COLORS: Record<string, string> = {
  inbox: "bg-chart-2/10 text-chart-2",
  reviewed: "bg-chart-4/10 text-chart-4",
  published: "bg-chart-1/10 text-chart-1",
};

const STATUS_LABELS: Record<string, string> = {
  inbox: "수집함",
  reviewed: "검토 완료",
  published: "게시 완료",
};

// RSS_QUERIES와 동일한 순서로 UI 라벨 정의
const TOPIC_OPTIONS = [
  { index: 0, label: "멘탈 트레이닝" },
  { index: 1, label: "심리적 회복력" },
  { index: 2, label: "동기부여/자신감" },
  { index: 3, label: "코칭 기법" },
  { index: 4, label: "부상 극복" },
  { index: 5, label: "팀 다이나믹스" },
  { index: 6, label: "유소년 코칭" },
  { index: 7, label: "압박감 관리" },
] as const;

function DashboardInner() {
  const stats = useQuery(api.contents.getStats, {});
  const chartData = useQuery(api.contents.getDashboardChartData, {});
  const recentContents = useQuery(api.contents.getRecent, { limit: 5 });
  const currentUser = useQuery(api.users.getCurrentUser, {});
  const runCollect = useAction(api.rssCollect.runNow);
  const [selectedContent, setSelectedContent] = useState<Doc<"contents"> | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isCollecting, setIsCollecting] = useState(false);
  const [showTopicPanel, setShowTopicPanel] = useState(false);
  // 선택된 주제 인덱스. 비어있으면 전체 수집
  const [selectedTopics, setSelectedTopics] = useState<number[]>([]);

  const handleContentClick = (content: Doc<"contents">) => {
    setSelectedContent(content);
    setDialogOpen(true);
  };

  const toggleTopic = (index: number) => {
    setSelectedTopics((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const handleManualCollect = async () => {
    if (!currentUser) return;
    setIsCollecting(true);
    try {
      const topics = selectedTopics.length > 0 ? selectedTopics : undefined;
      const result = await runCollect({ userId: currentUser._id, topics });
      const topicDesc =
        selectedTopics.length > 0
          ? `(${selectedTopics.map((i) => TOPIC_OPTIONS[i].label).join(", ")})`
          : "(전체 주제)";
      toast.success(`RSS 수집 완료! ${topicDesc} ${result.collected}개 콘텐츠(기사 ${result.fromRss}건)가 수집함에 추가됐습니다.`);
    } catch {
      toast.error("수집 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setIsCollecting(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* AI 자동 수집 배너 */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-sm text-foreground">AI 콘텐츠 수집</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  매주 금요일 오전 9시 자동 수집 · 지금 원하는 주제만 선택해 수집할 수 있습니다
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowTopicPanel((v) => !v)}
                className="gap-1.5 cursor-pointer"
              >
                {showTopicPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                주제 선택
                {selectedTopics.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
                    {selectedTopics.length}
                  </span>
                )}
              </Button>
              <Button
                onClick={handleManualCollect}
                disabled={isCollecting || !currentUser}
                size="sm"
                className="gap-2 cursor-pointer"
              >
                <RefreshCw className={cn("w-4 h-4", isCollecting && "animate-spin")} />
                {isCollecting ? "수집 중..." : "지금 수집하기"}
              </Button>
            </div>
          </div>

          {/* 주제 선택 패널 */}
          {showTopicPanel && (
            <div className="mt-4 pt-4 border-t border-primary/20">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-foreground">
                  수집할 주제 선택
                  <span className="text-muted-foreground ml-1">(선택 안 하면 전체 수집)</span>
                </p>
                {selectedTopics.length > 0 && (
                  <button
                    onClick={() => setSelectedTopics([])}
                    className="text-xs text-muted-foreground hover:text-foreground underline cursor-pointer"
                  >
                    선택 초기화
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {TOPIC_OPTIONS.map((topic) => {
                  const active = selectedTopics.includes(topic.index);
                  return (
                    <button
                      key={topic.index}
                      onClick={() => toggleTopic(topic.index)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer",
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                      )}
                    >
                      {topic.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">대시보드</h1>
          <p className="text-muted-foreground text-sm mt-1">
            오늘의 멘탈코칭 콘텐츠 현황을 확인하세요
          </p>
        </div>
        <Link to="/dashboard/new">
          <Button className="gap-2 cursor-pointer">
            <PlusCircle className="w-4 h-4" />
            콘텐츠 등록
          </Button>
        </Link>
      </div>

      {/* Stats cards - 모바일 2열 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats === undefined
          ? Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))
          : STAT_CARDS.map((card) => (
              <Card key={card.key}>
                <CardContent className="pt-3 pb-3 px-4">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-muted-foreground font-medium">{card.label}</p>
                    <card.icon className={`w-4 h-4 ${card.color}`} />
                  </div>
                  <span className="text-2xl font-bold text-foreground">
                    {stats[card.key]}
                  </span>
                </CardContent>
              </Card>
            ))}
      </div>

      {/* Analytics 차트 섹션 */}
      {chartData === undefined ? (
        <AnalyticsChartsSkeleton />
      ) : (
        <AnalyticsCharts data={chartData} />
      )}

      {/* Recent contents */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            최근 등록 콘텐츠
          </CardTitle>
          <Link to="/dashboard/contents">
            <Button variant="ghost" size="sm" className="text-xs cursor-pointer">
              전체 보기
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {recentContents === undefined ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : recentContents.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              아직 등록된 콘텐츠가 없습니다. 위 버튼으로 AI 수집을 실행해보세요!
            </p>
          ) : (
            <div className="space-y-2">
              {recentContents.map((item) => (
                <button
                  key={item._id}
                  onClick={() => handleContentClick(item)}
                  className="w-full text-left p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-muted/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground font-medium">
                          {SOURCE_LABELS[item.sourceType]}
                        </span>
                        <span className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${STATUS_COLORS[item.status]}`}>
                          {STATUS_LABELS[item.status]}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {new Date(item._creationTime).toLocaleDateString("ko-KR", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick start */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">빠른 시작</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link to="/dashboard/new" className="block cursor-pointer">
              <div className="p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-colors">
                <PlusCircle className="w-6 h-6 text-primary mb-2" />
                <p className="font-medium text-sm">새 콘텐츠 등록</p>
                <p className="text-xs text-muted-foreground mt-1">
                  뉴스, 영상, 논문 등을 수집하세요
                </p>
              </div>
            </Link>
            <Link to="/dashboard/contents" className="block cursor-pointer">
              <div className="p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-colors">
                <FileText className="w-6 h-6 text-chart-4 mb-2" />
                <p className="font-medium text-sm">콘텐츠 목록</p>
                <p className="text-xs text-muted-foreground mt-1">
                  수집한 콘텐츠를 관리하세요
                </p>
              </div>
            </Link>
            <Link to="/dashboard/sns" className="block cursor-pointer">
              <div className="p-4 rounded-lg border border-border hover:border-primary/50 hover:bg-primary/5 transition-colors">
                <Send className="w-6 h-6 text-chart-1 mb-2" />
                <p className="font-medium text-sm">SNS 게시물 생성</p>
                <p className="text-xs text-muted-foreground mt-1">
                  AI로 SNS 콘텐츠를 자동 생성하세요
                </p>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>

      <ContentDetailDialog
        content={selectedContent}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <>
      <Unauthenticated>
        <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
          <p className="text-muted-foreground">대시보드를 보려면 로그인이 필요합니다.</p>
          <SignInButton />
        </div>
      </Unauthenticated>
      <AuthLoading>
        <div className="p-6 space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </AuthLoading>
      <Authenticated>
        <DashboardInner />
      </Authenticated>
    </>
  );
}
