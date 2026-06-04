import { useState } from "react";
import { useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Label } from "@/components/ui/label.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { X, Sparkles, Tag } from "lucide-react";

const SOURCE_TYPES = [
  { value: "news", label: "뉴스/기사" },
  { value: "video", label: "영상 (유튜브 등)" },
  { value: "paper", label: "논문/연구" },
  { value: "lecture", label: "강연/세미나" },
  { value: "other", label: "기타" },
] as const;

const CATEGORIES = [
  "멘탈 트레이닝",
  "스포츠 심리학",
  "선수 인터뷰",
  "코칭 기법",
  "퍼포먼스",
  "회복/부상 극복",
  "팀 다이나믹스",
  "기타",
] as const;

type SourceType = "news" | "video" | "paper" | "lecture" | "other";

export default function NewContentPage() {
  const createContent = useMutation(api.contents.create);
  const aiSummarize = useAction(api.ai.summarizeContent);
  const aiSuggestTags = useAction(api.ai.suggestTags);
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("news");
  const [category, setCategory] = useState("");
  const [summary, setSummary] = useState("");
  const [memo, setMemo] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSuggestingTags, setIsSuggestingTags] = useState(false);

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleAiSummary = async () => {
    if (!title.trim()) {
      toast.error("제목을 먼저 입력해주세요");
      return;
    }
    setIsSummarizing(true);
    try {
      const result = await aiSummarize({
        title: title.trim(),
        url: url.trim() || undefined,
        context: memo.trim() || undefined,
      });
      setSummary(result.summary);
      toast.success("AI가 요약을 생성했습니다");
    } catch {
      toast.error("요약 생성에 실패했습니다");
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleAiTags = async () => {
    if (!title.trim()) {
      toast.error("제목을 먼저 입력해주세요");
      return;
    }
    setIsSuggestingTags(true);
    try {
      const suggestedTags = await aiSuggestTags({
        title: title.trim(),
        summary: summary.trim() || undefined,
      });
      const newTags = suggestedTags.filter((t: string) => !tags.includes(t));
      setTags([...tags, ...newTags]);
      toast.success(`${newTags.length}개의 태그가 추가되었습니다`);
    } catch {
      toast.error("태그 추천에 실패했습니다");
    } finally {
      setIsSuggestingTags(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("제목을 입력해주세요");
      return;
    }
    if (!category) {
      toast.error("카테고리를 선택해주세요");
      return;
    }

    setIsSubmitting(true);
    try {
      await createContent({
        title: title.trim(),
        url: url.trim() || undefined,
        sourceType,
        category,
        summary: summary.trim() || undefined,
        memo: memo.trim() || undefined,
        tags,
      });
      toast.success("콘텐츠가 등록되었습니다");
      navigate("/dashboard/contents");
    } catch {
      toast.error("등록에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-foreground mb-6">새 콘텐츠 등록</h1>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">콘텐츠 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="title">제목 *</Label>
              <Input
                id="title"
                placeholder="예: 김연아 멘탈 트레이닝 비결 인터뷰"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="url">URL (링크)</Label>
              <Input
                id="url"
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>출처 유형 *</Label>
                <Select
                  value={sourceType}
                  onValueChange={(val) => setSourceType(val as SourceType)}
                >
                  <SelectTrigger className="cursor-pointer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SOURCE_TYPES.map((st) => (
                      <SelectItem key={st.value} value={st.value} className="cursor-pointer">
                        {st.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>카테고리 *</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="cursor-pointer">
                    <SelectValue placeholder="카테고리 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat} className="cursor-pointer">
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="summary">요약</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleAiSummary}
                  disabled={isSummarizing || !title.trim()}
                  className="gap-1.5 text-xs h-7 cursor-pointer text-primary"
                >
                  {isSummarizing ? <Spinner /> : <Sparkles className="w-3.5 h-3.5" />}
                  AI 요약
                </Button>
              </div>
              <Textarea
                id="summary"
                placeholder="핵심 내용을 간단히 요약해주세요"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="memo">메모</Label>
              <Textarea
                id="memo"
                placeholder="개인 메모, SNS 활용 아이디어 등"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>태그</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleAiTags}
                  disabled={isSuggestingTags || !title.trim()}
                  className="gap-1.5 text-xs h-7 cursor-pointer text-primary"
                >
                  {isSuggestingTags ? <Spinner /> : <Tag className="w-3.5 h-3.5" />}
                  AI 태그 추천
                </Button>
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="태그 입력 후 Enter"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAddTag}
                  className="cursor-pointer"
                >
                  추가
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-primary/10 text-primary rounded-full"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="hover:text-destructive cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 mt-6">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate("/dashboard/contents")}
            className="cursor-pointer"
          >
            취소
          </Button>
          <Button type="submit" disabled={isSubmitting} className="cursor-pointer">
            {isSubmitting ? "등록 중..." : "콘텐츠 등록"}
          </Button>
        </div>
      </form>
    </div>
  );
}
