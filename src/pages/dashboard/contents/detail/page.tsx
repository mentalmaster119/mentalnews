import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import {
  ArrowLeft,
  ExternalLink,
  Star,
  Pencil,
  Trash2,
  X,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils.ts";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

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

const STATUS_LABELS: Record<string, string> = {
  inbox: "수집함",
  reviewed: "검토 완료",
  published: "게시 완료",
};

const STATUS_COLORS: Record<string, string> = {
  inbox: "bg-chart-2/10 text-chart-2",
  reviewed: "bg-chart-4/10 text-chart-4",
  published: "bg-chart-1/10 text-chart-1",
};

const SOURCE_LABELS: Record<string, string> = {
  news: "뉴스",
  video: "영상",
  paper: "논문",
  lecture: "강연",
  other: "기타",
};

type SourceType = "news" | "video" | "paper" | "lecture" | "other";
type ContentStatus = "inbox" | "reviewed" | "published";

export default function ContentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const content = useQuery(
    api.contents.getById,
    id ? { id: id as Id<"contents"> } : "skip"
  );
  const updateContent = useMutation(api.contents.update);
  const removeContent = useMutation(api.contents.remove);

  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editSourceType, setEditSourceType] = useState<SourceType>("news");
  const [editCategory, setEditCategory] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editMemo, setEditMemo] = useState("");
  const [editTags, setEditTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const startEditing = () => {
    if (!content) return;
    setEditTitle(content.title);
    setEditUrl(content.url ?? "");
    setEditSourceType(content.sourceType);
    setEditCategory(content.category);
    setEditSummary(content.summary ?? "");
    setEditMemo(content.memo ?? "");
    setEditTags([...content.tags]);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setTagInput("");
  };

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !editTags.includes(trimmed)) {
      setEditTags([...editTags, trimmed]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setEditTags(editTags.filter((t) => t !== tag));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSave = async () => {
    if (!content || !editTitle.trim()) {
      toast.error("제목을 입력해주세요");
      return;
    }
    setIsSaving(true);
    try {
      await updateContent({
        id: content._id,
        title: editTitle.trim(),
        url: editUrl.trim() || undefined,
        sourceType: editSourceType,
        category: editCategory,
        summary: editSummary.trim() || undefined,
        memo: editMemo.trim() || undefined,
        tags: editTags,
      });
      toast.success("수정되었습니다");
      setIsEditing(false);
    } catch {
      toast.error("수정에 실패했습니다");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!content) return;
    try {
      await updateContent({ id: content._id, isFavorite: !content.isFavorite });
    } catch {
      toast.error("업데이트에 실패했습니다");
    }
  };

  const handleStatusChange = async (newStatus: ContentStatus) => {
    if (!content) return;
    try {
      await updateContent({ id: content._id, status: newStatus });
      toast.success(`상태가 "${STATUS_LABELS[newStatus]}"로 변경되었습니다`);
    } catch {
      toast.error("상태 변경에 실패했습니다");
    }
  };

  const handleDelete = async () => {
    if (!content) return;
    try {
      await removeContent({ id: content._id });
      toast.success("삭제되었습니다");
      navigate("/dashboard/contents");
    } catch {
      toast.error("삭제에 실패했습니다");
    }
  };
  if (content === undefined) {
    return (
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!content) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <p className="text-muted-foreground">콘텐츠를 찾을 수 없습니다</p>
        <Button
          variant="ghost"
          onClick={() => navigate("/dashboard/contents")}
          className="mt-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          목록으로 돌아가기
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/dashboard/contents")}
          className="gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          목록
        </Button>
        <div className="flex items-center gap-2">
          {!isEditing && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleToggleFavorite}
                className={cn(
                  "gap-1 cursor-pointer",
                  content.isFavorite ? "text-accent-foreground" : "text-muted-foreground"
                )}
              >
                <Star
                  className="w-4 h-4"
                  fill={content.isFavorite ? "currentColor" : "none"}
                />
                {content.isFavorite ? "즐겨찾기 해제" : "즐겨찾기"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={startEditing}
                className="gap-1 cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
                수정
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteDialog(true)}
                className="gap-1 text-destructive hover:text-destructive cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                삭제
              </Button>
            </>
          )}
          {isEditing && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={cancelEditing}
                className="gap-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
                취소
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="gap-1 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {isSaving ? "저장 중..." : "저장"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Content Detail */}
      {isEditing ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">콘텐츠 수정</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="edit-title">제목 *</Label>
              <Input
                id="edit-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-url">URL</Label>
              <Input
                id="edit-url"
                placeholder="https://..."
                value={editUrl}
                onChange={(e) => setEditUrl(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>출처 유형</Label>
                <Select
                  value={editSourceType}
                  onValueChange={(val) => setEditSourceType(val as SourceType)}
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
                <Select value={editCategory} onValueChange={setEditCategory}>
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
              <Label htmlFor="edit-summary">요약</Label>
              <Textarea
                id="edit-summary"
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-memo">메모</Label>
              <Textarea
                id="edit-memo"
                value={editMemo}
                onChange={(e) => setEditMemo(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>태그</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="태그 입력 후 Enter"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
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
              {editTags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {editTags.map((tag) => (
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
      ) : (
        <>
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <span className="text-xs px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground font-medium">
                  {SOURCE_LABELS[content.sourceType]}
                </span>
                <span
                  className={cn(
                    "text-xs px-2.5 py-1 rounded-full font-medium",
                    STATUS_COLORS[content.status]
                  )}
                >
                  {STATUS_LABELS[content.status]}
                </span>
                <span className="text-xs text-muted-foreground">{content.category}</span>
                {content.isFavorite && (
                  <Star className="w-3.5 h-3.5 text-accent-foreground fill-current" />
                )}
              </div>
              <CardTitle className="text-xl leading-snug">{content.title}</CardTitle>
              <p className="text-xs text-muted-foreground mt-2">
                등록일: {format(new Date(content._creationTime), "yyyy년 M월 d일 HH:mm", { locale: ko })}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {content.url && (
                <div className="flex items-center gap-2">
                  <ExternalLink className="w-4 h-4 text-muted-foreground shrink-0" />
                  <a
                    href={content.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline truncate cursor-pointer"
                  >
                    {content.url}
                  </a>
                </div>
              )}

              {content.summary && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">요약</h3>
                  <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                    {content.summary}
                  </p>
                </div>
              )}

              {content.memo && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">메모</h3>
                  <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap bg-muted/50 p-3 rounded-lg">
                    {content.memo}
                  </p>
                </div>
              )}

              {content.tags.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">태그</h3>
                  <div className="flex flex-wrap gap-2">
                    {content.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-2.5 py-1 rounded-full bg-primary/5 text-primary font-medium"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Status change */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">상태 변경</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {(["inbox", "reviewed", "published"] as const).map((s) => (
                  <Button
                    key={s}
                    variant={content.status === s ? "default" : "secondary"}
                    size="sm"
                    onClick={() => handleStatusChange(s)}
                    disabled={content.status === s}
                    className="cursor-pointer"
                  >
                    {STATUS_LABELS[s]}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>콘텐츠를 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">&quot;{content?.title}&quot;</span>을(를) 삭제하면 복구할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
