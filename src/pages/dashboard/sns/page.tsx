import { useState } from "react";
import { useQuery, useAction, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated } from "convex/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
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
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty.tsx";
import { toast } from "sonner";
import {
  Wand2,
  Copy,
  Check,
  BookOpen,
  AtSign,
  Hash,
  Globe,
  Save,
  Trash2,
  FileText,
  ImagePlus,
} from "lucide-react";
import { cn } from "@/lib/utils.ts";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

const PLATFORMS = [
  {
    value: "instagram" as const,
    label: "Instagram",
    icon: AtSign,
    color: "text-pink-500",
    bgColor: "bg-pink-500/10",
    borderColor: "border-pink-500/30",
    hint: "감성적 · 해시태그 · 300~500자",
  },
  {
    value: "twitter" as const,
    label: "X (Twitter)",
    icon: Hash,
    color: "text-sky-500",
    bgColor: "bg-sky-500/10",
    borderColor: "border-sky-500/30",
    hint: "간결 · 임팩트 · 140자 이내",
  },
  {
    value: "linkedin" as const,
    label: "LinkedIn",
    icon: Globe,
    color: "text-blue-600",
    bgColor: "bg-blue-600/10",
    borderColor: "border-blue-600/30",
    hint: "전문적 · 인사이트 · 400~600자",
  },
  {
    value: "blog" as const,
    label: "블로그 / 카카오채널",
    icon: BookOpen,
    color: "text-yellow-600",
    bgColor: "bg-yellow-600/10",
    borderColor: "border-yellow-600/30",
    hint: "네이버 SEO · 소제목 구조 · 1500자+",
  },
] as const;

type Platform = "instagram" | "twitter" | "linkedin" | "blog";

const PLATFORM_FILTER_OPTIONS = [
  { value: "all", label: "전체 플랫폼" },
  { value: "instagram", label: "Instagram" },
  { value: "twitter", label: "X (Twitter)" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "blog", label: "블로그" },
] as const;

const STATUS_OPTIONS = [
  { value: "all", label: "전체 상태" },
  { value: "draft", label: "초안" },
  { value: "ready", label: "게시 준비" },
] as const;

function getPlatformInfo(platform: string) {
  return PLATFORMS.find((p) => p.value === platform);
}

// ─── 저장된 게시물 카드 ───────────────────────────────────────
function SavedPostCard({
  post,
  onDelete,
  onStatusChange,
}: {
  post: Doc<"snsPosts">;
  onDelete: (post: Doc<"snsPosts">) => void;
  onStatusChange: (post: Doc<"snsPosts">, status: "draft" | "ready") => void;
}) {
  const [copied, setCopied] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pInfo = getPlatformInfo(post.platform);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(post.body);
    setCopied(true);
    toast.success("복사되었습니다");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div
        className="p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-colors cursor-pointer"
        onClick={() => setShowDetail(true)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {pInfo && (
                <span className={cn("inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium", pInfo.bgColor, pInfo.color)}>
                  <pInfo.icon className="w-3 h-3" />
                  {pInfo.label}
                </span>
              )}
              <span className={cn(
                "text-xs px-2 py-0.5 rounded-full font-medium",
                post.status === "ready" ? "bg-chart-1/10 text-chart-1" : "bg-muted text-muted-foreground"
              )}>
                {post.status === "ready" ? "게시 준비" : "초안"}
              </span>
            </div>
            <p className="text-sm font-medium text-foreground truncate">{post.title}</p>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{post.body}</p>
            {post.sourceTitle && (
              <p className="text-xs text-muted-foreground mt-1 italic truncate">출처: {post.sourceTitle}</p>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
              title="복사"
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </button>
            <Select
              value={post.status}
              onValueChange={(val) => onStatusChange(post, val as "draft" | "ready")}
            >
              <SelectTrigger className="h-7 w-24 text-xs cursor-pointer" onClick={(e) => e.stopPropagation()}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft" className="cursor-pointer text-xs">초안</SelectItem>
                <SelectItem value="ready" className="cursor-pointer text-xs">게시 준비</SelectItem>
              </SelectContent>
            </Select>
            <button
              onClick={(e) => { e.stopPropagation(); setConfirmDelete(true); }}
              className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive cursor-pointer"
              title="삭제"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="text-xs text-muted-foreground mt-2">
          {new Date(post._creationTime).toLocaleDateString("ko-KR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>

      {/* 삭제 확인 다이얼로그 */}
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>게시물을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">&quot;{post.title}&quot;</span>을(를) 삭제하면 복구할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { setConfirmDelete(false); onDelete(post); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 상세 다이얼로그 */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {pInfo && <pInfo.icon className={cn("w-4 h-4", pInfo.color)} />}
              {post.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className={cn("p-4 rounded-lg border-2 whitespace-pre-wrap text-sm leading-relaxed", pInfo?.borderColor ?? "border-border", pInfo?.bgColor ?? "bg-muted/30")}>
              {post.body}
            </div>
            {post.hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {post.hashtags.map((tag) => (
                  <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-primary/5 text-primary">#{tag}</span>
                ))}
              </div>
            )}
            <div className="flex justify-between items-center pt-2">
              <span className="text-xs text-muted-foreground">{post.body.length}자</span>
              <Button size="sm" onClick={() => { navigator.clipboard.writeText(post.body); toast.success("복사되었습니다"); }} className="gap-1 cursor-pointer">
                <Copy className="w-3.5 h-3.5" />
                전체 복사
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── 메인 내부 컴포넌트 ─────────────────────────────────────
function SNSGeneratorInner() {
  // 생성기 상태
  const [selectedContentId, setSelectedContentId] = useState<string>("");
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [customInstruction, setCustomInstruction] = useState("");
  const [generatedPost, setGeneratedPost] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [imageGuide, setImageGuide] = useState("");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);

  // 목록 필터 상태
  const [platformFilter, setPlatformFilter] = useState<"all" | Platform>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "ready">("all");

  const allContents = useQuery(api.contents.getAllForSNS, {});
  const savedPosts = useQuery(api.snsPosts.list, {
    platform: platformFilter === "all" ? undefined : platformFilter,
    status: statusFilter === "all" ? undefined : statusFilter,
  });

  const generatePost = useAction(api.snsGenerator.generateSNSPost);
  const generateImageGuide = useAction(api.snsGenerator.generateImagePrompt);
  const createPost = useMutation(api.snsPosts.create);
  const removePost = useMutation(api.snsPosts.remove);
  const updatePost = useMutation(api.snsPosts.update);

  const selectedContent = allContents?.find((c) => c._id === selectedContentId) ?? null;
  const selectedPlatformInfo = PLATFORMS.find((p) => p.value === platform);

  const handleGenerate = async () => {
    if (!selectedContent) { toast.error("콘텐츠를 선택해주세요"); return; }
    setIsGenerating(true);
    setGeneratedPost("");
    setImageGuide(""); // 게시물 재생성 시 이미지 지침 초기화
    try {
      const result = await generatePost({
        title: selectedContent.title,
        summary: selectedContent.summary,
        memo: selectedContent.memo,
        category: selectedContent.category,
        sourceType: selectedContent.sourceType,
        tags: selectedContent.tags,
        platform,
        customInstruction: customInstruction.trim() || undefined,
      });
      setGeneratedPost(result.post);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "생성에 실패했습니다");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateImageGuide = async () => {
    if (!generatedPost || !selectedContent) return;
    setIsGeneratingImage(true);
    try {
      const result = await generateImageGuide({
        title: selectedContent.title,
        summary: selectedContent.summary,
        category: selectedContent.category,
        tags: selectedContent.tags,
        generatedPost,
        platform,
      });
      setImageGuide(result.imageGuide);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "이미지 지침 생성에 실패했습니다");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleCopyImageGuide = async () => {
    if (!imageGuide) return;
    await navigator.clipboard.writeText(imageGuide);
    setImageCopied(true);
    toast.success("이미지 지침이 복사되었습니다");
    setTimeout(() => setImageCopied(false), 2000);
  };

  const handleCopy = async () => {
    if (!generatedPost) return;
    await navigator.clipboard.writeText(generatedPost);
    setCopied(true);
    toast.success("클립보드에 복사되었습니다");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
    if (!generatedPost || !selectedContent) return;
    setIsSaving(true);
    try {
      await createPost({
        contentId: selectedContent._id,
        platform: platform as "instagram" | "blog",
        tone: "inspirational",
        title: selectedContent.title,
        body: generatedPost,
        hashtags: [],
        status: "draft",
        sourceTitle: selectedContent.title,
      });
      toast.success("게시물이 저장되었습니다!");
    } catch {
      toast.error("저장에 실패했습니다");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (post: Doc<"snsPosts">) => {
    try {
      await removePost({ id: post._id });
      toast.success("삭제되었습니다");
    } catch {
      toast.error("삭제에 실패했습니다");
    }
  };

  const handleStatusChange = async (post: Doc<"snsPosts">, status: "draft" | "ready") => {
    try {
      await updatePost({ id: post._id, status });
      toast.success(`"${status === "ready" ? "게시 준비" : "초안"}"로 변경되었습니다`);
    } catch {
      toast.error("상태 변경에 실패했습니다");
    }
  };

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground">SNS 게시물 생성기</h1>
        <p className="text-muted-foreground text-sm mt-1">
          수집한 콘텐츠를 각 SNS 플랫폼에 맞는 게시물로 자동 변환하고 저장하세요
        </p>
      </div>

      {/* ── 생성기 ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left */}
        <div className="space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">콘텐츠 선택</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {allContents === undefined ? (
                <Skeleton className="h-10 w-full" />
              ) : allContents.length === 0 ? (
                <p className="text-sm text-muted-foreground">등록된 콘텐츠가 없습니다.</p>
              ) : (
                <Select value={selectedContentId} onValueChange={setSelectedContentId}>
                  <SelectTrigger className="cursor-pointer w-full">
                    <SelectValue placeholder="콘텐츠를 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    {allContents.map((item) => (
                      <SelectItem key={item._id} value={item._id} className="cursor-pointer">
                        <span className="truncate">{item.title}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {selectedContent && (
                <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">선택된 콘텐츠</p>
                  <p className="text-sm font-medium line-clamp-2">{selectedContent.title}</p>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">{selectedContent.category}</span>
                    {selectedContent.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-primary/5 text-primary">#{tag}</span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">플랫폼 선택</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {PLATFORMS.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setPlatform(p.value)}
                    className={cn(
                      "flex flex-col items-start p-3 rounded-lg border-2 transition-all cursor-pointer text-left",
                      platform === p.value
                        ? `${p.bgColor} ${p.borderColor}`
                        : "border-border hover:border-border/80 hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <p.icon className={cn("w-4 h-4", platform === p.value ? p.color : "text-muted-foreground")} />
                      <span className={cn("text-sm font-medium", platform === p.value ? "text-foreground" : "text-muted-foreground")}>
                        {p.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.hint}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">추가 지시사항 (선택)</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="예: 선수들을 위한 동기부여 메시지 강조, 특정 이벤트 언급 등"
                value={customInstruction}
                onChange={(e) => setCustomInstruction(e.target.value)}
                rows={3}
              />
            </CardContent>
          </Card>

          <Button onClick={handleGenerate} disabled={!selectedContentId || isGenerating} className="w-full gap-2 cursor-pointer">
            {isGenerating ? <><Spinner />AI가 게시물을 생성하고 있습니다...</> : <><Wand2 className="w-4 h-4" />게시물 생성하기</>}
          </Button>
        </div>

        {/* Right: 결과 */}
        <div className="space-y-4">
          <Card className="h-full min-h-[500px] flex flex-col">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                {selectedPlatformInfo && <selectedPlatformInfo.icon className={cn("w-4 h-4", selectedPlatformInfo.color)} />}
                <CardTitle className="text-base">{selectedPlatformInfo?.label ?? "SNS"} 게시물</CardTitle>
              </div>
              {generatedPost && (
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={handleCopy} className="gap-1 cursor-pointer">
                    {copied ? <><Check className="w-3.5 h-3.5 text-green-500" /><span className="text-xs">복사됨</span></> : <><Copy className="w-3.5 h-3.5" /><span className="text-xs">복사</span></>}
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={isSaving} className="gap-1 cursor-pointer">
                    <Save className="w-3.5 h-3.5" />
                    <span className="text-xs">{isSaving ? "저장 중..." : "저장"}</span>
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex-1">
              {isGenerating ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-muted-foreground">
                  <Spinner />
                  <p className="text-sm">AI가 {selectedPlatformInfo?.label} 게시물을 작성 중입니다...</p>
                </div>
              ) : generatedPost ? (
                <div className="space-y-3">
                  <div className={cn("p-4 rounded-lg border-2 whitespace-pre-wrap text-sm leading-relaxed", selectedPlatformInfo?.borderColor ?? "border-border", selectedPlatformInfo?.bgColor ?? "bg-muted/30")}>
                    {generatedPost}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{generatedPost.length}자</span>
                    <Button variant="ghost" size="sm" onClick={handleGenerate} disabled={isGenerating} className="text-xs gap-1 cursor-pointer h-7">
                      <Wand2 className="w-3 h-3" />재생성
                    </Button>
                  </div>
                  {/* 이미지 지침 생성 버튼 */}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleGenerateImageGuide}
                    disabled={isGeneratingImage}
                    className="w-full gap-2 cursor-pointer"
                  >
                    {isGeneratingImage ? (
                      <><Spinner />이미지 지침 생성 중...</>
                    ) : (
                      <><ImagePlus className="w-3.5 h-3.5" />이미지 생성 지침 만들기</>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
                  <Wand2 className="w-12 h-12 opacity-20" />
                  <div className="text-center">
                    <p className="text-sm font-medium">게시물이 여기에 표시됩니다</p>
                    <p className="text-xs mt-1">콘텐츠와 플랫폼을 선택한 후<br />생성 버튼을 누르세요</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── 이미지 생성 지침 결과 ── */}
      {(imageGuide || isGeneratingImage) && (
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <ImagePlus className="w-4 h-4 text-violet-500" />
              <CardTitle className="text-base">이미지 생성 지침</CardTitle>
              <span className="text-xs text-muted-foreground">Midjourney · DALL-E · Stable Diffusion에 활용하세요</span>
            </div>
            {imageGuide && (
              <Button variant="ghost" size="sm" onClick={handleCopyImageGuide} className="gap-1 cursor-pointer">
                {imageCopied ? (
                  <><Check className="w-3.5 h-3.5 text-green-500" /><span className="text-xs">복사됨</span></>
                ) : (
                  <><Copy className="w-3.5 h-3.5" /><span className="text-xs">전체 복사</span></>
                )}
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {isGeneratingImage ? (
              <div className="flex items-center justify-center gap-3 py-8 text-muted-foreground">
                <Spinner />
                <span className="text-sm">게시물을 분석하여 이미지 지침을 만들고 있습니다...</span>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-violet-500/5 border border-violet-500/20 whitespace-pre-wrap text-sm leading-relaxed font-mono">
                {imageGuide}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── 저장된 게시물 목록 ── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <FileText className="w-5 h-5 text-muted-foreground" />
            저장된 게시물
            {savedPosts !== undefined && (
              <span className="text-sm font-normal text-muted-foreground">({savedPosts.length}개)</span>
            )}
          </h2>
          <div className="flex gap-2">
            <Select value={platformFilter} onValueChange={(v) => setPlatformFilter(v as "all" | Platform)}>
              <SelectTrigger className="w-36 h-8 text-xs cursor-pointer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PLATFORM_FILTER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="cursor-pointer text-xs">{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "draft" | "ready")}>
              <SelectTrigger className="w-28 h-8 text-xs cursor-pointer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="cursor-pointer text-xs">{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {savedPosts === undefined ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
        ) : savedPosts.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><FileText /></EmptyMedia>
              <EmptyTitle>저장된 게시물이 없습니다</EmptyTitle>
              <EmptyDescription>게시물을 생성한 후 저장 버튼을 누르세요</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="space-y-3">
            {savedPosts.map((post) => (
              <SavedPostCard
                key={post._id}
                post={post}
                onDelete={handleDelete}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SNSGeneratorPage() {
  return (
    <Authenticated>
      <SNSGeneratorInner />
    </Authenticated>
  );
}
