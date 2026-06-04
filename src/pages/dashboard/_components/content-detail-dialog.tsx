import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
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
import { ExternalLink, X, CheckCircle2 } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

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

export default function ContentDetailDialog({
  content,
  open,
  onOpenChange,
}: {
  content: Doc<"contents"> | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const updateContent = useMutation(api.contents.update);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const handleMarkReviewed = async () => {
    if (!content) return;
    setIsUpdatingStatus(true);
    try {
      await updateContent({ id: content._id, status: "reviewed" });
      toast.success("검토 완료로 변경되었습니다");
      onOpenChange(false);
    } catch {
      toast.error("상태 변경에 실패했습니다");
    } finally {
      setIsUpdatingStatus(false);
    }
  };
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("news");
  const [category, setCategory] = useState("");
  const [summary, setSummary] = useState("");
  const [memo, setMemo] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const startEditing = () => {
    if (!content) return;
    setTitle(content.title);
    setUrl(content.url ?? "");
    setSourceType(content.sourceType);
    setCategory(content.category);
    setSummary(content.summary ?? "");
    setMemo(content.memo ?? "");
    setTags([...content.tags]);
    setTagInput("");
    setIsEditing(true);
  };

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

  const handleSave = async () => {
    if (!content) return;
    setIsSaving(true);
    try {
      await updateContent({
        id: content._id,
        title: title.trim(),
        url: url.trim() || undefined,
        sourceType,
        category,
        summary: summary.trim() || undefined,
        memo: memo.trim() || undefined,
        tags,
      });
      toast.success("콘텐츠가 업데이트되었습니다");
      setIsEditing(false);
    } catch {
      toast.error("업데이트에 실패했습니다");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setIsEditing(false);
    }
    onOpenChange(nextOpen);
  };

  if (!content) return null;

  const SOURCE_LABELS: Record<string, string> = {
    news: "뉴스/기사",
    video: "영상",
    paper: "논문/연구",
    lecture: "강연/세미나",
    other: "기타",
  };

  const STATUS_LABELS: Record<string, string> = {
    inbox: "수집함",
    reviewed: "검토 완료",
    published: "게시 완료",
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-6">
            {isEditing ? "콘텐츠 편집" : content.title}
          </DialogTitle>
        </DialogHeader>

        {isEditing ? (
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>제목</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>URL</Label>
              <Input value={url} onChange={(e) => setUrl(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>출처 유형</Label>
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
                <Label>카테고리</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="cursor-pointer">
                    <SelectValue />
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
              <Label>요약</Label>
              <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} />
            </div>

            <div className="space-y-2">
              <Label>메모</Label>
              <Textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={3} />
            </div>

            <div className="space-y-2">
              <Label>태그</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="태그 입력 후 Enter"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <Button type="button" variant="secondary" onClick={handleAddTag} className="cursor-pointer">
                  추가
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded-full"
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

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setIsEditing(false)} className="cursor-pointer">
                취소
              </Button>
              <Button onClick={handleSave} disabled={isSaving} className="cursor-pointer">
                {isSaving ? "저장 중..." : "저장"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap gap-2">
              <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground font-medium">
                {SOURCE_LABELS[content.sourceType]}
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary font-medium">
                {STATUS_LABELS[content.status]}
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
                {content.category}
              </span>
            </div>

            {content.url && (
              <a
                href={content.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                원본 링크 열기
              </a>
            )}

            {content.summary && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">요약</p>
                <p className="text-sm text-foreground leading-relaxed">{content.summary}</p>
              </div>
            )}

            {content.memo && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">메모</p>
                <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{content.memo}</p>
              </div>
            )}

            {content.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {content.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-2 py-0.5 rounded-full bg-primary/5 text-primary"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="text-xs text-muted-foreground pt-2">
              등록일: {new Date(content._creationTime).toLocaleDateString("ko-KR")}
            </div>

            <div className="flex justify-between items-center pt-2">
              {content.status === "inbox" && (
                <Button
                  variant="secondary"
                  onClick={handleMarkReviewed}
                  disabled={isUpdatingStatus}
                  className="cursor-pointer gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isUpdatingStatus ? "변경 중..." : "검토 완료"}
                </Button>
              )}
              <div className={content.status !== "inbox" ? "ml-auto" : ""}>
                <Button onClick={startEditing} className="cursor-pointer">
                  편집
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
