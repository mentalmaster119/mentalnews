import { useState } from "react";
import { useAction, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import {
  Sparkles,
  Plus,
  X,
  Bookmark,
  Lightbulb,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils.ts";

const SPORT_OPTIONS = [
  { value: "none", label: "종목 선택 (선택사항)" },
  { value: "축구", label: "축구" },
  { value: "야구", label: "야구" },
  { value: "농구", label: "농구" },
  { value: "배구", label: "배구" },
  { value: "골프", label: "골프" },
  { value: "테니스", label: "테니스" },
  { value: "수영", label: "수영" },
  { value: "육상", label: "육상" },
  { value: "격투기", label: "격투기" },
  { value: "e스포츠", label: "e스포츠" },
  { value: "custom", label: "직접 입력" },
] as const;

const TOPIC_OPTIONS = [
  { value: "none", label: "주제 선택 (선택사항)" },
  { value: "시합 전 루틴", label: "시합 전 루틴" },
  { value: "압박감 관리", label: "압박감 관리" },
  { value: "자신감 구축", label: "자신감 구축" },
  { value: "집중력 향상", label: "집중력 향상" },
  { value: "슬럼프 극복", label: "슬럼프 극복" },
  { value: "부상 후 복귀", label: "부상 후 복귀" },
  { value: "팀워크", label: "팀워크" },
  { value: "목표 설정", label: "목표 설정" },
  { value: "마인드셋", label: "마인드셋" },
  { value: "시각화 훈련", label: "시각화 훈련" },
  { value: "custom", label: "직접 입력" },
] as const;

type Recommendation = {
  title: string;
  summary: string;
  sourceType: string;
  category: string;
  tags: string[];
  snsIdea: string;
};

export default function AIRecommendPage() {
  const searchAndRecommend = useAction(api.ai.searchAndRecommend);
  const createContent = useMutation(api.contents.create);

  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState("");
  const [sport, setSport] = useState("none");
  const [customSport, setCustomSport] = useState("");
  const [topic, setTopic] = useState("none");
  const [customTopic, setCustomTopic] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [savedItems, setSavedItems] = useState<Set<number>>(new Set());

  const handleAddKeyword = () => {
    const trimmed = keywordInput.trim();
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed]);
      setKeywordInput("");
    }
  };

  const handleRemoveKeyword = (keyword: string) => {
    setKeywords(keywords.filter((k) => k !== keyword));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddKeyword();
    }
  };

  const handleSearch = async () => {
    if (keywords.length === 0) {
      toast.error("최소 1개 이상의 키워드를 입력해주세요");
      return;
    }

    setIsLoading(true);
    setRecommendations([]);
    setSavedItems(new Set());

    try {
      const resolvedSport = sport === "custom" ? customSport.trim() : sport;
      const resolvedTopic = topic === "custom" ? customTopic.trim() : topic;

      const results = await searchAndRecommend({
        keywords,
        sport: resolvedSport === "none" || resolvedSport === "" ? undefined : resolvedSport,
        topic: resolvedTopic === "none" || resolvedTopic === "" ? undefined : resolvedTopic,
      });
      setRecommendations(results);
      if (results.length === 0) {
        toast.error("추천 결과가 없습니다. 다른 키워드로 시도해주세요.");
      }
    } catch {
      toast.error("AI 추천 생성에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveContent = async (rec: Recommendation, index: number) => {
    const validSourceTypes = ["news", "video", "paper", "lecture", "other"] as const;
    const sourceType = validSourceTypes.includes(rec.sourceType as typeof validSourceTypes[number])
      ? (rec.sourceType as typeof validSourceTypes[number])
      : "other";

    try {
      await createContent({
        title: rec.title,
        sourceType,
        category: rec.category,
        summary: rec.summary,
        memo: rec.snsIdea ? `SNS 아이디어: ${rec.snsIdea}` : undefined,
        tags: rec.tags,
      });
      setSavedItems((prev) => new Set([...prev, index]));
      toast.success("콘텐츠가 수집함에 저장되었습니다");
    } catch {
      toast.error("저장에 실패했습니다");
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-primary" />
          AI 콘텐츠 추천
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          키워드를 입력하면 AI가 스포츠 멘탈코칭 관련 콘텐츠를 추천합니다
        </p>
      </div>

      {/* Search form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">검색 조건</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>키워드 (필수)</Label>
            <div className="flex gap-2">
              <Input
                placeholder="예: 집중력, 루틴, 시각화..."
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={handleAddKeyword}
                className="cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {keywords.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {keywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-primary/10 text-primary rounded-full"
                  >
                    {kw}
                    <button
                      onClick={() => handleRemoveKeyword(kw)}
                      className="hover:text-destructive cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>종목</Label>
              <Select value={sport} onValueChange={(val) => {
                setSport(val);
                if (val !== "custom") setCustomSport("");
              }}>
                <SelectTrigger className="cursor-pointer">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SPORT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="cursor-pointer">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {sport === "custom" && (
                <Input
                  placeholder="예: 탁구, 양궁, 사이클..."
                  value={customSport}
                  onChange={(e) => setCustomSport(e.target.value)}
                  autoFocus
                />
              )}
            </div>
            <div className="space-y-2">
              <Label>주제</Label>
              <Select value={topic} onValueChange={(val) => {
                setTopic(val);
                if (val !== "custom") setCustomTopic("");
              }}>
                <SelectTrigger className="cursor-pointer">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TOPIC_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="cursor-pointer">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {topic === "custom" && (
                <Input
                  placeholder="예: 호흡법, 감정 조절, 경기 분석..."
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  autoFocus
                />
              )}
            </div>
          </div>

          <Button
            onClick={handleSearch}
            disabled={isLoading || keywords.length === 0}
            className="w-full sm:w-auto gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Spinner />
                추천 생성 중...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                AI 추천 받기
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      )}

      {!isLoading && recommendations.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">
            추천 결과 ({recommendations.length}건)
          </h2>
          {recommendations.map((rec, index) => (
            <RecommendationCard
              key={index}
              recommendation={rec}
              isSaved={savedItems.has(index)}
              onSave={() => handleSaveContent(rec, index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function RecommendationCard({
  recommendation,
  isSaved,
  onSave,
}: {
  recommendation: Recommendation;
  isSaved: boolean;
  onSave: () => void;
}) {
  const [showSnsIdea, setShowSnsIdea] = useState(false);

  return (
    <Card className={cn(isSaved && "border-primary/40 bg-primary/5")}>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">
                {recommendation.sourceType}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                {recommendation.category}
              </span>
            </div>

            <h3 className="font-medium text-foreground">{recommendation.title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {recommendation.summary}
            </p>

            {recommendation.tags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Tag className="w-3 h-3 text-muted-foreground" />
                {recommendation.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-2 py-0.5 rounded-full bg-primary/5 text-primary"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {showSnsIdea && recommendation.snsIdea && (
              <div className="p-3 rounded-lg bg-accent/50 border border-accent">
                <p className="text-xs font-medium text-accent-foreground mb-1 flex items-center gap-1">
                  <Lightbulb className="w-3 h-3" />
                  SNS 활용 아이디어
                </p>
                <p className="text-sm text-foreground">{recommendation.snsIdea}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 shrink-0">
            <Button
              size="sm"
              variant={isSaved ? "secondary" : "default"}
              onClick={onSave}
              disabled={isSaved}
              className="gap-1.5 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isSaved ? "저장됨" : "저장"}
            </Button>
            {recommendation.snsIdea && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowSnsIdea(!showSnsIdea)}
                className="gap-1.5 text-xs cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {showSnsIdea ? "닫기" : "SNS"}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
