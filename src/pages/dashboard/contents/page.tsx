import { useState } from "react";
import { usePaginatedQuery, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty.tsx";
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
import { FolderOpen, PlusCircle, Search, Star, Trash2, CheckCircle2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { cn } from "@/lib/utils.ts";
import { useDebounce } from "@/hooks/use-debounce.ts";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

const STATUS_OPTIONS = [
  { value: "all", label: "전체 상태" },
  { value: "inbox", label: "수집함" },
  { value: "reviewed", label: "검토 완료" },
  { value: "published", label: "게시 완료" },
] as const;

const CATEGORY_OPTIONS = [
  { value: "all", label: "전체 카테고리" },
  { value: "멘탈 트레이닝", label: "멘탈 트레이닝" },
  { value: "스포츠 심리학", label: "스포츠 심리학" },
  { value: "선수 인터뷰", label: "선수 인터뷰" },
  { value: "코칭 기법", label: "코칭 기법" },
  { value: "퍼포먼스", label: "퍼포먼스" },
  { value: "회복/부상 극복", label: "회복/부상 극복" },
  { value: "팀 다이나믹스", label: "팀 다이나믹스" },
  { value: "기타", label: "기타" },
] as const;

const SOURCE_LABELS: Record<string, string> = {
  news: "뉴스",
  video: "영상",
  paper: "논문",
  lecture: "강연",
  other: "기타",
};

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

type StatusFilter = "all" | "inbox" | "reviewed" | "published";

export default function ContentsListPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch] = useDebounce(searchQuery, 300);
  const [deleteTarget, setDeleteTarget] = useState<Doc<"contents"> | null>(null);

  const statusArg = statusFilter === "all" ? undefined : statusFilter;
  const categoryArg = categoryFilter === "all" ? undefined : categoryFilter;
  const isSearching = debouncedSearch.trim().length > 0;

  const { results, status, loadMore } = usePaginatedQuery(
    api.contents.list,
    isSearching ? "skip" : { status: statusArg, category: categoryArg },
    { initialNumItems: 20 }
  );

  const searchResults = useQuery(
    api.contents.search,
    isSearching ? { searchQuery: debouncedSearch.trim() } : "skip"
  );

  const updateContent = useMutation(api.contents.update);
  const removeContent = useMutation(api.contents.remove);
  const markAllReviewed = useMutation(api.contents.markAllReviewed);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const handleMarkAllReviewed = async () => {
    setIsMarkingAll(true);
    try {
      const result = await markAllReviewed({});
      toast.success(`수집함 ${result.count}개가 모두 검토 완료로 변경되었습니다`);
    } catch {
      toast.error("일괄 변경에 실패했습니다");
    } finally {
      setIsMarkingAll(false);
    }
  };

  const displayItems = isSearching ? searchResults : results;
  const isLoading = isSearching
    ? searchResults === undefined
    : status === "LoadingFirstPage";

  const handleToggleFavorite = async (item: Doc<"contents">) => {
    try {
      await updateContent({ id: item._id, isFavorite: !item.isFavorite });
    } catch {
      toast.error("업데이트에 실패했습니다");
    }
  };

  const handleDelete = async (item: Doc<"contents">) => {
    setDeleteTarget(item);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeContent({ id: deleteTarget._id });
      toast.success("삭제되었습니다");
    } catch {
      toast.error("삭제에 실패했습니다");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleStatusChange = async (
    item: Doc<"contents">,
    newStatus: "inbox" | "reviewed" | "published"
  ) => {
    try {
      await updateContent({ id: item._id, status: newStatus });
      toast.success(`상태가 "${STATUS_LABELS[newStatus]}"로 변경되었습니다`);
    } catch {
      toast.error("상태 변경에 실패했습니다");
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">콘텐츠 목록</h1>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={handleMarkAllReviewed}
            disabled={isMarkingAll}
            className="gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {isMarkingAll ? "처리 중..." : "일괄 검토 완료"}
          </Button>
          <Link to="/dashboard/new">
            <Button className="gap-2 cursor-pointer">
              <PlusCircle className="w-4 h-4" />
              등록
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="제목으로 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(val) => setStatusFilter(val as StatusFilter)}
        >
          <SelectTrigger className="w-full sm:w-36 cursor-pointer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="cursor-pointer">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={categoryFilter}
          onValueChange={setCategoryFilter}
        >
          <SelectTrigger className="w-full sm:w-44 cursor-pointer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORY_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="cursor-pointer">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isSearching && debouncedSearch && (
        <p className="text-sm text-muted-foreground">
          &quot;{debouncedSearch}&quot; 검색 결과 {searchResults?.length ?? 0}건
        </p>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : displayItems && displayItems.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderOpen />
            </EmptyMedia>
            <EmptyTitle>
              {isSearching ? "검색 결과가 없습니다" : "콘텐츠가 없습니다"}
            </EmptyTitle>
            <EmptyDescription>
              {isSearching
                ? "다른 키워드로 검색해보세요"
                : "새로운 콘텐츠를 등록해보세요"}
            </EmptyDescription>
          </EmptyHeader>
          {!isSearching && (
            <EmptyContent>
              <Link to="/dashboard/new">
                <Button size="sm" className="cursor-pointer">콘텐츠 등록</Button>
              </Link>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <>
          <div className="space-y-3">
            {displayItems?.map((item) => (
              <ContentCard
                key={item._id}
                item={item}
                onToggleFavorite={handleToggleFavorite}
                onDelete={handleDelete}
                onStatusChange={handleStatusChange}
                onNavigate={(i) => navigate(`/dashboard/contents/${i._id}`)}
              />
            ))}
          </div>
          {!isSearching && status === "CanLoadMore" && (
            <div className="flex justify-center pt-4">
              <Button
                variant="secondary"
                onClick={() => loadMore(20)}
                className="cursor-pointer"
              >
                더 불러오기
              </Button>
            </div>
          )}
        </>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>콘텐츠를 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">&quot;{deleteTarget?.title}&quot;</span>을(를) 삭제하면 복구할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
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

function ContentCard({
  item,
  onToggleFavorite,
  onDelete,
  onStatusChange,
  onNavigate,
}: {
  item: Doc<"contents">;
  onToggleFavorite: (item: Doc<"contents">) => void;
  onDelete: (item: Doc<"contents">) => void;
  onStatusChange: (
    item: Doc<"contents">,
    status: "inbox" | "reviewed" | "published"
  ) => void;
  onNavigate: (item: Doc<"contents">) => void;
}) {
  return (
    <div
      className="p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-colors cursor-pointer"
      onClick={() => onNavigate(item)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">
              {SOURCE_LABELS[item.sourceType]}
            </span>
            <span
              className={cn(
                "text-xs px-2 py-0.5 rounded-full font-medium",
                STATUS_COLORS[item.status]
              )}
            >
              {STATUS_LABELS[item.status]}
            </span>
            <span className="text-xs text-muted-foreground">{item.category}</span>
          </div>

          <h3 className="font-medium text-foreground truncate">{item.title}</h3>

          {item.summary && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {item.summary}
            </p>
          )}

          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-2 py-0.5 rounded-full bg-primary/5 text-primary"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => onToggleFavorite(item)}
            className={cn(
              "p-1.5 rounded-md hover:bg-secondary cursor-pointer",
              item.isFavorite ? "text-accent-foreground" : "text-muted-foreground"
            )}
          >
            <Star
              className="w-4 h-4"
              fill={item.isFavorite ? "currentColor" : "none"}
            />
          </button>
          <Select
            value={item.status}
            onValueChange={(val) =>
              onStatusChange(item, val as "inbox" | "reviewed" | "published")
            }
          >
            <SelectTrigger className="h-7 w-24 text-xs cursor-pointer">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="inbox" className="cursor-pointer text-xs">수집함</SelectItem>
              <SelectItem value="reviewed" className="cursor-pointer text-xs">검토 완료</SelectItem>
              <SelectItem value="published" className="cursor-pointer text-xs">게시 완료</SelectItem>
            </SelectContent>
          </Select>
          <button
            onClick={() => onDelete(item)}
            className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
